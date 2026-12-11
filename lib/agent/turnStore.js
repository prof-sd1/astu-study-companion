import { randomUUID } from "node:crypto";
import { validateAgentUser } from "./authorization.js";

export class ConversationConflictError extends Error {
  constructor() {
    super("Conversation changed. Reload it and try again.");
    this.name = "ConversationConflictError";
    this.status = 409;
  }
}

export async function persistConversationTurn(sql, {
  user,
  conversationId,
  expectedRevision,
  question,
  answer,
  sources = [],
  activity = [],
}) {
  validateAgentUser(user);

  if (!conversationId) {
    throw new Error("Conversation identifiers are required.");
  }

  if (
    !Number.isInteger(expectedRevision) ||
    expectedRevision < 0
  ) {
    throw new Error("A valid conversation revision is required.");
  }

  if (
    typeof question !== "string" ||
    !question.trim() ||
    typeof answer !== "string" ||
    !answer.trim()
  ) {
    throw new Error("Valid conversation messages are required.");
  }

  const userMessageId = randomUUID();
  const assistantMessageId = randomUUID();

  const rows = await sql`
    WITH updated_conversation AS (
      UPDATE agent_conversations AS c
      SET
        revision = revision + 1,
        updated_at = GREATEST(
          clock_timestamp(),
          updated_at + INTERVAL '2 microseconds'
        )
      WHERE c.id = ${conversationId}
        AND c.user_id = ${user.id}
        AND c.revision = ${expectedRevision}
        AND EXISTS (
          SELECT 1
          FROM "user" u
          WHERE u.id = c.user_id
            AND u.role = ${user.role}
            AND u.banned = FALSE
            AND (
              c.access_scope = 'student'
              OR (
                u.role = 'admin'
                AND c.access_scope = 'admin'
              )
            )
        )
      RETURNING c.id, c.revision, c.updated_at
    ),
    inserted_messages AS (
      INSERT INTO agent_messages (
        id,
        conversation_id,
        role,
        content,
        sources,
        activity,
        created_at
      )
      SELECT
        ${userMessageId},
        id,
        'user',
        ${question},
        '[]'::jsonb,
        '[]'::jsonb,
        updated_at - INTERVAL '1 microsecond'
      FROM updated_conversation

      UNION ALL

      SELECT
        ${assistantMessageId},
        id,
        'assistant',
        ${answer},
        ${JSON.stringify(sources)}::jsonb,
        ${JSON.stringify(activity)}::jsonb,
        updated_at
      FROM updated_conversation

      RETURNING id
    )
    SELECT
      revision,
      (SELECT COUNT(*)::integer FROM inserted_messages)
        AS message_count
    FROM updated_conversation
  `;

  if (rows.length !== 1) {
    throw new ConversationConflictError();
  }

  return {
    userMessageId,
    assistantMessageId,
    revision: rows[0].revision,
  };
}


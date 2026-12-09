import { randomUUID } from "node:crypto";

import {
  HumanMessage,
  AIMessage,
} from "@langchain/core/messages";

import { getDatabase } from "@/lib/database";
import { AGENT_LIMITS } from "./limits.js";
import { selectConversationContext } from "./context.js";

export async function createConversation(userId, title) {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const sql = getDatabase();

  const id = randomUUID();

  const safeTitle =
    String(title || "New conversation")
      .trim()
      .slice(0, 100) || "New conversation";

  const rows = await sql`
    INSERT INTO agent_conversations (
      id,
      user_id,
      title
    )
    VALUES (
      ${id},
      ${userId},
      ${safeTitle}
    )
    RETURNING *
  `;

  return rows[0];
}

export async function listConversations(userId) {
  if (!userId) {
    throw new Error("User ID is required.");
  }

  const sql = getDatabase();

  return sql`
    SELECT
      id,
      title,
      created_at,
      updated_at
    FROM agent_conversations
    WHERE user_id = ${userId}
    ORDER BY updated_at DESC
    LIMIT 100
  `;
}

export async function getConversation(
  userId,
  conversationId
) {
  if (!userId || !conversationId) {
    throw new Error("Conversation identifiers are required.");
  }

  const sql = getDatabase();

  const rows = await sql`
    SELECT *
    FROM agent_conversations
    WHERE id = ${conversationId}
      AND user_id = ${userId}
    LIMIT 1
  `;

  return rows[0] ?? null;
}

export async function getConversationMessages(
  userId,
  conversationId,
  limit = 20
) {
  if (!userId || !conversationId) {
    throw new Error("Conversation identifiers are required.");
  }

  const sql = getDatabase();

  const safeLimit = Math.min(
    100,
    Math.max(1, Math.floor(Number(limit) || 20))
  );

  return sql`
    SELECT *
    FROM (
      SELECT m.*
      FROM agent_messages m
      JOIN agent_conversations c
        ON c.id = m.conversation_id
      WHERE c.id = ${conversationId}
        AND c.user_id = ${userId}
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT ${safeLimit}
    ) recent
    ORDER BY created_at ASC, id ASC
  `;
}

export async function loadConversationContext(
  userId,
  conversationId
) {
  const messages = await getConversationMessages(
    userId,
    conversationId,
    AGENT_LIMITS.contextMessages
  );

  const context = selectConversationContext(messages);

  return context.map((message) =>
    message.role === "user"
      ? new HumanMessage(message.content)
      : new AIMessage(message.content)
  );
}

export async function saveConversationTurn({
  userId,
  conversationId,
  question,
  answer,
  sources = [],
  activity = [],
}) {
  if (!userId || !conversationId) {
    throw new Error("Conversation identifiers are required.");
  }

  if (
    typeof question !== "string" ||
    !question.trim() ||
    typeof answer !== "string" ||
    !answer.trim()
  ) {
    throw new Error("Valid conversation messages are required.");
  }

  const sql = getDatabase();

  const userMessageId = randomUUID();
  const assistantMessageId = randomUUID();

  const results = await sql.transaction([
    sql`
      INSERT INTO agent_messages (
        id,
        conversation_id,
        role,
        content
      )
      SELECT
        ${userMessageId},
        id,
        'user',
        ${question}
      FROM agent_conversations
      WHERE id = ${conversationId}
        AND user_id = ${userId}
      RETURNING id
    `,

    sql`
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
        ${assistantMessageId},
        id,
        'assistant',
        ${answer},
        ${JSON.stringify(sources)}::jsonb,
        ${JSON.stringify(activity)}::jsonb,
        NOW() + INTERVAL '1 microsecond'
      FROM agent_conversations
      WHERE id = ${conversationId}
        AND user_id = ${userId}
      RETURNING id
    `,

    sql`
      UPDATE agent_conversations
      SET updated_at = NOW()
      WHERE id = ${conversationId}
        AND user_id = ${userId}
      RETURNING id
    `,
  ]);

  if (results.some((rows) => rows.length !== 1)) {
    throw new Error("Conversation is unavailable.");
  }

  return {
    userMessageId,
    assistantMessageId,
  };
}

export async function deleteConversation(
  userId,
  conversationId
) {
  if (!userId || !conversationId) {
    throw new Error("Conversation identifiers are required.");
  }

  const sql = getDatabase();

  const rows = await sql`
    DELETE FROM agent_conversations
    WHERE id = ${conversationId}
      AND user_id = ${userId}
    RETURNING id
  `;

  return rows.length === 1;
}

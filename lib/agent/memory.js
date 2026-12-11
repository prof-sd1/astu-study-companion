import { randomUUID } from "node:crypto";

import {
  HumanMessage,
  AIMessage,
} from "@langchain/core/messages";

import { getDatabase } from "@/lib/database";
import { AGENT_LIMITS } from "./limits.js";
import { selectConversationContext } from "./context.js";
import { persistConversationTurn } from "./turnStore.js";

import {
  validateAgentUser,
  AgentAuthorizationError,
} from "./authorization.js";

import {
  getConversationScope,
} from "./conversationPolicy.js";

export async function createConversation(user, title) {
  validateAgentUser(user);

  const sql = getDatabase();
  const id = randomUUID();
  const scope = getConversationScope(user);

  const safeTitle =
    String(title || "New conversation")
      .trim()
      .slice(0, 100) || "New conversation";

  const rows = await sql`
    INSERT INTO agent_conversations (
      id,
      user_id,
      title,
      access_scope
    )
    SELECT
      ${id},
      u.id,
      ${safeTitle},
      ${scope}
    FROM "user" u
    WHERE u.id = ${user.id}
      AND u.role = ${user.role}
      AND u.banned = FALSE
    RETURNING *
  `;

  if (rows.length !== 1) {
    throw new AgentAuthorizationError(
      "Account permissions changed."
    );
  }

  return rows[0];
}

export async function listConversations(user) {
  validateAgentUser(user);

  const sql = getDatabase();

  return sql`
    SELECT
      c.id,
      c.title,
      c.created_at,
      c.updated_at,
      c.access_scope
    FROM agent_conversations c
    JOIN "user" u ON u.id = c.user_id
    WHERE c.user_id = ${user.id}
      AND u.role = ${user.role}
      AND u.banned = FALSE
      AND (
        c.access_scope = 'student'
        OR (
          u.role = 'admin'
          AND c.access_scope = 'admin'
        )
      )
    ORDER BY c.updated_at DESC
    LIMIT 100
  `;
}

export async function getConversation(user, conversationId) {
  validateAgentUser(user);

  if (!conversationId) {
    throw new Error("Conversation ID is required.");
  }

  const sql = getDatabase();

  const rows = await sql`
    SELECT c.*
    FROM agent_conversations c
    JOIN "user" u ON u.id = c.user_id
    WHERE c.id = ${conversationId}
      AND c.user_id = ${user.id}
      AND u.role = ${user.role}
      AND u.banned = FALSE
      AND (
        c.access_scope = 'student'
        OR (
          u.role = 'admin'
          AND c.access_scope = 'admin'
        )
      )
    LIMIT 1
  `;

  return rows[0] ?? null;
}

export async function getConversationMessages(
  user,
  conversationId,
  limit = 20
) {
  validateAgentUser(user);

  if (!conversationId) {
    throw new Error("Conversation ID is required.");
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
      JOIN "user" u ON u.id = c.user_id
      WHERE c.id = ${conversationId}
        AND c.user_id = ${user.id}
        AND u.role = ${user.role}
        AND u.banned = FALSE
        AND (
          c.access_scope = 'student'
          OR (
            u.role = 'admin'
            AND c.access_scope = 'admin'
          )
        )
      ORDER BY m.created_at DESC, m.id DESC
      LIMIT ${safeLimit}
    ) recent
    ORDER BY created_at ASC, id ASC
  `;
}

export async function loadConversationContext(
  user,
  conversationId
) {
  const messages = await getConversationMessages(
    user,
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

export { ConversationConflictError } from "./turnStore.js";

export async function saveConversationTurn(options) {
  return persistConversationTurn(getDatabase(), options);
}

export async function deleteConversation(
  user,
  conversationId
) {
  validateAgentUser(user);

  if (!conversationId) {
    throw new Error("Conversation ID is required.");
  }

  const sql = getDatabase();

  const rows = await sql`
    DELETE FROM agent_conversations c
    USING "user" u
    WHERE c.id = ${conversationId}
      AND c.user_id = ${user.id}
      AND u.id = c.user_id
      AND u.role = ${user.role}
      AND u.banned = FALSE
      AND (
        c.access_scope = 'student'
        OR (
          u.role = 'admin'
          AND c.access_scope = 'admin'
        )
      )
    RETURNING c.id
  `;

  return rows.length === 1;
}

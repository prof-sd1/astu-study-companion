import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

import {
  persistConversationTurn,
  ConversationConflictError,
} from "../../lib/agent/turnStore.js";

const production = dotenv.config({
  path: ".env.local",
}).parsed;

const testing = dotenv.config({
  path: ".env.test.local",
}).parsed;

if (!production?.DATABASE_URL || !testing?.TEST_DATABASE_URL) {
  throw new Error("Database configuration is missing.");
}

const normalize = (host) => host.replace("-pooler.", ".");

const productionHost = normalize(
  new URL(production.DATABASE_URL).hostname
);

const testHost = normalize(
  new URL(testing.TEST_DATABASE_URL).hostname
);

if (productionHost === testHost) {
  throw new Error("Refusing to test against production.");
}

if (!testHost.startsWith("ep-flat-surf-bdewo4kk.")) {
  throw new Error("Unexpected test database endpoint.");
}

if (process.env.CONFIRM_TEST_BRANCH !== "agent-concurrency-test") {
  throw new Error("Confirm the isolated test branch first.");
}

const sql = neon(testing.TEST_DATABASE_URL);

test("Conversation persistence handles concurrent writes", async () => {
  const userId = randomUUID();
  const conversationId = randomUUID();

  const options = {
    user: {
      id: userId,
      role: "student",
      banned: false,
    },
    conversationId,
    question: "Synthetic question",
    answer: "Synthetic answer",
  };

  try {
    await sql`
      INSERT INTO "user" (id, name, email, role)
      VALUES (
        ${userId},
        'Concurrency Test User',
        ${`test-${userId}@example.invalid`},
        'student'
      )
    `;

    await sql`
      INSERT INTO agent_conversations (
        id, user_id, title, access_scope
      )
      VALUES (
        ${conversationId},
        ${userId},
        'Synthetic concurrency test', 'student'
      )
    `;

    const first = await persistConversationTurn(sql, {
      ...options,
      expectedRevision: 0,
    });

    assert.equal(first.revision, 1);

    const second = await persistConversationTurn(sql, {
      ...options,
      expectedRevision: 1,
    });

    assert.equal(second.revision, 2);

    const results = await Promise.allSettled([
      persistConversationTurn(sql, {
        ...options,
        expectedRevision: 2,
        question: "Concurrent question A",
      }),
      persistConversationTurn(sql, {
        ...options,
        expectedRevision: 2,
        question: "Concurrent question B",
      }),
    ]);

    const successful = results.filter(
      (result) => result.status === "fulfilled"
    );

    const rejected = results.filter(
      (result) => result.status === "rejected"
    );

    assert.equal(successful.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(successful[0].value.revision, 3);

    assert.ok(
      rejected[0].reason instanceof ConversationConflictError
    );

    assert.equal(rejected[0].reason.status, 409);

    const [conversation] = await sql`
      SELECT revision
      FROM agent_conversations
      WHERE id = ${conversationId}
        AND user_id = ${userId}
    `;

    assert.equal(conversation.revision, 3);

    const messages = await sql`
      SELECT role, content
      FROM agent_messages
      WHERE conversation_id = ${conversationId}
      ORDER BY created_at ASC, id ASC
    `;

    assert.equal(messages.length, 6);

    assert.deepEqual(
      messages.map((message) => message.role),
      [
        "user", "assistant",
        "user", "assistant",
        "user", "assistant",
      ]
    );

    console.log("Successful concurrent writes:", successful.length);
    console.log("Rejected concurrent writes:", rejected.length);
    console.log("Final revision:", conversation.revision);
    console.log("Final message count:", messages.length);
    console.log("Message ordering: PASS");

  } finally {
    await sql`
      DELETE FROM agent_conversations
      WHERE id = ${conversationId}
        AND user_id = ${userId}
    `;

    await sql`
      DELETE FROM "user"
      WHERE id = ${userId}
        AND email = ${`test-${userId}@example.invalid`}
    `;

    console.log("Synthetic test data cleaned up.");
  }
});

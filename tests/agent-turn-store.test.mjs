import test from "node:test";
import assert from "node:assert/strict";

import {
  persistConversationTurn,
  ConversationConflictError,
} from "../lib/agent/turnStore.js";

const options = {
  user: {
    id: "test-user",
    role: "student",
    banned: false,
  },
  conversationId: "test-conversation",
  expectedRevision: 0,
  question: "Test question",
  answer: "Test answer",
};

test("Successful turn returns the updated revision", async () => {
  const sql = async () => [
    { revision: 1, message_count: 2 },
  ];

  const result = await persistConversationTurn(sql, options);

  assert.equal(result.revision, 1);
  assert.ok(result.userMessageId);
  assert.ok(result.assistantMessageId);
  assert.notEqual(
    result.userMessageId,
    result.assistantMessageId
  );
});

test("Stale conversation revision returns conflict", async () => {
  const sql = async () => [];

  await assert.rejects(
    persistConversationTurn(sql, options),
    (error) =>
      error instanceof ConversationConflictError &&
      error.status === 409
  );
});

test("Missing revision is rejected", async () => {
  const sql = async () => {
    assert.fail("Database should not be called");
  };

  await assert.rejects(
    persistConversationTurn(sql, {
      ...options,
      expectedRevision: undefined,
    }),
    /valid conversation revision/
  );
});

test("Negative revision is rejected", async () => {
  const sql = async () => {
    assert.fail("Database should not be called");
  };

  await assert.rejects(
    persistConversationTurn(sql, {
      ...options,
      expectedRevision: -1,
    }),
    /valid conversation revision/
  );
});

test("Empty answer is rejected", async () => {
  const sql = async () => {
    assert.fail("Database should not be called");
  };

  await assert.rejects(
    persistConversationTurn(sql, {
      ...options,
      answer: "",
    }),
    /Valid conversation messages/
  );
});

test("Database failures propagate without reporting success", async () => {
  const sql = async () => {
    throw new Error("Database unavailable");
  };

  await assert.rejects(
    persistConversationTurn(sql, options),
    /Database unavailable/
  );
});

import test from "node:test";
import assert from "node:assert/strict";

import {
  selectConversationContext,
} from "../lib/agent/context.js";

function createTurn(question, answer) {
  return [
    { role: "user", content: question },
    { role: "assistant", content: answer },
  ];
}

test("Empty conversation returns empty context", () => {
  assert.deepEqual(selectConversationContext([]), []);
});

test("Complete conversation turns are preserved", () => {
  const messages = createTurn("Question", "Answer");

  assert.deepEqual(
    selectConversationContext(messages),
    messages
  );
});

test("Context respects the message limit", () => {
  const messages = Array.from(
    { length: 15 },
    (_, index) => createTurn(
      `Question ${index}`,
      `Answer ${index}`
    )
  ).flat();

  const result = selectConversationContext(messages);

  assert.equal(result.length, 20);
  assert.equal(result[0].content, "Question 5");
});

test("Context respects the character limit", () => {
  const messages = [
    ...createTurn("a".repeat(20), "b".repeat(20)),
    ...createTurn("c".repeat(10), "d".repeat(10)),
  ];

  const result = selectConversationContext(messages, {
    contextMessages: 20,
    contextCharacters: 30,
  });

  assert.equal(result.length, 2);
  assert.equal(result[0].content, "c".repeat(10));
});

test("Oversized turns are excluded", () => {
  const messages = createTurn(
    "Question",
    "a".repeat(40001)
  );

  assert.deepEqual(
    selectConversationContext(messages),
    []
  );
});

test("Incomplete turns are not included", () => {
  const messages = [
    { role: "assistant", content: "Incomplete turn" },
    ...createTurn("Question", "Answer"),
  ];

  assert.equal(
    selectConversationContext(messages).length,
    2
  );
});

test("Context selection does not mutate saved messages", () => {
  const messages = createTurn("Question", "Answer");
  const original = structuredClone(messages);

  selectConversationContext(messages);

  assert.deepEqual(messages, original);
});

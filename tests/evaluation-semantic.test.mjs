import test from "node:test";
import assert from "node:assert/strict";

import {
  scoreJudgment,
} from "../evaluation/metrics/semantic.mjs";

function sample(overrides = {}) {
  return {
    facts: [
      {
        index: 0,
        correct: true,
        explanation: "Correct",
      },
      {
        index: 1,
        correct: false,
        explanation: "Missing",
      },
    ],
    supportedClaims: 3,
    unsupportedClaims: 1,
    contradictedClaims: 0,
    appropriateAbstention: false,
    explanation: "Test assessment",
    ...overrides,
  };
}

test("Semantic correctness measures expected facts", () => {
  const result = scoreJudgment(
    sample(),
    ["Fact A", "Fact B"]
  );

  assert.equal(result.correctness, 0.5);
});

test("Faithfulness measures supported claims", () => {
  const result = scoreJudgment(
    sample(),
    ["Fact A", "Fact B"]
  );

  assert.equal(result.faithfulness, 0.75);
});

test("Contradicted claims reduce faithfulness", () => {
  const result = scoreJudgment(
    sample({ contradictedClaims: 2 }),
    ["Fact A", "Fact B"]
  );

  assert.equal(result.faithfulness, 0.5);
});

test("No factual claims produces null faithfulness", () => {
  const result = scoreJudgment(
    sample({
      supportedClaims: 0,
      unsupportedClaims: 0,
      contradictedClaims: 0,
    }),
    ["Fact A", "Fact B"]
  );

  assert.equal(result.faithfulness, null);
});

test("Duplicate fact assessments are rejected", () => {
  assert.throws(() => scoreJudgment(
    sample({
      facts: [
        {
          index: 0,
          correct: true,
          explanation: "Correct",
        },
        {
          index: 0,
          correct: true,
          explanation: "Duplicate",
        },
      ],
    }),
    ["Fact A", "Fact B"]
  ));
});

test("Missing fact assessments are rejected", () => {
  assert.throws(() => scoreJudgment(
    sample({ facts: [] }),
    ["Fact A", "Fact B"]
  ));
});

test("Negative claim counts are rejected", () => {
  assert.throws(() => scoreJudgment(
    sample({ supportedClaims: -1 }),
    ["Fact A", "Fact B"]
  ));
});

test("Invalid boolean assessments are rejected", () => {
  assert.throws(() => scoreJudgment(
    sample({ appropriateAbstention: "yes" }),
    ["Fact A", "Fact B"]
  ));
});

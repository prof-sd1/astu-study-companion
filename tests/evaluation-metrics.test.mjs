import test from "node:test";
import assert from "node:assert/strict";

import {
  evaluateRetrieval,
  summarizeRetrieval,
} from "../evaluation/metrics/retrieval.mjs";

import {
  evaluateToolSelection,
} from "../evaluation/metrics/agent.mjs";

import {
  evaluateCitationReferences,
} from "../evaluation/metrics/answer.mjs";

test("Retrieval calculates precision and recall", () => {
  const result = evaluateRetrieval({
    retrievedDocuments: ["a", "b", "c", "d", "e"],
    relevantDocuments: ["a", "c", "f"],
    k: 5,
  });

  assert.equal(result.precision, 0.4);
  assert.equal(result.recall, 2 / 3);
  assert.equal(result.reciprocalRank, 1);
  assert.equal(result.hit, 1);
});

test("Retrieval does not double-count duplicates", () => {
  const result = evaluateRetrieval({
    retrievedDocuments: ["a", "a", "b"],
    relevantDocuments: ["a", "b"],
    k: 5,
  });

  assert.equal(result.matchedCount, 2);
  assert.equal(result.recall, 1);
});

test("Retrieval handles no matching results", () => {
  const result = evaluateRetrieval({
    retrievedDocuments: ["x", "y"],
    relevantDocuments: ["a"],
    k: 5,
  });

  assert.equal(result.precision, 0);
  assert.equal(result.recall, 0);
  assert.equal(result.hit, 0);
});

test("Retrieval calculates reciprocal rank", () => {
  const result = evaluateRetrieval({
    retrievedDocuments: ["x", "a"],
    relevantDocuments: ["a"],
    k: 5,
  });

  assert.equal(result.reciprocalRank, 0.5);
});

test("Retrieval handles empty relevance labels", () => {
  const result = evaluateRetrieval({
    retrievedDocuments: [],
    relevantDocuments: [],
  });

  assert.equal(result.recall, null);
  assert.equal(result.hit, null);
});

test("Retrieval rejects invalid K", () => {
  assert.throws(() => evaluateRetrieval({
    retrievedDocuments: [],
    relevantDocuments: [],
    k: 0,
  }));
});

test("Retrieval summary averages case metrics", () => {
  const result = summarizeRetrieval([
    {
      precision: 0.4,
      recall: 1,
      reciprocalRank: 1,
      hit: 1,
    },
    {
      precision: 0,
      recall: 0,
      reciprocalRank: 0,
      hit: 0,
    },
  ]);

  assert.equal(result.precision, 0.2);
  assert.equal(result.recall, 0.5);
  assert.equal(result.mrr, 0.5);
  assert.equal(result.hitRate, 0.5);
});

test("Agent recognizes required successful tools", () => {
  const result = evaluateToolSelection({
    expectedTools: ["search_lectures"],
    successfulTools: ["search_lectures"],
  });

  assert.equal(result.passed, true);
  assert.equal(result.recall, 1);
});

test("Agent identifies missing tools", () => {
  const result = evaluateToolSelection({
    expectedTools: ["search_lectures"],
    successfulTools: ["list_documents"],
  });

  assert.equal(result.passed, false);
  assert.deepEqual(result.missing, ["search_lectures"]);
});

test("Agent reports additional tools", () => {
  const result = evaluateToolSelection({
    expectedTools: ["search_lectures"],
    successfulTools: [
      "search_lectures",
      "list_documents",
    ],
  });

  assert.equal(result.passed, true);
  assert.equal(result.precision, 0.5);
});

test("Citation evaluator validates existing references", () => {
  const result = evaluateCitationReferences({
    answer: "A stack follows LIFO [Source 1].",
    sources: [
      {
        source: "Source 1",
        documentId: "stack",
      },
    ],
    relevantDocuments: ["stack"],
  });

  assert.equal(result.referenceValidity, 1);
  assert.equal(result.sourceRelevance, 1);
});

test("Citation evaluator detects invented references", () => {
  const result = evaluateCitationReferences({
    answer: "An explanation [Source 9].",
    sources: [],
    relevantDocuments: ["stack"],
  });

  assert.deepEqual(result.invalid, [9]);
  assert.equal(result.referenceValidity, 0);
});

test("Citation evaluator detects irrelevant sources", () => {
  const result = evaluateCitationReferences({
    answer: "A stack follows LIFO [Source 1].",
    sources: [
      {
        source: "Source 1",
        documentId: "queue",
      },
    ],
    relevantDocuments: ["stack"],
  });

  assert.equal(result.referenceValidity, 1);
  assert.equal(result.sourceRelevance, 0);
});

test("Citation evaluator distinguishes absent citations", () => {
  const result = evaluateCitationReferences({
    answer: "Insufficient lecture material.",
    sources: [],
    relevantDocuments: [],
  });

  assert.equal(result.hasCitations, false);
  assert.equal(result.referenceValidity, null);
});

test("Citation evaluator recognizes grouped references", () => {
  const result = evaluateCitationReferences({
    answer: "Explanation [Source 1, Source 2].",
    sources: [
      { source: "Source 1", documentId: "a" },
      { source: "Source 2", documentId: "b" },
    ],
    relevantDocuments: ["a", "b"],
  });

  assert.deepEqual(result.references, [1, 2]);
  assert.equal(result.referenceValidity, 1);
  assert.equal(result.sourceRelevance, 1);
});

test("Citation evaluator detects invalid grouped references", () => {
  const result = evaluateCitationReferences({
    answer: "Explanation [Source 1, Source 9].",
    sources: [
      { source: "Source 1", documentId: "a" },
    ],
    relevantDocuments: ["a"],
  });

  assert.deepEqual(result.invalid, [9]);
  assert.equal(result.referenceValidity, 0.5);
});

test("Citation evaluator deduplicates repeated references", () => {
  const result = evaluateCitationReferences({
    answer: "First [Source 1]. Second [Source 1, Source 2].",
    sources: [
      { source: "Source 1", documentId: "a" },
      { source: "Source 2", documentId: "b" },
    ],
    relevantDocuments: ["a", "b"],
  });

  assert.deepEqual(result.references, [1, 2]);
  assert.equal(result.referenceValidity, 1);
});

test("Citation evaluator ignores ordinary bracketed text", () => {
  const result = evaluateCitationReferences({
    answer: "An array [1, 2, 3] and [example].",
    sources: [],
    relevantDocuments: [],
  });

  assert.equal(result.hasCitations, false);
  assert.equal(result.referenceValidity, null);
});

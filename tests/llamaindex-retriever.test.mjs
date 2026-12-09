import test from "node:test";
import assert from "node:assert/strict";

import {
  LectureRetriever,
} from "../lib/rag/retriever.js";

import {
  MetadataMode,
} from "@llamaindex/core/schema";

const embedding = Array(768).fill(0.01);

const row = {
  id: "test-chunk-1",
  document_id: "document-1",
  file_name: "networking.pdf",
  chunk_index: 1,
  total_chunks: 5,
  pages: 10,
  content: "The network layer handles routing.",
  distance: 0.2,
};

function setup(role = "student", options = {}) {
  const calls = [];

  const retriever = new LectureRetriever({
    user: {
      id: "user-1",
      role,
    },

    embedQuery: async (query) => {
      calls.push({ query });
      return embedding;
    },

    searchLectureChunks: async (params) => {
      calls.push(params);
      return [row];
    },

    ...options,
  });

  return { retriever, calls };
}

test("Retriever returns LlamaIndex nodes and scores", async () => {
  const { retriever } = setup();

  const results = await retriever.retrieve({
    query: "What is the network layer?",
  });

  assert.equal(results.length, 1);

  assert.equal(
    results[0].node.getContent(MetadataMode.NONE),
    row.content
  );

  assert.equal(results[0].score, 0.8);
});

test("Student retrieval forwards ownership restrictions", async () => {
  const { retriever, calls } = setup();

  await retriever.retrieve({
    query: "Explain networking.",
  });

  assert.equal(calls[1].ownerId, "user-1");
  assert.equal(calls[1].isAdmin, false);
  assert.equal(calls[1].limit, 5);
});

test("Admin retrieval forwards admin permission", async () => {
  const { retriever, calls } = setup("admin");

  await retriever.retrieve({
    query: "Explain networking.",
  });

  assert.equal(calls[1].isAdmin, true);
});

test("Document filtering is preserved", async () => {
  const { retriever, calls } = setup("student", {
    documentId: "document-1",
  });

  await retriever.retrieve({
    query: "Explain routing.",
  });

  assert.equal(calls[1].documentId, "document-1");
});

test("Unauthenticated retrieval is rejected", () => {
  assert.throws(
    () => new LectureRetriever({}),
    /Authenticated user is required/
  );
});

test("Invalid retrieval limits are rejected", () => {
  assert.throws(
    () => setup("student", { limit: 100 }),
    /Invalid retrieval limit/
  );
});

test("Empty search results are handled", async () => {
  const { retriever } = setup("student", {
    searchLectureChunks: async () => [],
  });

  const results = await retriever.retrieve({
    query: "Unknown topic",
  });

  assert.deepEqual(results, []);
});

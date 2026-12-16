import test from "node:test";
import assert from "node:assert/strict";

import {
  createLectureNodes,
  chunkLectureText,
  lectureRowToNode,
} from "../lib/rag/llamaindex.js";

import {
  MetadataMode,
} from "@llamaindex/core/schema";

const lecture = Array.from(
  { length: 30 },
  (_, i) =>
    `Lesson ${i + 1}: Computer networks allow devices to exchange information.`
).join("\n");

test("LlamaIndex creates multiple lecture nodes", async () => {
  const nodes = await createLectureNodes(
    lecture,
    { fileName: "networking.pdf" },
    { chunkSize: 64, chunkOverlap: 10 }
  );

  assert.ok(nodes.length > 1);

  for (const node of nodes) {
    assert.ok(node.getContent(MetadataMode.NONE).trim());
    assert.equal(node.metadata.fileName, "networking.pdf");
  }
});

test("LlamaIndex chunks match existing upload structure", async () => {
  const chunks = await chunkLectureText(lecture);

  assert.ok(chunks.length > 0);
  assert.equal(chunks[0].id, "chunk-1");
  assert.equal(typeof chunks[0].text, "string");
});

test("Empty lecture text is rejected", async () => {
  await assert.rejects(
    () => createLectureNodes(" "),
    /Lecture text is required/
  );
});

test("Invalid chunk configuration is rejected", async () => {
  await assert.rejects(
    () => createLectureNodes(lecture, {}, {
      chunkSize: 64,
      chunkOverlap: 64,
    }),
    /Invalid chunk configuration/
  );
});

test("Existing database rows become LlamaIndex nodes", () => {
  const node = lectureRowToNode({
    id: "test-chunk-1",
    content: "The network layer handles routing.",
    document_id: "test-document",
    file_name: "networking.pdf",
    chunk_index: 1,
    total_chunks: 5,
    pages: 10,
  });

  assert.equal(
    node.getContent(MetadataMode.NONE),
    "The network layer handles routing."
  );

  assert.equal(node.metadata.documentId, "test-document");
  assert.equal(node.metadata.fileName, "networking.pdf");
  assert.equal(node.metadata.chunkIndex, 1);
});

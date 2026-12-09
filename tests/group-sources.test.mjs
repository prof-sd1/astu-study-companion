import test from "node:test";
import assert from "node:assert/strict";
import { groupSources } from "../lib/ui/groupSources.js";

test("Sources are grouped by document", () => {
  const groups = groupSources([
    { documentId: "a", fileName: "Math.pdf", chunkIndex: 1, score: 0.8 },
    { documentId: "a", fileName: "Math.pdf", chunkIndex: 2, score: 0.9 },
    { documentId: "b", fileName: "Physics.pdf", chunkIndex: 1, score: 0.7 },
  ]);

  assert.equal(groups.length, 2);
  assert.equal(groups[0].chunks.length, 2);
  assert.equal(groups[1].chunks.length, 1);
});

test("Chunks are sorted by similarity", () => {
  const [group] = groupSources([
    { documentId: "a", fileName: "Math.pdf", chunkIndex: 1, score: 0.6 },
    { documentId: "a", fileName: "Math.pdf", chunkIndex: 2, score: 0.9 },
  ]);

  assert.equal(group.chunks[0].chunkIndex, 2);
});

test("Duplicate chunks retain their highest score", () => {
  const [group] = groupSources([
    { documentId: "a", fileName: "Math.pdf", chunkIndex: 1, score: 0.6 },
    { documentId: "a", fileName: "Math.pdf", chunkIndex: 1, score: 0.9 },
  ]);

  assert.equal(group.chunks.length, 1);
  assert.equal(group.chunks[0].score, 0.9);
});

test("Different documents with identical filenames remain separate", () => {
  const groups = groupSources([
    { documentId: "a", fileName: "Lecture.pdf", chunkIndex: 1 },
    { documentId: "b", fileName: "Lecture.pdf", chunkIndex: 1 },
  ]);

  assert.equal(groups.length, 2);
});

test("Empty or invalid sources are handled safely", () => {
  assert.deepEqual(groupSources([]), []);
  assert.deepEqual(groupSources(null), []);
  assert.deepEqual(groupSources(undefined), []);
  assert.deepEqual(groupSources([null]), []);
});

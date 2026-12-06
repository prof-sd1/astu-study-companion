import assert from "node:assert/strict";
import test from "node:test";
import { applyMigration } from "../scripts/migrate.mjs";
import {
  buildDocumentReplacementStatements,
  executeDocumentReplacement,
} from "../lib/databasePlan.js";

function chunk(overrides = {}) {
  return {
    id: "doc-a-chunk-1",
    documentId: "doc-a",
    fileName: "lecture.pdf",
    chunkIndex: 1,
    totalChunks: 1,
    pages: 2,
    content: "A lecture chunk",
    embedding: Array(768).fill(0.25),
    ...overrides,
  };
}

test("migration statements run in one transaction and propagate failure", async () => {
  const calls = [];
  const sql = {
    query() {
      throw new Error("migration must not issue standalone queries");
    },
    async transaction(callback) {
      calls.push("transaction");
      const transactionSql = {
        query(statement, params) {
          calls.push({ statement, params });
          return Promise.resolve([]);
        },
      };
      callback(transactionSql);
      throw new Error("simulated migration failure");
    },
  };

  await assert.rejects(
    applyMigration(sql, "CREATE TABLE one (id integer);\nCREATE TABLE two (id integer);"),
    /simulated migration failure/
  );
  assert.equal(calls[0], "transaction");
  assert.equal(calls.filter((call) => typeof call !== "string").length, 2);
});

test("replacement deletes only the selected document before inserting new chunks", () => {
  const statements = buildDocumentReplacementStatements("student-a", "doc-a", [
    chunk(),
    chunk({ id: "doc-a-chunk-2", chunkIndex: 2 }),
  ]);

  assert.match(statements[0].text, /^DELETE FROM lecture_chunks WHERE owner_id = \$1 AND document_id = \$2$/);
  assert.deepEqual(statements[0].params, ["student-a", "doc-a"]);
  assert.equal(statements.length, 3);
  assert.equal(statements[1].params[1], "student-a");
  assert.equal(statements[1].params[2], "doc-a");
  assert.equal(statements[2].params[1], "student-a");
  assert.equal(statements[2].params[2], "doc-a");
  assert.ok(!statements[0].text.includes("doc-b"));
});

test("replacement propagates transaction failure without exposing a successful write", async () => {
  const calls = [];
  const sql = {
    async transaction(callback) {
      const transactionSql = {
        query(statement, params) {
          calls.push({ statement, params });
          return Promise.resolve([]);
        },
      };
      callback(transactionSql);
      throw new Error("simulated replacement failure");
    },
  };

  await assert.rejects(
    executeDocumentReplacement(sql, "student-a", "doc-a", [chunk()]),
    /simulated replacement failure/
  );
  assert.match(calls[0].statement, /^DELETE FROM lecture_chunks/);
  assert.deepEqual(calls[0].params, ["student-a", "doc-a"]);
  assert.equal(calls.length, 2);
});

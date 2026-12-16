import test from "node:test";
import assert from "node:assert/strict";

import {
  validateJournal,
  applyAuthMigrations
} from "../scripts/migrate-auth.mjs";

const migrations = [
  {
    folderMillis: 1000,
    hash: "hash-one",
    sql: ["CREATE TABLE example_one (id INT)"]
  },
  {
    folderMillis: 2000,
    hash: "hash-two",
    sql: ["CREATE TABLE example_two (id INT)"]
  }
];

test("Empty journal returns all migrations", () => {
  assert.deepEqual(
    validateJournal(migrations, []),
    migrations
  );
});

test("Applied migration is skipped", () => {
  assert.deepEqual(
    validateJournal(migrations, [
      { created_at: "1000", hash: "hash-one" }
    ]),
    [migrations[1]]
  );
});

test("Fully applied journal returns no migrations", () => {
  assert.deepEqual(
    validateJournal(migrations, [
      { created_at: "1000", hash: "hash-one" },
      { created_at: "2000", hash: "hash-two" }
    ]),
    []
  );
});

test("Modified migration hash is rejected", () => {
  assert.throws(
    () => validateJournal(migrations, [
      { created_at: "1000", hash: "modified" }
    ]),
    /hash mismatch/
  );
});

test("Unexpected migration timestamp is rejected", () => {
  assert.throws(
    () => validateJournal(migrations, [
      { created_at: "9999", hash: "hash-one" }
    ]),
    /timestamp mismatch/
  );
});

test("Unexpected additional migration is rejected", () => {
  assert.throws(
    () => validateJournal([], [
      { created_at: "1000", hash: "hash-one" }
    ]),
    /Unexpected migration history/
  );
});

test("Migration SQL and journal share one transaction", async () => {
  let statements = [];
  let transactions = 0;

  const sql = async () => [{ exists: false }];

  sql.transaction = async callback => {
    transactions++;

    statements = callback({
      query: (text, params) => ({ text, params })
    });
  };

  const count = await applyAuthMigrations(
    sql,
    migrations
  );

  assert.equal(count, 2);
  assert.equal(transactions, 1);

  assert.match(
    statements[0].text,
    /pg_advisory_xact_lock/
  );

  assert.equal(
    statements.filter(statement =>
      statement.text.includes(
        "INSERT INTO drizzle.__drizzle_migrations"
      )
    ).length,
    2
  );
});

test("Transaction failure propagates", async () => {
  const sql = async () => [{ exists: false }];

  sql.transaction = async () => {
    throw new Error("Simulated transaction failure");
  };

  await assert.rejects(
    () => applyAuthMigrations(sql, migrations),
    /Simulated transaction failure/
  );
});

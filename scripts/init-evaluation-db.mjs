import assert from "node:assert/strict";
import dotenv from "dotenv";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { neon } from "@neondatabase/serverless";

const expectedHost =
  "ep-morning-pond-beyg32qi.c-9.us-east-2.aws.neon.tech";

const read = file =>
  dotenv.parse(readFileSync(file));

const host = url =>
  new URL(url).hostname.replace("-pooler.", ".");

assert.equal(
  process.env.CONFIRM_EVALUATION_INIT,
  "yes",
  "Explicit initialization approval required."
);

const candidate =
  read(".env.evaluation.local").TEST_DATABASE_URL;

const production =
  read(".env.local").DATABASE_URL;

const previous =
  read(".env.test.local").TEST_DATABASE_URL;

assert.equal(host(candidate), expectedHost);
assert.equal(new URL(candidate).pathname, "/neondb");
assert.notEqual(host(candidate), host(production));
assert.notEqual(host(candidate), host(previous));

const sql = neon(candidate);

const tables = await sql`
  SELECT table_name
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_type = 'BASE TABLE'
`;

assert.equal(
  tables.length,
  0,
  "Initialization requires an empty database."
);

const env = {
  ...process.env,
  DATABASE_URL: candidate,
  CONFIRM_AUTH_MIGRATION: "isolated-evaluation",
  CONFIRM_DATABASE_MIGRATION: "isolated-evaluation",
  ENV_FILE: ".env.evaluation.local",
  NODE_OPTIONS: "--dns-result-order=ipv4first",
};

for (const script of [
  "scripts/migrate-auth.mjs",
  "scripts/migrate.mjs",
]) {
  execFileSync(process.execPath, [script], {
    env,
    stdio: "inherit",
  });
}

console.log("EVALUATION DATABASE INITIALIZATION: PASS");

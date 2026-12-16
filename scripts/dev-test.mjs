import dotenv from "dotenv";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { neon } from "@neondatabase/serverless";

const production = dotenv.parse(
  readFileSync(".env.local")
);

const testing = dotenv.parse(
  readFileSync(".env.evaluation.local")
);

const normalize = (host) =>
  host.replace("-pooler.", ".");

if (!production.DATABASE_URL || !testing.TEST_DATABASE_URL) {
  throw new Error("Database configuration missing.");
}

const productionHost = normalize(
  new URL(production.DATABASE_URL).hostname
);

const testHost = normalize(
  new URL(testing.TEST_DATABASE_URL).hostname
);

if (
  productionHost === testHost ||
  testHost !== "ep-morning-pond-beyg32qi.c-9.us-east-2.aws.neon.tech"
) {
  throw new Error("Unsafe database configuration. Startup blocked.");
}

const sql = neon(testing.TEST_DATABASE_URL);

const columns = await sql`
  SELECT column_name
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'agent_conversations'
    AND column_name = 'access_scope'
`;

if (columns.length !== 1) {
  throw new Error("Migration 006 is missing.");
}

console.log("======================================");
console.log("ASTU STUDY COMPANION - TEST MODE");
console.log("Database:", testHost);
console.log("Migration 006: PRESENT");
console.log("Production database: NOT USED");
console.log("======================================");

const child = spawn(
  "npm",
  ["run", "dev", "--", "--hostname", "127.0.0.1", "--port", "3000"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      ...production,
      DATABASE_URL: testing.TEST_DATABASE_URL,
      BETTER_AUTH_URL: "http://localhost:3000",
      BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
    },
  }
);

child.on("exit", (code) => {
  process.exitCode = code ?? 0;
});

import dotenv from "dotenv";
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

export async function getEvaluationConfig() {
  if (
    process.env.CONFIRM_TEST_BRANCH !==
    "isolated-evaluation"
  ) {
    throw new Error(
      "Explicit isolated evaluation confirmation is required."
    );
  }

  const production = dotenv.parse(
    readFileSync(".env.local")
  );

  const testing = dotenv.parse(
    readFileSync(".env.evaluation.local")
  );

  if (
    !production.DATABASE_URL ||
    !testing.TEST_DATABASE_URL
  ) {
    throw new Error("Database configuration missing.");
  }

  const normalize = (host) =>
    host.replace("-pooler.", ".");

  const productionHost = normalize(
    new URL(production.DATABASE_URL).hostname
  );

  const testHost = normalize(
    new URL(testing.TEST_DATABASE_URL).hostname
  );

  if (
    productionHost === testHost ||
    testHost !==
      "ep-morning-pond-beyg32qi.c-9.us-east-2.aws.neon.tech"
  ) {
    throw new Error(
      "Unsafe evaluation database. Execution blocked."
    );
  }

  const databaseUrl = new URL(testing.TEST_DATABASE_URL);

  if (databaseUrl.pathname !== "/neondb") {
    throw new Error("Unexpected evaluation database name.");
  }

  const sql = neon(testing.TEST_DATABASE_URL);

  const [identity] = await sql`
    SELECT current_database() AS database
  `;

  if (identity.database !== "neondb") {
    throw new Error("Database identity verification failed.");
  }

  const migrations = await sql`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'agent_conversations'
      AND column_name = 'access_scope'
  `;

  if (migrations.length !== 1) {
    throw new Error("Required agent schema is missing.");
  }

  return {
    sql,
    testHost,
    baseUrl: "http://localhost:3100",
  };
}

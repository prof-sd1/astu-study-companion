import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

export function splitMigrationStatements(migration) {
  return migration
    .split(/;\s*(?:\n|$)/)
    .map((statement) => statement.trim())
    .filter(Boolean);
}

export async function applyMigration(sql, migration) {
  const statements = splitMigrationStatements(migration);

  await sql.transaction((transactionSql) =>
    statements.map((statement) =>
      transactionSql.query(statement, [])
    )
  );

  return statements.length;
}

export async function applyNamedMigration(sql, name, migration) {
  const statements = splitMigrationStatements(migration);

  await sql.transaction((transactionSql) => [
    ...statements.map((statement) =>
      transactionSql.query(statement, [])
    ),
    transactionSql.query(
      "INSERT INTO schema_migrations (name) VALUES ($1)",
      [name]
    ),
  ]);

  return statements.length;
}

export async function main() {
  dotenv.config({
    path: process.env.ENV_FILE || ".env.local",
  });

  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to run migrations.");
  }

  const directory = path.dirname(fileURLToPath(import.meta.url));
  const migrationsDirectory = path.join(directory, "..", "db");
  const target = new URL(databaseUrl);
  const host = target.hostname.replace("-pooler.", ".");

  if (
    process.env.CONFIRM_DATABASE_MIGRATION !==
      "isolated-evaluation" ||
    host !==
      "ep-morning-pond-beyg32qi.c-9.us-east-2.aws.neon.tech" ||
    target.pathname !== "/neondb"
  ) {
    throw new Error(
      "Migration denied: explicit isolated evaluation target required."
    );
  }

  const sql = neon(databaseUrl);

  const [identity] = await sql`
    SELECT current_database() AS database
  `;

  if (identity.database !== "neondb") {
    throw new Error("Database identity verification failed.");
  }

  console.log("Migration target:", host);

  await sql`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  const files = (await fs.readdir(migrationsDirectory))
    .filter((file) => /^\d+_[a-zA-Z0-9_-]+\.sql$/.test(file))
    .sort();

  for (const file of files) {
    const existing = await sql`
      SELECT name
      FROM schema_migrations
      WHERE name = ${file}
      LIMIT 1
    `;

    if (existing.length > 0) {
      console.log(`Skipping already applied migration: ${file}`);
      continue;
    }

    const migration = await fs.readFile(
      path.join(migrationsDirectory, file),
      "utf8"
    );

    const statementCount = await applyNamedMigration(
      sql,
      file,
      migration
    );

    console.log(
      `Applied ${file}: ${statementCount} statements atomically.`
    );
  }

  console.log("Database migrations completed.");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}

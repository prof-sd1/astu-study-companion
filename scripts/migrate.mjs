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
    statements.map((statement) => transactionSql.query(statement, []))
  );
  return statements.length;
}

export async function main() {
  dotenv.config({ path: process.env.ENV_FILE || ".env.local" });

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required to run migrations.");
  }

  const directory = path.dirname(fileURLToPath(import.meta.url));
  const migrationPath = path.join(directory, "..", "db", "001_lecture_chunks.sql");
  const migration = await fs.readFile(migrationPath, "utf8");
  const sql = neon(databaseUrl);
  const statementCount = await applyMigration(sql, migration);

  console.log(`Applied ${statementCount} Neon migration statements atomically.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}

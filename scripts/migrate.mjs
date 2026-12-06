import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: process.env.ENV_FILE || ".env.local" });

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run migrations.");
}

const directory = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.join(directory, "..", "db", "001_lecture_chunks.sql");
const migration = await fs.readFile(migrationPath, "utf8");
const statements = migration
  .split(/;\s*(?:\n|$)/)
  .map((statement) => statement.trim())
  .filter(Boolean);
const sql = neon(databaseUrl);

for (const statement of statements) {
  await sql.query(statement, []);
}

console.log(`Applied ${statements.length} Neon migration statements.`);

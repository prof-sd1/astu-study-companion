import assert from "node:assert/strict";
import { neon } from "@neondatabase/serverless";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { fileURLToPath, pathToFileURL } from "node:url";

const EVALUATION_HOST =
  "ep-morning-pond-beyg32qi.c-9.us-east-2.aws.neon.tech";

export function validateJournal(migrations, applied) {
  assert.ok(
    applied.length <= migrations.length,
    "Unexpected migration history."
  );

  for (let index = 0; index < applied.length; index++) {
    assert.equal(
      Number(applied[index].created_at),
      migrations[index].folderMillis,
      "Migration timestamp mismatch."
    );

    assert.equal(
      applied[index].hash,
      migrations[index].hash,
      "Migration hash mismatch."
    );
  }

  return migrations.slice(applied.length);
}

export async function applyAuthMigrations(sql, migrations) {
  const [journal] = await sql`
    SELECT to_regclass(
      'drizzle.__drizzle_migrations'
    ) IS NOT NULL AS exists
  `;

  const applied = journal.exists
    ? await sql`
        SELECT hash, created_at::text AS created_at
        FROM drizzle.__drizzle_migrations
        ORDER BY created_at, id
      `
    : [];

  const pending = validateJournal(migrations, applied);

  const expected = JSON.stringify(applied);

  await sql.transaction(tx => [
    tx.query(
      "SELECT pg_advisory_xact_lock(4815162342::bigint)",
      []
    ),

    tx.query(
      "CREATE SCHEMA IF NOT EXISTS drizzle",
      []
    ),

    tx.query(`
      CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
        id SERIAL PRIMARY KEY,
        hash TEXT NOT NULL,
        created_at BIGINT
      )
    `, []),

    tx.query(`
      SELECT 1 / CASE
        WHEN COALESCE(
          (
            SELECT jsonb_agg(
              jsonb_build_object(
                'hash', hash,
                'created_at', created_at::text
              )
              ORDER BY created_at, id
            )
            FROM drizzle.__drizzle_migrations
          ),
          '[]'::jsonb
        ) = $1::jsonb
        THEN 1
        ELSE 0
      END
    `, [expected]),

    ...pending.flatMap(migration => [
      ...migration.sql
        .map(statement => statement.trim())
        .filter(Boolean)
        .map(statement => tx.query(statement, [])),

      tx.query(`
        INSERT INTO drizzle.__drizzle_migrations
          (hash, created_at)
        VALUES ($1, $2)
      `, [
        migration.hash,
        migration.folderMillis
      ])
    ])
  ]);

  return pending.length;
}

export async function main() {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  assert.ok(
    databaseUrl,
    "Explicit DATABASE_URL is required."
  );

  assert.equal(
    process.env.CONFIRM_AUTH_MIGRATION,
    "isolated-evaluation",
    "Explicit migration approval required."
  );

  const target = new URL(databaseUrl);

  const host = target.hostname.replace("-pooler.", ".");

  assert.equal(host, EVALUATION_HOST);
  assert.equal(target.pathname, "/neondb");

  const sql = neon(databaseUrl);

  const [identity] = await sql`
    SELECT current_database() AS database
  `;

  assert.equal(identity.database, "neondb");

  const migrations = readMigrationFiles({
    migrationsFolder: fileURLToPath(
      new URL("../db/auth-migrations/", import.meta.url)
    )
  });

  console.log("Migration target:", host);

  const count = await applyAuthMigrations(sql, migrations);

  console.log("New migrations applied:", count);
  console.log("Atomic authentication migration: PASS");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}

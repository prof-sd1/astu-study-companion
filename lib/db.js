import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../db/auth-schema.js";

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured.");
}

export const db = drizzle(databaseUrl, { schema });

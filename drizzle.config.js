import dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";

dotenv.config({
  path: process.env.ENV_FILE || ".env.local",
});

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required for Drizzle migrations.");
}

export default defineConfig({
  schema: "./db/auth-schema.js",
  out: "./db/auth-migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});

import { GoogleGenAI } from "@google/genai";
import { neon } from "@neondatabase/serverless";

const DEFAULT_MAX_PDF_BYTES = 4 * 1024 * 1024;
const DEFAULT_MAX_EXTRACTED_TEXT_CHARS = 5_000_000;
const DEFAULT_MAX_DOCUMENT_CHUNKS = 200;
let geminiClient;
let databaseClient;

export class ConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ConfigurationError";
  }
}

function positiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const MAX_PDF_BYTES = positiveInteger(
  process.env.MAX_PDF_SIZE_BYTES,
  DEFAULT_MAX_PDF_BYTES
);

export const MAX_EXTRACTED_TEXT_CHARS = positiveInteger(
  process.env.MAX_EXTRACTED_TEXT_CHARS,
  DEFAULT_MAX_EXTRACTED_TEXT_CHARS
);

export const MAX_DOCUMENT_CHUNKS = positiveInteger(
  process.env.MAX_DOCUMENT_CHUNKS,
  DEFAULT_MAX_DOCUMENT_CHUNKS
);

export function getGeminiClient() {
  if (geminiClient) return geminiClient;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ConfigurationError("GEMINI_API_KEY is not configured.");
  }

  geminiClient = new GoogleGenAI({ apiKey });
  return geminiClient;
}

export function getDatabaseClient() {
  if (databaseClient) return databaseClient;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new ConfigurationError("DATABASE_URL is not configured.");
  }

  try {
    const parsedUrl = new URL(databaseUrl);
    if (!["postgres:", "postgresql:"].includes(parsedUrl.protocol)) {
      throw new Error("unsupported protocol");
    }
  } catch {
    throw new ConfigurationError("DATABASE_URL must be a valid PostgreSQL connection string.");
  }

  databaseClient = neon(databaseUrl);
  return databaseClient;
}

export function safeServerError(error, fallback = "The request could not be completed.") {
  if (error instanceof ConfigurationError) return error.message;
  return fallback;
}

export function statusFromError(error, fallback = 500) {
  const status = Number(error?.status || error?.code);
  return [400, 401, 403, 404, 409, 413, 422, 429, 500, 502, 503, 504].includes(status)
    ? status
    : fallback;
}

export function logServerError(label, error) {
  console.error(label, {
    name: error?.name || "Error",
    status: error?.status || error?.code || undefined,
  });
}

export function sanitizeFileName(name) {
  const cleaned = String(name || "lecture.pdf")
    .replace(/[^a-zA-Z0-9._ -]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  return cleaned || "lecture.pdf";
}

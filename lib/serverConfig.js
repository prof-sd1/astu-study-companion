import { ChromaClient } from "chromadb";
import { GoogleGenAI } from "@google/genai";

const DEFAULT_MAX_PDF_BYTES = 4 * 1024 * 1024;
const DEFAULT_MAX_EXTRACTED_TEXT_CHARS = 5_000_000;
const COLLECTION_NAME = "astu_lecture_chunks";

let chromaClient;
let geminiClient;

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

export function getCollectionName() {
  return process.env.CHROMA_COLLECTION || COLLECTION_NAME;
}

export function getGeminiClient() {
  if (geminiClient) return geminiClient;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ConfigurationError("GEMINI_API_KEY is not configured.");
  }

  geminiClient = new GoogleGenAI({ apiKey });
  return geminiClient;
}

export function getChromaClient() {
  if (chromaClient) return chromaClient;

  const configuredUrl = process.env.CHROMA_URL?.trim();
  if (!configuredUrl && process.env.NODE_ENV === "production") {
    throw new ConfigurationError("CHROMA_URL is not configured.");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(configuredUrl || "http://localhost:8000");
  } catch {
    throw new ConfigurationError("CHROMA_URL must be a valid HTTP(S) URL.");
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new ConfigurationError("CHROMA_URL must use http or https.");
  }

  const token =
    process.env.CHROMA_API_KEY?.trim() || process.env.CHROMA_AUTH_TOKEN?.trim();
  const headers = token ? { "x-chroma-token": token } : undefined;
  const tenant = process.env.CHROMA_TENANT?.trim() || "default_tenant";
  const database = process.env.CHROMA_DATABASE?.trim() || "default_database";

  chromaClient = new ChromaClient({
    host: parsedUrl.hostname,
    port: Number(parsedUrl.port || (parsedUrl.protocol === "https:" ? 443 : 80)),
    ssl: parsedUrl.protocol === "https:",
    tenant,
    database,
    headers,
  });

  return chromaClient;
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

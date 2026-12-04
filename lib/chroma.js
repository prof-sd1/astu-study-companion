import { ChromaClient } from "chromadb";

const chromaUrl = new URL(
  process.env.CHROMA_URL || "http://localhost:8000"
);

const chroma = new ChromaClient({
  host: chromaUrl.hostname,
  port: Number(
    chromaUrl.port ||
    (chromaUrl.protocol === "https:" ? 443 : 80)
  ),
  ssl: chromaUrl.protocol === "https:",

  // Explicitly use the existing ChromaDB tenant and database
  tenant: "default_tenant",
  database: "default_database",
});

export default chroma;
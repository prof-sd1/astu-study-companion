import { getGeminiClient } from "@/lib/serverConfig";

export const EMBEDDING_MODEL = "gemini-embedding-001";
export const EMBEDDING_DIMENSIONS = 768;

export async function embedQuery(query) {
  if (typeof query !== "string" || !query.trim()) {
    throw new Error("A valid search query is required.");
  }

  if (query.trim().length > 2000) {
    throw new Error("Search query is too long.");
  }

  const gemini = getGeminiClient();

  const response = await gemini.models.embedContent({
    model: EMBEDDING_MODEL,
    contents: query.trim(),
    config: {
      taskType: "RETRIEVAL_QUERY",
      outputDimensionality: EMBEDDING_DIMENSIONS,
    },
  });

  const embedding = response.embeddings?.[0]?.values;

  if (
    !Array.isArray(embedding) ||
    embedding.length !== EMBEDDING_DIMENSIONS ||
    !embedding.every(Number.isFinite)
  ) {
    throw new Error("Invalid embedding response.");
  }

  return embedding;
}

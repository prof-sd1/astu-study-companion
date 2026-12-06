import { getDatabaseClient } from "@/lib/serverConfig";

const EMBEDDING_DIMENSIONS = 768;

function vectorLiteral(values) {
  if (!Array.isArray(values) || values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Embedding must contain exactly ${EMBEDDING_DIMENSIONS} values.`);
  }
  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error("Embedding contains a non-finite value.");
  }
  return `[${values.join(",")}]`;
}

export function getDatabase() {
  return getDatabaseClient();
}

export async function checkDatabaseConnection() {
  const rows = await getDatabase() `SELECT NOW() AS connected_at`;
  return rows[0];
}

export async function insertLectureChunks(chunks) {
  if (!Array.isArray(chunks) || chunks.length === 0) return;

  const queries = chunks.map((chunk) => {
    const embedding = vectorLiteral(chunk.embedding);
    return getDatabase()`
      INSERT INTO lecture_chunks (
        id,
        document_id,
        file_name,
        chunk_index,
        total_chunks,
        pages,
        content,
        embedding
      ) VALUES (
        ${chunk.id},
        ${chunk.documentId},
        ${chunk.fileName},
        ${chunk.chunkIndex},
        ${chunk.totalChunks},
        ${chunk.pages ?? null},
        ${chunk.content},
        ${embedding}::vector
      )
      ON CONFLICT (id) DO UPDATE SET
        document_id = EXCLUDED.document_id,
        file_name = EXCLUDED.file_name,
        chunk_index = EXCLUDED.chunk_index,
        total_chunks = EXCLUDED.total_chunks,
        pages = EXCLUDED.pages,
        content = EXCLUDED.content,
        embedding = EXCLUDED.embedding
    `;
  });

  await getDatabase().transaction(queries);
}

export async function searchLectureChunks({ embedding, limit = 5, documentId }) {
  const vector = vectorLiteral(embedding);
  const boundedLimit = Math.min(Math.max(Number(limit) || 5, 1), 20);

  if (documentId) {
    return getDatabase()`
      SELECT
        id,
        document_id,
        file_name,
        chunk_index,
        total_chunks,
        pages,
        content,
        embedding <=> ${vector}::vector AS distance
      FROM lecture_chunks
      WHERE document_id = ${documentId}
      ORDER BY embedding <=> ${vector}::vector
      LIMIT ${boundedLimit}
    `;
  }

  return getDatabase()`
    SELECT
      id,
      document_id,
      file_name,
      chunk_index,
      total_chunks,
      pages,
      content,
      embedding <=> ${vector}::vector AS distance
    FROM lecture_chunks
    ORDER BY embedding <=> ${vector}::vector
    LIMIT ${boundedLimit}
  `;
}

export async function countLectureChunks() {
  const rows = await getDatabase()`
    SELECT COUNT(*)::integer AS count
    FROM lecture_chunks
  `;
  return rows[0]?.count || 0;
}

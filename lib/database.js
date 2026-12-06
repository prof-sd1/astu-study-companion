import { getDatabaseClient } from "@/lib/serverConfig";
import { executeDocumentReplacement, vectorLiteral } from "@/lib/databasePlan";

export function getDatabase() {
  return getDatabaseClient();
}

export async function checkDatabaseConnection() {
  const rows = await getDatabase() `SELECT NOW() AS connected_at`;
  return rows[0];
}

export async function replaceLectureChunks(documentId, chunks) {
  if (!Array.isArray(chunks) || chunks.length === 0) return;

  await executeDocumentReplacement(getDatabase(), documentId, chunks);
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

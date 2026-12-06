import { randomUUID } from "node:crypto";
import { getDatabaseClient } from "@/lib/serverConfig";
import { executeDocumentReplacement, vectorLiteral } from "@/lib/databasePlan";

export function getDatabase() {
  return getDatabaseClient();
}

export async function checkDatabaseConnection() {
  const rows = await getDatabase() `SELECT NOW() AS connected_at`;
  return rows[0];
}

export async function replaceLectureChunks(ownerId, documentId, chunks) {
  if (!ownerId) {
    throw new Error("Document owner is required.");
  }

  if (!Array.isArray(chunks) || chunks.length === 0) return;

  await executeDocumentReplacement(
    getDatabase(),
    ownerId,
    documentId,
    chunks
  );
}

export async function searchLectureChunks({
  embedding,
  limit = 5,
  documentId,
  ownerId,
  isAdmin = false,
}) {
  if (!isAdmin && !ownerId) {
    throw new Error("Document owner is required for student searches.");
  }

  const vector = vectorLiteral(embedding);
  const boundedLimit = Math.min(Math.max(Number(limit) || 5, 1), 20);

  if (isAdmin && documentId) {
    return getDatabase()`
      SELECT id, document_id, file_name, chunk_index,
        total_chunks, pages, content,
        embedding <=> ${vector}::vector AS distance
      FROM lecture_chunks
      WHERE document_id = ${documentId}
      ORDER BY embedding <=> ${vector}::vector
      LIMIT ${boundedLimit}
    `;
  }

  if (isAdmin) {
    return getDatabase()`
      SELECT id, document_id, file_name, chunk_index,
        total_chunks, pages, content,
        embedding <=> ${vector}::vector AS distance
      FROM lecture_chunks
      ORDER BY embedding <=> ${vector}::vector
      LIMIT ${boundedLimit}
    `;
  }

  if (documentId) {
    return getDatabase()`
      SELECT id, document_id, file_name, chunk_index,
        total_chunks, pages, content,
        embedding <=> ${vector}::vector AS distance
      FROM lecture_chunks
      WHERE owner_id = ${ownerId}
        AND document_id = ${documentId}
      ORDER BY embedding <=> ${vector}::vector
      LIMIT ${boundedLimit}
    `;
  }

  return getDatabase()`
    SELECT id, document_id, file_name, chunk_index,
      total_chunks, pages, content,
      embedding <=> ${vector}::vector AS distance
    FROM lecture_chunks
    WHERE owner_id = ${ownerId}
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

export async function listLectureDocuments({ ownerId, isAdmin = false }) {
  if (!isAdmin && !ownerId) {
    throw new Error("Document owner is required.");
  }

  if (isAdmin) {
    return getDatabase()`
      SELECT
        lc.document_id AS "documentId",
        lc.file_name AS "fileName",
        MAX(lc.pages)::integer AS pages,
        MAX(lc.total_chunks)::integer AS chunks,
        COUNT(*)::integer AS "storedChunks",
        MIN(lc.created_at) AS "uploadedAt",
        lc.owner_id AS "ownerId",
        u.name AS "ownerName",
        u.email AS "ownerEmail"
      FROM lecture_chunks lc
      JOIN "user" u ON u.id = lc.owner_id
      GROUP BY lc.owner_id, lc.document_id, lc.file_name, u.name, u.email
      ORDER BY MIN(lc.created_at) DESC
    `;
  }

  return getDatabase()`
    SELECT
      document_id AS "documentId",
      file_name AS "fileName",
      MAX(pages)::integer AS pages,
      MAX(total_chunks)::integer AS chunks,
      COUNT(*)::integer AS "storedChunks",
      MIN(created_at) AS "uploadedAt"
    FROM lecture_chunks
    WHERE owner_id = ${ownerId}
    GROUP BY owner_id, document_id, file_name
    ORDER BY MIN(created_at) DESC
  `;
}

export async function saveStudyHistory(userId, { question, answer, sources }) {
  const id = randomUUID();

  const rows = await getDatabase()`
    INSERT INTO study_history (
      id,
      user_id,
      question,
      answer,
      sources
    )
    VALUES (
      ${id},
      ${userId},
      ${question},
      ${answer},
      ${JSON.stringify(sources)}::jsonb
    )
    RETURNING
      id,
      question,
      answer,
      sources,
      created_at AS "createdAt"
  `;

  return rows[0];
}

export async function getStudentStudyHistory(userId, limit = 100) {
  const boundedLimit = Math.min(Math.max(Number(limit) || 100, 1), 100);

  return getDatabase()`
    SELECT
      id,
      question,
      answer,
      sources,
      created_at AS "createdAt"
    FROM study_history
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT ${boundedLimit}
  `;
}

export async function getStudentHistoryById(userId, historyId) {
  const rows = await getDatabase()`
    SELECT
      id,
      question,
      answer,
      sources,
      created_at AS "createdAt"
    FROM study_history
    WHERE user_id = ${userId}
      AND id = ${historyId}
    LIMIT 1
  `;

  return rows[0] || null;
}

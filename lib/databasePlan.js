const EMBEDDING_DIMENSIONS = 768;

export function vectorLiteral(values) {
  if (!Array.isArray(values) || values.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Embedding must contain exactly ${EMBEDDING_DIMENSIONS} values.`);
  }
  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error("Embedding contains a non-finite value.");
  }
  return `[${values.join(",")}]`;
}

export function buildDocumentReplacementStatements(ownerId, documentId, chunks) {
  if (!ownerId || !documentId || !Array.isArray(chunks) || chunks.length === 0) {
    throw new Error("A document ID and at least one chunk are required.");
  }

  return [
    {
      text: "DELETE FROM lecture_chunks WHERE owner_id = $1 AND document_id = $2",
      params: [ownerId, documentId],
    },
    ...chunks.map((chunk) => ({
      text: `INSERT INTO lecture_chunks (
        id,
        owner_id,
        document_id,
        file_name,
        chunk_index,
        total_chunks,
        pages,
        content,
        embedding
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::vector)`,
      params: [
        chunk.id,
        ownerId,
        chunk.documentId,
        chunk.fileName,
        chunk.chunkIndex,
        chunk.totalChunks,
        chunk.pages ?? null,
        chunk.content,
        vectorLiteral(chunk.embedding),
      ],
    })),
  ];
}

export async function executeDocumentReplacement(sql, ownerId, documentId, chunks) {
  const statements = buildDocumentReplacementStatements(ownerId, documentId, chunks);
  await sql.transaction((transactionSql) =>
    statements.map(({ text, params }) => transactionSql.query(text, params))
  );
}

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS lecture_chunks (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  chunk_index INTEGER NOT NULL CHECK (chunk_index > 0),
  total_chunks INTEGER NOT NULL CHECK (total_chunks > 0),
  pages INTEGER,
  content TEXT NOT NULL,
  embedding VECTOR(768) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS lecture_chunks_document_id_idx
  ON lecture_chunks (document_id);

CREATE INDEX IF NOT EXISTS lecture_chunks_embedding_hnsw_idx
  ON lecture_chunks USING hnsw (embedding vector_cosine_ops);

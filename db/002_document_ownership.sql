-- Add document ownership.
ALTER TABLE lecture_chunks
ADD COLUMN IF NOT EXISTS owner_id TEXT;

-- Preserve existing documents by assigning them to the administrator.
UPDATE lecture_chunks
SET owner_id = (
  SELECT id
  FROM "user"
  WHERE email = 'samueldagne26@gmail.com'
)
WHERE owner_id IS NULL;

-- Every document chunk must have an owner.
ALTER TABLE lecture_chunks
ALTER COLUMN owner_id SET NOT NULL;

-- Allow different users to upload identical PDF files independently.
ALTER TABLE lecture_chunks
DROP CONSTRAINT IF EXISTS lecture_chunks_document_id_chunk_index_key;

ALTER TABLE lecture_chunks
ADD CONSTRAINT lecture_chunks_owner_document_chunk_unique
UNIQUE (owner_id, document_id, chunk_index);

-- Connect document ownership to Better Auth users.
ALTER TABLE lecture_chunks
ADD CONSTRAINT lecture_chunks_owner_id_user_id_fk
FOREIGN KEY (owner_id)
REFERENCES "user"(id)
ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS lecture_chunks_owner_id_idx
ON lecture_chunks (owner_id);

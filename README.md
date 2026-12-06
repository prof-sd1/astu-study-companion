# ASTU Study Companion

ASTU Study Companion is a Next.js App Router application that lets students upload lecture PDFs, extract and chunk their text, generate Gemini embeddings, search lecture content with PostgreSQL/pgvector, and ask Gemini questions grounded in the retrieved materials.

## Production architecture

- **Vercel:** hosts the Next.js UI and Node.js Route Handlers.
- **Neon PostgreSQL:** stores lecture chunks, metadata, and 768-dimensional pgvector embeddings.
- **Google Gemini:** generates `gemini-embedding-001` embeddings and RAG answers.
- **Original PDFs:** are parsed in the upload request and are not persisted by this application. If original-file retention is required, add separate object storage such as an S3-compatible free-tier provider; do not treat Neon as a file store.

All database access is server-side through `@neondatabase/serverless`. The application uses parameterized SQL and cosine distance (`embedding <=> query_embedding`) to match the previous Chroma cosine-search behavior.

## Requirements

- Node.js 22 or later
- npm
- A Google Gemini API key
- A Neon PostgreSQL database with the `vector` extension available
- A Vercel project connected to this repository

## Local development

```bash
npm ci
cp .env.example .env.local
npm run db:migrate
npm run dev
```

`DATABASE_URL` must be a PostgreSQL connection string. Neon connection strings normally include `sslmode=require`. Do not commit `.env.local`.

## Environment variables

Configure these server-side in `.env.local` and in Vercel Preview/Production settings:

```env
GEMINI_API_KEY=...
DATABASE_URL=postgresql://user:password@your-neon-host.neon.tech/neondb?sslmode=require
MAX_PDF_SIZE_BYTES=4194304
MAX_EXTRACTED_TEXT_CHARS=5000000
```

No variable uses the `NEXT_PUBLIC_` prefix. The Gemini key and database connection string are never sent to the browser. Chroma variables are obsolete and must not be configured for this branch.

## Database schema and migration

The schema is version-controlled at [`db/001_lecture_chunks.sql`](db/001_lecture_chunks.sql). It creates:

- the `vector` extension;
- `lecture_chunks` with stable chunk IDs, document IDs, filenames, chunk indexes, total chunk counts, page counts, original extracted text, and `VECTOR(768)` embeddings;
- a document ID index; and
- an HNSW index using `vector_cosine_ops` for cosine similarity search.

Initialize a Neon database with:

```bash
npm run db:migrate
```

The migration uses `CREATE ... IF NOT EXISTS` and does not delete or reset existing records. The `/api/database/test` endpoint checks the connection and reports the number of indexed chunks without exposing credentials.

## Data preservation and Chroma migration

This branch does not connect to, modify, or delete the existing local Chroma collection `astu_lecture_chunks`. The local Chroma data is not assumed to be available in this environment.

The safest migration path is:

1. Keep a backup of the local Chroma data and leave the local collection untouched.
2. Export each existing Chroma record with its `id`, `embedding`, `document`, and metadata fields (`documentId`, `fileName`, `chunkIndex`, `totalChunks`, and `pages`).
3. Import those records into `lecture_chunks` using the same chunk IDs and document IDs. The database upsert uses the chunk ID as the primary key, so rerunning an import updates records rather than creating duplicates.
4. Validate row counts and run representative similarity searches before switching users to Neon.
5. If the original PDFs are available, re-upload them through the application and pass the original document ID as the optional `documentId` form field. This regenerates the same 768-dimensional Gemini embeddings while preserving document identity.

If only the original PDFs are available, re-indexing those PDFs is preferable to manually transforming embeddings. Do not delete the Chroma collection until the Neon row count, metadata, and retrieval results have been checked.

## Vercel deployment

1. Create or select a Neon database and copy its pooled or serverless-compatible connection string.
2. Run `npm run db:migrate` locally or from a controlled migration environment against that Neon database.
3. Connect the repository and the `feat/neon-pgvector-deployment` branch to a Vercel Preview project.
4. Add `GEMINI_API_KEY`, `DATABASE_URL`, `MAX_PDF_SIZE_BYTES`, and `MAX_EXTRACTED_TEXT_CHARS` to Vercel. Use separate values for Preview and Production where appropriate.
5. Deploy Preview and call `GET /api/database/test`.
6. Run `POST /api/embeddings/test` with a configured Gemini key.
7. Upload a small text-based PDF, run a semantic search, and ask a RAG question. Confirm that source filenames, document IDs, and chunk indexes are correct.
8. Promote only after the complete external workflow succeeds.

The upload route uses the Node.js runtime and a 300-second maximum duration. The safe default PDF limit is 4 MiB because Vercel's default Function request-body limit is 4.5 MB and multipart encoding adds overhead. Larger files require an applicable Vercel request-body configuration or, preferably, direct object-storage upload followed by asynchronous indexing.

## Security and operational notes

- PDF MIME type and `%PDF-` signature are validated.
- Upload size and extracted text size are bounded.
- Filenames are sanitized before database insertion.
- Database writes use a transaction and parameterized SQL.
- Duplicate chunk IDs are updated rather than inserted again.
- Retrieved lecture text is treated as reference data, not instructions.
- The application has no user authentication or distributed rate limiter. Add access control and rate limiting before broad public exposure.
- Database migrations are intentionally separate from request handling and are not run automatically by Vercel builds.

## Verification

Run the local checks:

```bash
npm ci
npm run lint
npm run build
```

External tests require configured services:

```bash
npm run db:migrate
curl https://YOUR_PREVIEW_DOMAIN/api/database/test
```

Gemini embedding, PDF indexing, vector insertion, semantic retrieval, and complete RAG chat cannot be considered passed until valid `GEMINI_API_KEY` and `DATABASE_URL` values are configured and the checks are run against a real Neon database.

## Project structure

```text
app/
  api/chat/route.js
  api/database/test/route.js
  api/documents/search/route.js
  api/documents/upload/route.js
  api/embeddings/test/route.js
  page.js
 db/
  001_lecture_chunks.sql
 lib/
  chunkText.js
  database.js
  serverConfig.js
 scripts/
  migrate.mjs
```

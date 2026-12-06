# ASTU Study Companion

ASTU Study Companion is a Next.js App Router application that lets students upload lecture PDFs, index their text with Gemini embeddings, retrieve relevant chunks from ChromaDB, and ask Gemini questions grounded in those materials.

## Production architecture

The Vercel deployment runs the UI and Node.js Route Handlers. Gemini remains the embedding and generation provider. ChromaDB must run as a separately hosted, persistent service; Vercel's ephemeral filesystem is not used for vector storage or uploaded files.

The application supports a hosted Chroma endpoint through `CHROMA_URL` and sends `x-chroma-token` when `CHROMA_API_KEY` or `CHROMA_AUTH_TOKEN` is configured. The collection remains `astu_lecture_chunks` by default, uses cosine distance, and stores 768-dimensional Gemini embeddings. No database migration or destructive reset is performed by the application.

## Requirements

- Node.js 22 or later
- npm
- A Gemini API key
- A persistent hosted ChromaDB server or Chroma Cloud database
- A Vercel project connected to this repository

## Local development

```bash
npm ci
cp .env.example .env.local
npm run dev
```

For local Chroma development, run a persistent server such as:

```bash
mkdir -p ~/chroma-data
docker run -d --name astu-chromadb -p 127.0.0.1:8000:8000 \
  -v ~/chroma-data:/data \
  chromadb/chroma
```

Then set `CHROMA_URL=http://localhost:8000` in `.env.local`. Keep a backup of `~/chroma-data`; do not point production at localhost and do not delete the local data while configuring hosting.

## Environment variables

Copy `.env.example` to `.env.local` for development. In Vercel, add these as server-side environment variables for Preview and Production. Never use `NEXT_PUBLIC_` for any of them.

```env
GEMINI_API_KEY=...
CHROMA_URL=https://your-hosted-chroma.example.com
CHROMA_API_KEY=...
CHROMA_AUTH_TOKEN=
CHROMA_TENANT=...
CHROMA_DATABASE=...
CHROMA_COLLECTION=astu_lecture_chunks
MAX_PDF_SIZE_BYTES=4194304
MAX_EXTRACTED_TEXT_CHARS=5000000
```

Use `CHROMA_API_KEY` for Chroma Cloud. For a self-hosted Chroma server, use the authentication token in `CHROMA_AUTH_TOKEN` if that server is configured for token authentication. Leave the unused credential variable empty. The application gives `CHROMA_API_KEY` precedence when both are present.

`MAX_PDF_SIZE_BYTES` defaults to 4 MiB. Vercel's default Function request-body limit is 4.5 MB, so the smaller default leaves room for multipart encoding overhead. Vercel documents a 20 MiB Node.js option that requires enabling Fluid Compute, using Performance memory on Pro or Enterprise, setting `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`, and redeploying. If that option is enabled, raise `MAX_PDF_SIZE_BYTES` deliberately in Vercel as well. Larger files should eventually move to direct object-storage uploads and asynchronous indexing rather than making the request handler longer.

## Chroma hosting and existing data

Create a persistent Chroma Cloud database or deploy a secured Chroma server with durable storage. Obtain its URL, API key/token, tenant, and database name from the provider. Chroma Cloud's dashboard Connect panel provides the region-specific host and environment block.

The repository does not provision Chroma, migrate local records, or reset collections. To preserve local data, export or copy it using a documented Chroma-supported migration/backup procedure, validate the destination collection and 768-dimensional records, and only then switch `CHROMA_URL` in Vercel. Existing local data remains untouched until you explicitly migrate or retire it.

## Deploy to Vercel

1. Push or connect the `main` branch to a Vercel project.
2. In Vercel Project Settings, add the server-side variables listed above. Set `CHROMA_URL` to the hosted HTTPS endpoint, not `localhost`.
3. Deploy a Preview first.
4. Check `GET /api/chroma/test` and `POST /api/embeddings/test` with an authorized client. These endpoints do not expose credentials.
5. Call `POST /api/chroma/collection` once if the destination collection does not already exist. It uses `getOrCreateCollection` and does not delete existing data.
6. Upload a small text-based PDF, then ask a question about it. Confirm that the response contains source references.
7. Promote the verified deployment to Production.

The PDF upload, embedding, retrieval, and chat routes explicitly use the Node.js runtime. Upload processing is synchronous and may take time for many chunks; `maxDuration` is set to 300 seconds for upload and 120 seconds for retrieval/chat. A production system with larger files or many users should move indexing to a queue/background worker and add durable document metadata.

## Security notes

- API keys are read only on the server and are not sent to the browser.
- Uploads require a PDF signature (`%PDF-`) and are size-limited before parsing.
- Filenames are sanitized before they are stored as Chroma metadata.
- Extracted text is bounded to reduce memory abuse from highly compressed or pathological PDFs.
- Chat input is bounded to 2,000 characters.
- Retrieved lecture text is explicitly treated as reference data, not instructions, to reduce prompt-injection impact.
- Provider error details are not returned to clients or logged with secrets.
- The app has no user authentication and no distributed rate limiter. Put it behind an appropriate access-control/rate-limiting layer before exposing it broadly; an in-memory limiter would not be reliable across serverless instances.

## Verification

Run:

```bash
npm ci
npm run lint
npm run build
```

The build and lint checks do not require external credentials. Gemini, Chroma connectivity, PDF indexing, retrieval, and RAG chat require valid environment variables and a reachable hosted/local Chroma service, so run those checks against Preview after configuring services. Do not treat a successful build as proof that the external RAG workflow is available.

## Project structure

```text
app/
  api/chat/route.js
  api/chroma/collection/route.js
  api/chroma/test/route.js
  api/documents/search/route.js
  api/documents/upload/route.js
  api/embeddings/test/route.js
  page.js
lib/
  chunkText.js
  chroma.js
  serverConfig.js
```

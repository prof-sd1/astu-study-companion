# ASTU Study Companion

**Turn lecture PDFs into a study workspace you can ask questions.**

Built for students at Adama Science and Technology University (ASTU). Upload your course notes, ask for an explanation in plain language, and follow the source references back to the lecture material.

[Existing production app](https://astu.samueldagne.me) · [Run it locally](#run-locally) · [How it works](#how-it-works)

## From lecture notes to answers

1. **Sign in and upload a lecture PDF** in **My Documents**.
2. **Ask a question** in **AI Study Chat**, such as “How does the Data Link Layer detect transmission errors?”
3. **Check the sources.** References identify the lecture file and text chunk used for the answer.
4. **Pick up where you left off.** **Study History** keeps your questions, answers, and sources across sessions.

General-purpose chatbots don’t know what your lecturer covered. ASTU Study Companion retrieves relevant passages from the material you upload and uses them as context for the answer. Use the citations to check important details against your notes.

## Student and admin access

| Student | Administrator |
| --- | --- |
| Upload lecture PDFs and search or chat over your own materials. | Upload PDFs and browse or search materials across accounts. |
| Review your own saved study history. | Manage user roles and deactivate or reactivate accounts. |

New accounts start with the student role. Study history is scoped to the signed-in account.

## How it works

```text
Index:  PDF → extract text → split into chunks → Gemini embeddings → Neon + pgvector
Answer: Question → Gemini embedding → retrieve up to 5 chunks → Gemini answer + sources
```

The app stores extracted text, file metadata, and 768-dimensional vectors in Neon PostgreSQL. It doesn’t retain the original PDFs. For a study question, the server applies the signed-in user’s access rules before retrieving context. Gemini receives the question and retrieved passages, and the resulting answer and references are saved to that user’s history.

**Stack:** Next.js App Router, React, JavaScript, and Tailwind CSS for the app; Better Auth and Drizzle for authentication; `pdf-parse` for text extraction; Gemini for embeddings and answers; Neon PostgreSQL with pgvector for retrieval; Vercel for hosting.

## AI Agent Mode

AI Agent Mode extends the original RAG assistant into a tool-enabled academic agent capable of multi-step tasks, contextual conversations, and knowledge retrieval.

### AI frameworks and technologies

| Technology | Responsibility |
| --- | --- |
| LangChain | Gemini integration and academic tools |
| LangGraph | Decisions and workflow orchestration |
| LlamaIndex | Document-processing utilities and agent retrieval |
| Google Gemini | Text generation and embeddings |
| Neon pgvector | Vector search and persistent storage |

### Agent architecture

```mermaid
flowchart TD
    A[Student Dashboard] --> B[Next.js API]
    B --> C[Better Auth]
    C --> D[Conversation Memory]
    D --> E[LangGraph]
    E --> F[Gemini via LangChain]
    F --> G{Tool required?}
    G -->|Yes| H[Academic Tools]
    H --> S[Search Lectures]
    S --> I[LlamaIndex]
    I --> J[Neon pgvector]
    H --> Q[Document Listing and Study History]
    Q --> J
    H --> P[Study Plan Calculator]
    H --> E
    G -->|No| K[Final Response]
    K --> L[Conversation Storage]
    L --> M[Answer and Sources]
```

### Academic tools

| Tool | Purpose |
| --- | --- |
| `list_documents` | Discover lecture materials |
| `search_lectures` | Retrieve relevant academic content |
| `get_study_history` | Review previous study activity |
| `create_study_plan` | Allocate study time among topics |

### Agent capabilities

- Multi-step academic tasks
- Automatic tool selection
- Lecture-grounded explanations
- Practice questions and quizzes
- Personalized study plans
- Persistent conversation memory
- Mathematical notation rendering
- Source references and tool activity
- Bounded execution and cancellation
- Role-based conversation access
- Concurrent conversation write protection

### Example requests

- Explain the Data Link Layer using my lecture notes.
- Generate five practice questions about computer arithmetic.
- Create a 120-minute networking study plan.
- Make the previous questions more difficult.

### Database migrations

| Migration | Purpose |
| --- | --- |
| 001 | Lecture chunks and pgvector |
| 002 | Document ownership |
| 003 | User management |
| 004 | Agent conversations and messages |
| 005 | Conversation revision control |
| 006 | Conversation access scopes |

Existing legacy conversations are preserved but restricted until their access scope can be safely established.

### Validation

```bash
npm run lint
npm test
npm run build
```

Database integration tests must use a separately verified test database, never production.

## Academic Evaluation

The AI Agent implementation completed isolated academic
and security evaluation on December 16, 2026, using eight
synthetic lecture documents and a dedicated evaluation database.

| Evaluation | Result |
|---|---|
| Automated tests | 123/123 PASS |
| RAG retrieval | 10/10 PASS |
| Study Chat | 6/6 PASS |
| AI Agent | 5/5 PASS |
| Conversation memory | 2/2 PASS |
| Security checks | 17/17 PASS |
| Final academic regression | 23/23 PASS |
| Preview acceptance milestones | 16/16 PASS |
| ESLint | PASS |
| Production build | PASS |

| Metric | Result |
|---|---:|
| Recall@5 | 100% |
| MRR@5 | 1.00 |
| Precision@5 | 24% |
| Agent tool recall | 100% |
| Agent tool precision | 80% |
| Conversation continuity | 100% |

These results apply to the defined benchmark.
Production release verification remains pending.

### Evaluation documentation

- [Academic Evaluation Report](docs/ACADEMIC_EVALUATION_REPORT.md)
- [Release Checklist](docs/RELEASE_CHECKLIST.md)
- [Isolated Evaluation Report](docs/ISOLATED_EVALUATION_REPORT.md)
- [Preview Acceptance Report](docs/PREVIEW_ACCEPTANCE_REPORT.md)
- [Project Completion Summary](docs/PROJECT_COMPLETION.md)

The academic report includes evaluation methodology,
performance results, reproducibility instructions,
security limitations and future improvements.

Never execute live evaluations against production.
Security tests require sanitized test data.

## Run locally

**You’ll need:** Node.js 22+, npm, a Gemini API key, and a fresh Neon database or development branch that supports pgvector.

```bash
git clone https://github.com/prof-sd1/astu-study-companion.git
cd astu-study-companion
npm ci
cp .env.example .env.local
```

Use [`.env.example`](.env.example) as a template and set these values in `.env.local`. Keep `.env.local` out of Git.

| Variable | Value |
| --- | --- |
| `GEMINI_API_KEY` | Your Gemini API key |
| `DATABASE_URL` | Your Neon PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | A randomly generated secret, for example from `openssl rand -hex 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` for local development |

The database must be initialized before starting the application. Authentication tables must precede the lecture ownership migration. The current migration runners are restricted to the approved isolated evaluation database. Generic fresh-database setup requires a separately reviewed migration procedure.

```bash
# Historical migration commands.
# Do not execute against production before release approval.
# npm run db:auth:migrate
# npm run db:migrate
npm run dev
```

Open [localhost:3000](http://localhost:3000) and register a student account. These startup instructions assume the required schema has already been initialized. If you’re upgrading an older database with existing lecture chunks, review [the ownership migration](db/002_document_ownership.sql) and plan how to assign owners before applying it.

## Checks and deployment

```bash
npm run lint
npm test
npm run build
```

For Vercel, configure the server-side environment variables and set `BETTER_AUTH_URL` to the public HTTPS origin. Do not apply production migrations until the release gates in the release checklist have been approved. For an end-to-end check, sign in as a test student, upload a small sample PDF, ask a question the PDF answers, and confirm the source references and saved history. Use a sample you’re allowed to share: Gemini processes the uploaded text during indexing and receives relevant excerpts when answering a question.

**Upload limits:** Use PDFs with selectable text. The app does not perform OCR on scanned pages. By default, each PDF is limited to 4 MiB and 200 chunks; split larger documents before uploading.


## Isolated Evaluation Environment

Academic and security evaluations must use a dedicated
synthetic-only database, not a clone containing production
student records.

The isolated configuration is stored locally in
`.env.evaluation.local` using `TEST_DATABASE_URL`.
Never commit this file or its credentials.

Start the evaluation server:

```bash
CONFIRM_TEST_BRANCH=isolated-evaluation NODE_OPTIONS="--dns-result-order=ipv4first" npm run eval:server
```

Available evaluation commands:

- `npm run eval:fixtures`
- `npm run eval:seed`
- `npm run eval:rag`
- `npm run eval:chat`
- `npm run eval:agent`
- `npm run eval:memory`
- `npm run eval:security`
- `npm run eval:regression`

Database-backed evaluation commands require explicit
isolated-environment confirmation.

The security suite requires an empty synthetic database
before setup. Run it before academic seeding.

Do not reseed an existing benchmark environment.

The `eval:db:init` command is restricted to an empty,
approved evaluation database.

Production migration and deployment authorization
remain pending. See `docs/RELEASE_CHECKLIST.md`.


## Project Completion Status

The AI Agent release candidate has completed functional,
academic, isolated security and preview acceptance testing.

It is suitable for a controlled academic demonstration
using synthetic lecture materials.

The existing production application does not yet include
this release candidate. Production migration and deployment
remain subject to the release checklist.

See [Project Completion Summary](docs/PROJECT_COMPLETION.md)
for verified results and outstanding limitations.

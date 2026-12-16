# ASTU Study Companion

## Project Status

Version: 0.1.0
Verified application baseline: 0277291
Functional acceptance: PASS
Production authorization: PENDING

## Project Overview

ASTU Study Companion is an AI-powered academic
study platform designed for university students.

Students can upload lecture PDFs, retrieve relevant
academic information, ask questions, generate
summaries and quizzes, create study plans, and
continue contextual AI conversations.

## Technology Stack

- Next.js 16.5.0
- React 19
- JavaScript
- Tailwind CSS
- PostgreSQL and pgvector
- Neon Database
- Google Gemini
- Better Auth
- Drizzle ORM
- LangChain
- LangGraph
- LlamaIndex
- Vercel

## AI Framework Integration

### LangChain

Provides model integration, structured academic
tools and tool-enabled AI communication.

### LangGraph

Orchestrates agent execution, model calls, tool
execution, conversation flow and execution budgets.

### LlamaIndex

Provides lecture retrieval abstractions, document
nodes and integration with vector similarity search.

## Implemented Features

- User registration and authentication
- Student and administrator roles
- PDF document upload
- Text extraction and chunking
- Vector embeddings and similarity search
- Retrieval-augmented academic chat
- AI Agent Mode
- Persistent conversation memory
- Academic source references
- Study history
- Document management
- Administrator user management
- Responsive study workspace
- Mathematical Markdown rendering

## Verification Results

- Automated application tests: 123/123
- Academic benchmark: 23/23
- Isolated security evaluation: 17/17
- Preview acceptance milestones: 16/16
- ESLint: PASS
- Production build: PASS
- GitHub deployment checks: 2/2 PASS

Academic and security results apply to the
evaluated scenarios and environments.

## Deployment

The application has a protected Vercel preview
deployment backed by a separate Neon database.

Production has not been modified by this release.

## Known Limitations and Release Gates

- Four related moderate dependency audit findings (GHSA-67mh-4wv8-2f99).
- A targeted esbuild override was attempted but did not resolve the installed dependency tree. The verified dependency baseline was restored.
- Historical evaluation privacy review remains open.
- Exact historical Gemini payload exposure is unverified.
- Evaluation credentials require further isolation.
- In-flight session revocation requires further review.
- Independent human academic review remains pending.
- Production backup and migration approval are required.

These limitations do not invalidate the completed
functional tests, but prevent unrestricted
production release approval.

## Supporting Documentation

- ACADEMIC_EVALUATION_REPORT.md
- ISOLATED_EVALUATION_REPORT.md
- PREVIEW_ACCEPTANCE_REPORT.md
- RELEASE_CHECKLIST.md

## Conclusion

The project implements the intended academic
assistant and AI Agent functionality using
LangChain, LangGraph and LlamaIndex.

The current version is a tested functional release
candidate suitable for a controlled demonstration
using synthetic academic materials.

Production release requires separate authorization.


## Academic Demonstration

Use the protected preview environment and synthetic
lecture materials.

Recommended demonstration sequence:

1. Register or sign in as a student.
2. Upload a synthetic lecture PDF.
3. Ask a question using AI Study Chat.
4. Inspect the retrieved lecture references.
5. Open AI Agent Mode.
6. Request a lecture-grounded explanation.
7. Generate practice questions.
8. Create a study plan.
9. Ask a contextual follow-up question.
10. Review saved conversations and study history.

## Final Submission Status

Implementation: COMPLETE
Functional verification: PASS
Academic demonstration: READY
Production release: NOT AUTHORIZED

Historical privacy findings and other outstanding
production release gates remain open.

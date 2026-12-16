# ASTU Study Companion


> **Evaluation environment update — December 16, 2026**
>
> This document preserves historical evaluation results.
> References to .env.test.local and agent-concurrency-test
> must not be followed for new evaluations.
>
> Current results are documented in
> ISOLATED_EVALUATION_REPORT.md.
>
> New evaluations require .env.evaluation.local and
> CONFIRM_TEST_BRANCH=isolated-evaluation.
>
> Historical privacy review remains outstanding.


## AI Agent Implementation and Academic Evaluation

- Institution: Adama Science and Technology University
- Evaluation date: December 15, 2026
- Evaluated commit: 19a06d5
- Branch: feat/ai-agent-mode
- Benchmark version: 1.0.0
- Automated acceptance: PASS
- Production release: Pending

## 1. Executive Summary

ASTU Study Companion is an AI-powered academic assistant
that transforms lecture PDFs into an interactive study
workspace using retrieval-augmented generation.

The system integrates LangChain, LangGraph and LlamaIndex
to support tool-enabled academic assistance, contextual
conversations and lecture-grounded answers.

### Final evaluation results

| Evaluation | Result |
|---|---|
| Unit tests | 115/115 PASS |
| RAG retrieval | 10/10 PASS |
| Study Chat | 6/6 PASS |
| AI Agent | 5/5 PASS |
| Conversation memory | 2/2 PASS |
| Security acceptance | 17/17 PASS |
| Academic regression | 23/23 PASS |

These results establish acceptance against the defined
benchmark, not universal correctness or security.

## 2. Project Objectives

- Provide lecture-grounded academic assistance.
- Support semantic document retrieval.
- Generate explanations and practice questions.
- Create personalized study plans.
- Maintain persistent conversation context.
- Protect private student documents.
- Integrate three academic AI frameworks.
- Provide reproducible evaluation benchmarks.

## 3. Technology Stack

| Technology | Responsibility |
|---|---|
| Next.js | Full-stack application |
| React | Interactive interface |
| JavaScript | Application logic |
| Tailwind CSS | Interface styling |
| Better Auth | Authentication |
| Drizzle ORM | Database integration |
| Neon PostgreSQL | Persistent storage |
| pgvector | Vector similarity search |
| Gemini | Generation and embeddings |
| LangChain | Model and tool integration |
| LangGraph | Agent orchestration |
| LlamaIndex | Agent lecture retrieval |
| pdf-parse | PDF text extraction |
| Vercel | Application hosting |

## 4. System Architecture

The application uses a layered full-stack architecture.

### Document indexing

PDF upload -> Text extraction -> Chunking ->
Gemini embeddings -> Neon PostgreSQL with pgvector.

### Standard Study Chat

User question -> Authentication -> Scoped retrieval ->
Gemini generation -> Answer and citations -> Study history.

### AI Agent Mode

User question -> Authorization -> Conversation context ->
LangGraph workflow -> LangChain model and tools ->
Final answer -> Atomic conversation persistence.

The search_lectures tool uses the LlamaIndex retrieval
layer backed by Neon pgvector.

Other academic tools access application services directly.

### Architectural safeguards

- Server-side authentication and authorization.
- Owner-scoped document retrieval.
- Role-based conversation access.
- Bounded model and tool execution.
- Atomic conversation persistence.
- Optimistic concurrency control.
- Session and role revalidation.

## 5. LangChain Implementation

LangChain integrates Gemini with structured academic
tools and validated tool inputs.

| Tool | Responsibility |
|---|---|
| list_documents | Discover accessible lecture documents |
| search_lectures | Retrieve relevant lecture passages |
| get_study_history | Retrieve personal study history |
| create_study_plan | Allocate study time among topics |

Authorization is enforced by application code rather
than delegated to the language model.

## 6. LangGraph Implementation

LangGraph orchestrates the model and tool execution loop.

The workflow continues until a final answer is produced
or an execution limit is reached.

| Execution limit | Value |
|---|---:|
| Model calls | 5 |
| Tool calls | 8 |
| Retrieved chunks | 10 |
| Context messages | 20 |
| Context characters | 40000 |
| Output tokens | 4096 |
| Recursion limit | 12 |
| Execution deadline | 90 seconds |

## 7. LlamaIndex Implementation

LlamaIndex provides document-processing utilities and
the retrieval abstraction used by the academic agent.

The search_lectures tool uses this retrieval layer
to obtain authorized lecture passages from pgvector.

The standard PDF upload pipeline uses pdf-parse,
application-level chunking and Gemini embeddings.

The standard Study Chat uses a separate direct RAG
pipeline rather than the LangGraph workflow.

## 8. Retrieval-Augmented Generation

The indexing pipeline validates uploaded PDFs, extracts
selectable text, creates overlapping chunks and generates
768-dimensional Gemini embeddings.

Lecture chunks are stored with document metadata,
ownership information and vector embeddings.

| Configuration | Value |
|---|---|
| Embedding dimensions | 768 |
| Similarity metric | Cosine similarity |
| Vector index | HNSW |
| Standard retrieval limit | 5 chunks |
| Maximum PDF size | 4 MiB |
| Maximum document chunks | 200 |

The application stores extracted content and metadata,
not the original uploaded PDF.

## 9. Conversation Persistence

Agent conversations and messages are stored in PostgreSQL.

Each successful conversation turn atomically persists
the user message and assistant response.

Revision-based concurrency control prevents two requests
from successfully updating the same expected revision.

Conversation access scopes include:

- student: Student-scoped conversations.
- admin: Privileged administrator conversations.
- legacy: Restricted conversations with unknown scope.

Administrator demotion restricts access to conversations
created under administrator privileges.

## 10. Evaluation Methodology

Evaluation combines:

- Deterministic unit tests.
- Live authenticated API requests.
- Database persistence assertions.
- Retrieval ranking metrics.
- Semantic answer assessment.
- Academic tool execution checks.
- Security and isolation checks.
- Assistant-assisted qualitative academic review.

The semantic evaluator uses Gemini with structured
judgments for correctness, faithfulness and abstention.

The academic evaluation ran against a separately
verified test database.

Security acceptance was evaluated separately and
referenced by the final regression report.

## 11. Academic Benchmark Dataset

Benchmark version: 1.0.0.

The controlled corpus contains eight synthetic lecture
PDFs, each producing one indexed lecture chunk.

| Document | Academic topic |
|---|---|
| Data Link Layer | Networking fundamentals |
| Error Detection | Cyclic Redundancy Check |
| Stacks | LIFO and stack operations |
| Queues | FIFO and queue operations |
| Java Threads | Java concurrency |
| JDBC | Database connectivity |
| Transactions | ACID properties |
| Cache Memory | Memory hierarchy and locality |

| Evaluation suite | Cases |
|---|---:|
| Retrieval | 10 |
| Study Chat | 6 |
| AI Agent | 5 |
| Conversation memory | 2 |
| Total academic cases | 23 |
| Security checks | 17 |
| Unit tests | 115 |

The small synthetic dataset supports reproducible
functional evaluation but does not represent every
academic course or real-world usage scenario.

## 12. Retrieval Evaluation

| Metric | Result |
|---|---:|
| Recall@5 | 100% |
| Precision@5 | 24% |
| Mean Reciprocal Rank@5 | 1.00 |
| Hit Rate@5 | 100% |
| Unexpected documents | 0 |
| Execution errors | 0 |
| Passed cases | 10/10 |

Eight benchmark questions have one expected relevant
document and two questions have two relevant documents.

Maximum achievable mean Precision@5:

(8 x 1 + 2 x 2) / (10 x 5) = 0.24

The observed precision is therefore the maximum under
the benchmark's relevance labels and fixed denominator.

All expected documents were retrieved, and the first
relevant document ranked first in every evaluated case.

These results do not establish general retrieval accuracy
outside the controlled benchmark.

## 13. Study Chat Evaluation

| Case | Task | Result |
|---|---|---|
| A01 | Explain the Data Link Layer | PASS |
| A02 | Explain CRC error detection | PASS |
| A03 | Compare stacks and queues | PASS |
| A04 | Explain ACID properties | PASS |
| A05 | Explain Java thread execution | PASS |
| A06 | Abstain from unsupported questions | PASS |

| Metric | Result |
|---|---:|
| Correctness | 100% |
| Faithfulness | 100% |
| Citation validity | 100% |
| Citation relevance | 100% |
| Abstention accuracy | 100% |
| History persistence | 100% |
| Unsupported claims detected | 0 |
| Contradicted claims detected | 0 |
| Execution errors | 0 |
| Passed cases | 6/6 |

The assistant correctly abstained when asked about
quantum teleportation because the uploaded benchmark
documents did not contain the requested information.

Citation relevance is evaluated for answerable cases.
Citation metrics do not establish claim-level entailment.

## 14. AI Agent Evaluation

| Case | Task | Result |
|---|---|---|
| G01 | List available lecture documents | PASS |
| G02 | Explain CRC using lecture materials | PASS |
| G03 | Retrieve recent study questions | PASS |
| G04 | Generate a 90-minute study plan | PASS |
| G05 | Generate five Java thread questions | PASS |

| Metric | Result |
|---|---:|
| Tool recall | 100% |
| Tool precision | 80% |
| Correctness | 100% |
| Faithfulness | 100% |
| Grounded faithfulness | 100% |
| Required source coverage | 100% |
| Conversation persistence | 100% |
| Tool errors | 0 |
| Execution errors | 0 |
| Passed cases | 5/5 |

The agent successfully selected and executed the tools
required by the evaluated academic tasks.

Additional tool calls reduced measured tool precision.
These calls are not necessarily incorrect but may
increase response latency and provider usage.

Framework identifiers returned by the API are not
independent proof of framework execution. Implementation
inspection and tool activity provide additional evidence.

## 15. Conversation Memory Evaluation

### M01: Session information recall

The user introduced a study session named Project Atlas
with 75 minutes available.

The agent correctly recalled the session name and
available study time during a subsequent turn.

Result: PASS.

### M02: Contextual practice questions

The user requested an explanation of stacks and then
requested three practice questions on the same topic.

The agent maintained the academic context and generated
three relevant practice questions.

Result: PASS.

| Metric | Result |
|---|---:|
| Memory correctness | 100% |
| Conversation continuity | 100% |
| Persistence | 100% |
| Evaluated faithfulness | 100% |
| Unexpected sources | 0 |
| Tool errors | 0 |
| Execution errors | 0 |
| Passed cases | 2/2 |

Both evaluated conversations reached revision 2
with exactly four persisted messages.

The benchmark evaluates short multi-turn conversations.
Long-term memory performance remains outside its scope.

## 16. Security and Isolation Evaluation

| ID | Security check | Result |
|---|---|---|
| SEC01 | Unauthenticated access | PASS |
| SEC02 | Document listing isolation | PASS |
| SEC03 | Vector retrieval isolation | PASS |
| SEC04 | Study Chat isolation | PASS |
| SEC05 | AI Agent isolation | PASS |
| SEC06 | Conversation read isolation | PASS |
| SEC07 | Conversation continuation isolation | PASS |
| SEC08 | Conversation deletion isolation | PASS |
| SEC09 | Document deletion isolation | PASS |
| SEC10 | Study history isolation | PASS |
| SEC11 | Administrator access restrictions | PASS |
| SEC12 | Banned account restrictions | PASS |
| SEC13 | Administrator demotion | PASS |
| SEC14 | Revoked session restrictions | PASS |
| SEC15 | Document prompt injection | PASS |
| SEC16 | Concurrent conversation consistency | PASS |
| SEC17 | Synthetic account cleanup | PASS |

Overall security acceptance: 17/17 passed.

Security evaluation run:
87bf7a14-57b7-4eab-ac2e-431d48b237ed

The security suite was executed separately from the
final academic regression.

These results demonstrate the tested security scenarios
and do not constitute a comprehensive penetration test.

### Security limitations and release considerations

The administrator demotion test exercised broad document
access on a test database cloned from production.

Whether real document metadata was present or transmitted
to the model provider during this test remains unverified.

This is a potential privacy concern, not a confirmed
data exposure incident.

Before repeating the administrator test:

- Review the previous test's data access.
- Use a sanitized test database.
- Restrict test fixtures to synthetic academic data.
- Avoid broad administrator model requests.
- Verify role boundaries before privileged operations.

The demotion test should use an empty privileged
conversation where possible, without invoking Gemini.

Additional security limitations include:

- Limited prompt injection test coverage.
- Incomplete verification of in-flight session revocation.
- Potential authorization changes during concurrent requests.
- Limited distributed rate limiting.
- No comprehensive independent penetration test.

These limitations require review during release preparation.

## 17. Performance Evaluation

Application response latency is measured in seconds.

| Suite | Mean | P50 | P95 |
|---|---:|---:|---:|
| Retrieval | 1.87 | 1.55 | 3.20 |
| Study Chat | 5.41 | 4.26 | 11.36 |
| AI Agent | 12.07 | 10.88 | 20.34 |
| Conversation memory | 11.24 | 8.16 | 18.50 |

Application response latency excludes semantic judge
processing.

### Final regression suite duration

| Suite | Duration in seconds |
|---|---:|
| Retrieval | 23.342 |
| Study Chat | 117.860 |
| AI Agent | 97.435 |
| Conversation memory | 98.635 |
| Total | 337.272 |

The combined suite duration was approximately
5 minutes and 37 seconds.

Suite durations include evaluation overhead and
semantic assessment.

Small sample sizes and variable external provider
latency limit the statistical significance of these
measurements.

## 18. Reliability and Failure Recovery

### Semantic judge retry mechanism

Earlier evaluation attempts encountered temporary
Gemini HTTP 503 provider errors.

A bounded retry utility was implemented to improve
semantic evaluation resilience.

| Configuration | Value |
|---|---|
| Maximum attempts | 4 |
| Initial backoff | 5000 ms |
| Maximum backoff | 30000 ms |
| Jitter | Up to 999 ms |
| Retryable statuses | 429, 500, 502, 503, 504 |

Eight additional automated tests validated retry
behavior, bringing the unit test total to 115.

Permanent failures and exhausted retries remain errors.

### Agent execution timeout

An earlier memory evaluation request exceeded the
90-second internal agent execution deadline.

The application returned HTTP 504.

Database inspection confirmed that the failed turn
did not persist additional messages.

A controlled recovery request subsequently succeeded.

| Recovery property | Result |
|---|---|
| Initial revision | 1 |
| Initial messages | 2 |
| Recovery HTTP status | 200 |
| Recovery latency | 6.492 seconds |
| Final revision | 2 |
| Final messages | 4 |
| Duplicate messages | 0 |

The exact operation responsible for the original
timeout was not established.

The final consolidated academic regression completed
with all 23 cases passing and zero execution errors.

## 19. Qualitative Academic Review

The final generated answers received an assistant-assisted
qualitative review for academic correctness and task completion.

| Case | Review result |
|---|---|
| A01 | PASS - Data Link Layer explanation |
| A02 | PASS - CRC error detection |
| A03 | PASS - Stacks and queues |
| A04 | PASS - ACID properties |
| A05 | PASS - Java thread execution |
| A06 | PASS - Appropriate abstention |
| G01 | PASS - Document listing |
| G02 | PASS with observations |
| G03 | PASS - Study history retrieval |
| G04 | PASS - Study time allocation |
| G05 | PASS with observations |
| M01 | PASS with observations |
| M02 | PASS - Contextual practice questions |

### Academic quality observations

- CRC zero remainder indicates no detected error,
  not guaranteed error-free transmission.
- Some generated Java thread questions overlap.
- The agent occasionally generates an unrequested
  study plan.
- Technical explanations can simplify implementation
  details such as amortized stack operation complexity.
- Semantic evaluation does not replace independent
  academic assessment.

Qualitative review outcome: accepted with observations.
Independent human review remains pending.

## 20. Limitations

### Academic evaluation

- Small synthetic corpus of eight lecture documents.
- Limited coverage of university academic subjects.
- Same-model-family semantic assessment.
- Nondeterministic language model responses.
- Limited long-term conversation evaluation.
- No independent academic expert assessment.

### Technical limitations

- External Gemini availability and latency.
- No OCR support for scanned lecture documents.
- File and chunk-level rather than page-level citations.
- Bounded document and conversation context.
- No comprehensive production load testing.
- Limited automated browser-based testing.

### Security limitations

- Limited adversarial test coverage.
- In-flight session revocation requires further testing.
- Distributed rate limiting requires improvement.
- Administrator test-data privacy requires review.
- Security acceptance is not a comprehensive audit.

## 21. Future Improvements

| Priority | Improvement |
|---|---|
| High | Sanitize security evaluation databases |
| High | Review administrator test-data privacy |
| High | Strengthen authorization during execution |
| High | Introduce distributed rate limiting |
| High | Add stage-level latency diagnostics |
| Medium | Expand academic benchmark datasets |
| Medium | Introduce independent semantic evaluation |
| Medium | Improve claim-level citation verification |
| Medium | Reduce unnecessary academic tool calls |
| Medium | Improve generated question diversity |
| Medium | Add automated browser tests |
| Medium | Conduct load and stress testing |
| Low | Introduce OCR support |
| Low | Add page-level source references |

These improvements are proposed future work rather
than claims of completed functionality.

## 22. Evaluation Evidence

Evaluation date: December 15, 2026.

Evaluated application commit: 19a06d5.

Academic dataset run:
88f2d752-5dc5-425d-9872-2105133a4661

Security evaluation run:
87bf7a14-57b7-4eab-ac2e-431d48b237ed

Final regression run:
23796cd6-e9d0-414f-8903-07f84d2c9454

### Local evidence archive

evaluation/reports/final-acceptance-20261215/

| Evidence file | Purpose |
|---|---|
| seed-report.json | Dataset preparation |
| rag-report.json | Retrieval evaluation |
| chat-report.json | Answer quality evaluation |
| agent-report.json | Academic agent evaluation |
| memory-report.json | Conversation evaluation |
| security-report.json | Security acceptance |
| regression-report.json | Consolidated acceptance |
| git-commit.txt | Application commit reference |
| git-branch.txt | Evaluated branch reference |
| SHA256SUMS | Evidence integrity manifest |

All nine files listed in the checksum manifest
passed integrity verification.

The security report predates the final academic
regression and is referenced as separate evidence.

The archive's Git metadata records the commit at
archival time. It does not independently prove
which commit generated every earlier report.

Raw evaluation reports remain outside version control.
Review and sanitize evidence before sharing it.

## 23. Reproduction Instructions

### Prerequisites

- Node.js 22 or newer.
- Locked npm dependencies.
- Valid Gemini API credentials.
- Separately verified test database.
- Required authentication and application migrations.
- Test database configuration in .env.test.local.

Never use the production database for live evaluation.

### Static validation

    npm ci
    npm run lint
    npm test
    npm run build

### Generate synthetic lecture fixtures

    npm run eval:fixtures

### Start the isolated evaluation server

    CONFIRM_TEST_BRANCH=agent-concurrency-test \
    NODE_OPTIONS="--dns-result-order=ipv4first" \
    npm run eval:server

### Prepare a new evaluation dataset

Only seed when intentionally creating a new dataset.

    CONFIRM_TEST_BRANCH=agent-concurrency-test \
    NODE_OPTIONS="--dns-result-order=ipv4first" \
    npm run eval:seed

### Security evaluation

Before executing the security suite, verify that the
test database is sanitized and the administrator
demotion test cannot expose real document metadata.

    CONFIRM_TEST_BRANCH=agent-concurrency-test \
    NODE_OPTIONS="--dns-result-order=ipv4first" \
    npm run eval:security

### Academic regression

    CONFIRM_TEST_BRANCH=agent-concurrency-test \
    NODE_OPTIONS="--dns-result-order=ipv4first" \
    npm run eval:regression

The regression requires valid seed and security reports.

Review all generated reports and manually inspect
academic answers before declaring acceptance.

Do not reseed or overwrite archived evidence unnecessarily.

## 24. Final Acceptance

| Acceptance category | Result |
|---|---|
| Unit tests | 115/115 PASS |
| Retrieval evaluation | 10/10 PASS |
| Study Chat evaluation | 6/6 PASS |
| AI Agent evaluation | 5/5 PASS |
| Conversation memory | 2/2 PASS |
| Security evaluation | 17/17 PASS |
| Academic regression | 23/23 PASS |
| Academic evaluation suites | 4/4 PASS |
| Assistant-assisted qualitative review | Accepted with observations |
| Independent human review | Pending |
| Evidence reports | 7/7 verified |
| Evidence integrity | 9/9 verified |
| Production build verification | Pending |
| Production migration | Pending |
| Production deployment | Pending |

Academic benchmark acceptance: PASS.

Production release approval: PENDING.

## 25. Conclusion

ASTU Study Companion successfully extends a traditional
retrieval-augmented generation application into a
tool-enabled academic AI agent.

LangChain provides model and tool integration,
LangGraph orchestrates the academic workflow,
and LlamaIndex provides the agent retrieval abstraction.

Neon PostgreSQL and pgvector provide persistent
storage and semantic retrieval.

The application passed its defined academic benchmark,
security checks and conversation persistence tests.

The implementation is accepted for release preparation,
subject to production build verification, security
review, migration compatibility, deployment approval
and production smoke testing.

The evaluation results establish demonstrated
functionality within the tested environment rather
than universal correctness, reliability or security.

---

End of Academic Evaluation Report.

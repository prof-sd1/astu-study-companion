# ASTU Study Companion
## Final Isolated Evaluation Report

Date: December 16, 2026
Benchmark version: 1.0.0

## Evaluation Environment

The final evaluation was conducted in a dedicated
Neon PostgreSQL evaluation database initialized
without existing application data.

The evaluation database was distinct from the
production database and the previous test database.

All academic fixtures and evaluation accounts
were synthetic.

## Security Acceptance

Security run:
e35abcf5-8766-4e6f-9b1f-53143494c52e

- Planned checks: 17
- Passed checks: 17
- Failed checks: 0
- Pending checks: 0
- Cleanup: PASS
- Independent cleanup verification: PASS

All eight application data tables were empty
after security evaluation cleanup.

## Academic Acceptance

Regression run:
69faf8da-7c78-498c-9c13-c0467458c350

| Suite | Passed | Total |
|---|---:|---:|
| RAG retrieval | 10 | 10 |
| Study Chat | 6 | 6 |
| AI Agent | 5 | 5 |
| Conversation memory | 2 | 2 |
| Total | 23 | 23 |

The regression also verified the previously
completed 17-check security report.

## Retrieval Metrics

- Recall@5: 1.00
- Precision@5: 0.24
- MRR@5: 1.00
- Hit Rate@5: 1.00

Precision reflects the fixed top-five retrieval
configuration and benchmark relevance labels.

## Study Chat Metrics

- Correctness: 1.00
- Faithfulness: 1.00
- Citation validity: 1.00
- Answerable citation relevance: 1.00
- Abstention accuracy: 1.00
- History persistence: 1.00

## AI Agent Metrics

- Tool recall: 1.00
- Tool precision: 0.80
- Correctness: 1.00
- Faithfulness: 1.00
- Grounded faithfulness: 1.00
- Required source coverage: 1.00
- Persistence: 1.00

## Conversation Memory Metrics

- Correctness: 1.00
- Faithfulness: 1.00
- Continuity: 1.00
- Persistence: 1.00

## Application Latency

All values are milliseconds.

| Suite | Mean | P50 | P95 |
|---|---:|---:|---:|
| RAG | 1609 | 1331 | 3332 |
| Study Chat | 5086.67 | 4470 | 9392 |
| AI Agent | 14053.60 | 10347 | 21993 |
| Memory | 11190 | 8421 | 16689 |

Combined academic suite duration: 239085 ms.

One temporary semantic judge failure recovered
through the configured retry mechanism.

## Qualitative Review

Assistant-assisted qualitative review:
accepted with observations.

- A06 correctly abstained but cited irrelevant sources.
- G02 omitted explicit CRC padding details.
- G04 needs qualifications concerning modern JDBC
  driver registration and parameterized SQL.
- G05 contains overlapping question topics.
- M01 generated an unsolicited study plan.
- M02 correctly retained context and generated
  three relevant practice questions.

Independent human academic review remains pending.

## Limitations

The benchmark uses a small synthetic dataset.
Automated semantic judgments are not independent
human academic assessments.

Passing security tests does not establish the
absence of all vulnerabilities.

In-flight authorization races, dependency findings,
and production migration compatibility require
additional review.

The isolated evaluation does not resolve the
historical privacy investigation concerning the
previous production-derived test database.

## Acceptance Decision

Automated academic acceptance: PASS.
Revised security acceptance: PASS.
Independent database cleanup: PASS.

Production release authorization: PENDING.

Historical evidence is preserved separately.
No production migration or deployment is authorized
by this evaluation report.

## Authentication Migration Engineering

Date: December 16, 2026

The initial Neon HTTP authentication migration
implementation was replaced with an atomic
transaction-based runner.

Verified results:

- Production migration journal compatibility: PASS.
- Authentication migration unit tests: 8/8.
- Authentication migration idempotency: PASS.
- PostgreSQL DDL transaction rollback: PASS.
- Total automated tests: 123/123.

The production migration journal hash and timestamp
match the original local authentication migration.

The new runner validates migration history and uses
a transaction-level advisory lock, journal-state
verification, and atomic migration journal insertion.

Outstanding verification:

- Fresh database authentication bootstrap.
- Concurrent first-time migration execution.
- Production migration authorization procedure.

Dependency audit:

- Critical: 0
- High: 0
- Moderate: 4
- Low: 0

The remaining findings concern the transitive
esbuild dependency chain associated with Drizzle Kit.

No forced dependency downgrade or unsupported
dependency override has been accepted.

Production release authorization remains pending.

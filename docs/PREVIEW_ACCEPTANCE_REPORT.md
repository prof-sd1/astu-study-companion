# ASTU Study Companion
## Preview Deployment Acceptance Report

Date: 2026-12-16
Branch: feat/ai-agent-mode
Evaluated application commit: 6c8779f
Pull request: #2
Environment: Isolated Vercel Preview
Acceptance status: PASS
Production release approval: PENDING

## 1. Executive Summary

All 16 planned preview acceptance milestones passed.

The preview deployment was validated using an isolated
Neon PostgreSQL database, dedicated preview environment
configuration, synthetic student accounts, and synthetic
lecture documents.

Production was not modified during this evaluation.

## 2. Deployment

- Platform: Vercel
- Deployment target: Preview
- Deployment ID: dpl_4qCAq5s6UGJ39HSbFuGBYh813nTu
- Build status: Ready
- GitHub deployment checks: 2/2 passed
- Production deployment: Unchanged

## 3. Database Verification

- Separate Neon preview project
- PostgreSQL 18.7
- pgvector 0.8.7
- Embedding dimensions: 768
- Authentication migration journal: Verified
- Custom migrations 001 through 006: Applied
- Authentication transaction rollback: Passed
- Authentication concurrent initialization: State integrity passed
- Custom migration transaction rollback: Passed
- Synthetic custom migration concurrency probe: Passed

Concurrent migration probes established database state
integrity. They do not establish graceful concurrent
execution of the complete migration CLI.

Authentication and individual custom migrations are
transactional. The complete bootstrap is not one
globally atomic transaction.

## 4. Functional Acceptance

| Capability | Result |
|---|---|
| Student registration | PASS |
| Student authentication | PASS |
| Session identity verification | PASS |
| PDF upload | PASS |
| Embedding generation | PASS |
| Document ownership | PASS |
| LlamaIndex retrieval | PASS |
| Standard Study Chat | PASS |
| AI Agent Mode | PASS |
| Three-framework response contract | PASS |
| Multi-turn conversation | PASS |
| Conversation persistence | PASS |
| Study history persistence | PASS |

The framework response contract identifies LangChain,
LangGraph, and LlamaIndex. This contract check alone
does not independently prove execution of every framework.

## 5. Authorization Acceptance

| Security control | Result |
|---|---|
| Anonymous API restrictions | PASS |
| Student administrator restrictions | PASS |
| Cross-user document listing isolation | PASS |
| Cross-user conversation listing isolation | PASS |
| Cross-user history listing isolation | PASS |
| Cross-user RAG retrieval isolation | PASS |
| Unauthorized conversation read | PASS |
| Unauthorized conversation continuation | PASS |
| Unauthorized conversation deletion | PASS |
| Unauthorized document deletion | PASS |
| Unauthorized history deletion | PASS |
| Database diagnostic restriction | PASS |
| Embedding diagnostic restriction | PASS |
| Unauthorized write prevention | PASS |
| Targeted resource preservation | PASS |

Cross-user resource operations returned HTTP 404
where appropriate.

Cross-user standard chat and new-agent generation were
covered by the earlier isolated security evaluation,
not independently repeated in this deployed preview run.

## 6. Session Revocation

Both synthetic students successfully completed:

- Active session verification
- Logout
- Session clearing
- Server-side session invalidation
- Stale cookie rejection
- Protected document endpoint rejection
- Protected history endpoint rejection
- Protected conversation endpoint rejection
- Protected administrator endpoint rejection
- Protected AI endpoint rejection

All 20 reported account-level checks passed.

Two additional synthetic sessions remained after logout.
Their origin was not independently established.
Both were subsequently removed through targeted
synthetic account cleanup.

Session revocation tests verified subsequent requests.
They did not establish cancellation of requests already
in progress.

## 7. Synthetic Data Cleanup

All six relevant foreign key relationships were verified
to use ON DELETE CASCADE.

Two synthetic accounts were deleted using exact user
identities inside a guarded database transaction.

| Resource | Before | After |
|---|---:|---:|
| Users | 3 | 1 |
| Authentication accounts | 3 | 1 |
| Sessions | 3 | 1 |
| Lecture chunks | 4 | 3 |
| Agent conversations | 2 | 1 |
| Agent messages | 8 | 4 |
| Study history | 2 | 1 |
| Synthetic users | 2 | 0 |

The existing preview account's record counts were
unchanged before and after cleanup.

Independent final database verification passed.

All four local synthetic credential and cookie files
were removed.

## 8. Deployment Protection

Final Vercel protection status:

- Vercel Authentication: Standard Protection
- Password Protection: Off
- Git fork protection: Enabled
- Protection bypass: None

Final unauthenticated endpoint checks:

| Endpoint | Expected | Actual |
|---|---:|---:|
| / | 302 | 302 |
| /workspace | 302 | 302 |
| /api/auth/get-session | 302 | 302 |
| /api/documents | 302 | 302 |
| /api/history | 302 | 302 |
| /api/agent/conversations | 302 | 302 |
| /api/admin/users | 302 | 302 |
| /api/database/test | 302 | 302 |

Result: 8/8 passed.

## 9. Consolidated Engineering Evidence

| Verification | Result |
|---|---|
| Application tests | 123/123 |
| Academic evaluation | 23/23 |
| Isolated security evaluation | 17/17 |
| Authentication migration unit tests | 8/8 |
| Archived evidence integrity | 12/12 |
| Preview runtime endpoint checks | 13/13 |
| Session revocation reported checks | 20/20 |
| Final deployment protection | 8/8 |
| ESLint | PASS |
| Next.js production build | PASS |
| Preview acceptance milestones | 16/16 |

These results represent separate test suites and
milestones. Some checks overlap and should not be
summed into a unique test count.

Academic evaluation used a limited synthetic dataset.
Automated grading is not a substitute for independent
human academic review.

## 10. Known Limitations and Release Gates

Preview acceptance does not authorize production release.

The following remain outstanding:

1. Historical evaluation privacy investigation.
2. Dependency vulnerability remediation or documented
   risk acceptance.
3. In-flight session and role authorization risk review.
4. Independent human academic quality review.
5. Production database backup and recovery verification.
6. Production migration authorization and compatibility
   verification.
7. Final pull request review.
8. Production deployment and smoke testing.

No production migration or merge is authorized by
this report.

## 11. Conclusion

Preview acceptance: PASS (16/16 planned milestones).

Synthetic test data and temporary automation bypass
credentials have been removed.

Production release status: PENDING.

Evidence basis: observed terminal test results and
deployment protection status recorded during evaluation.

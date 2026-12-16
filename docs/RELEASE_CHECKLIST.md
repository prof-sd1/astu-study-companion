# ASTU Study Companion - Release Checklist

## Release Information

- Feature branch: feat/ai-agent-mode
- Target branch: main
- Evaluated commit: 19a06d5
- Benchmark version: 1.0.0
- Release status: Pending production verification

## 1. Implementation

- [x] Core RAG application
- [x] LangChain model and tool integration
- [x] LangGraph workflow orchestration
- [x] LlamaIndex retrieval integration
- [x] Academic tools
- [x] Persistent conversation memory
- [x] Conversation revision control
- [x] Role-based conversation scopes
- [x] Agent execution limits
- [x] Session authorization hardening
- [x] Dashboard integration
- [x] User management

## 2. Evaluation

- [x] 115 unit tests passed
- [x] 10 retrieval cases passed
- [x] 6 Study Chat cases passed
- [x] 5 AI Agent cases passed
- [x] 2 conversation memory cases passed
- [x] 17 security checks passed
- [x] Semantic judge retry tests passed
- [x] Controlled timeout recovery passed
- [x] Final academic regression passed
- [x] Assistant-assisted qualitative review completed with observations
- [ ] Independent human academic review
- [x] Evaluation evidence archived
- [x] Evidence checksums verified

## 3. Documentation

- [x] Academic evaluation report created
- [x] All 25 report sections verified
- [x] Known limitations documented
- [x] README architecture corrected
- [x] Evaluation instructions added to README
- [x] Documentation committed and pushed

## 4. Security Release Review

- [ ] Review previous administrator test-data access
- [ ] Investigate potential metadata exposure
- [ ] Verify sanitized evaluation database
- [ ] Replace broad administrator model test
- [ ] Verify revised administrator demotion test
- [ ] Review authorization during active requests
- [ ] Review dependency security findings
- [ ] Resolve blocking security findings

The previous security acceptance passed 17 checks.

However, the administrator test-data privacy concern
must be reviewed before production release.

Do not repeat broad privileged model requests against
a database containing real student documents.

## 5. Production Build Verification

- [ ] Confirm expected Git branch
- [ ] Review feature changes against main
- [ ] Install locked dependencies using npm ci
- [ ] Run ESLint
- [ ] Run all unit tests
- [ ] Run production build
- [ ] Review npm audit findings
- [ ] Verify no credentials are tracked
- [ ] Verify evaluation reports are ignored
- [ ] Verify backup files are not staged

## 6. Database Migration Preparation

- [ ] Review migration 006
- [ ] Verify production database identity
- [ ] Inspect applied migration history
- [ ] Verify backup and recovery options
- [ ] Review legacy conversation restrictions
- [ ] Confirm backward compatibility
- [ ] Approve migration and deployment order
- [ ] Obtain production migration approval

## 7. GitHub Release

- [x] Push final documentation
- [ ] Create feature pull request
- [ ] Review complete feature changes
- [ ] Review CI results
- [ ] Resolve blocking findings
- [ ] Approve release sequence
- [ ] Merge approved feature branch

## 8. Production Deployment

- [ ] Verify Vercel environment configuration
- [ ] Apply approved database migrations
- [ ] Verify production database schema
- [ ] Deploy approved application commit
- [ ] Verify custom domain and HTTPS
- [ ] Confirm evaluation endpoint is disabled

## 9. Production Smoke Testing

- [ ] Student registration and login
- [ ] Administrator login
- [ ] Upload authorized sample PDF
- [ ] Verify document ownership
- [ ] Test standard Study Chat
- [ ] Verify answer citations
- [ ] Verify study history
- [ ] Test agent document listing
- [ ] Test agent lecture retrieval
- [ ] Test study plan generation
- [ ] Test contextual follow-up questions
- [ ] Verify conversation persistence
- [ ] Verify student data isolation
- [ ] Verify administrator restrictions
- [ ] Verify logout and session revocation
- [ ] Clean up synthetic smoke-test data

## 10. Post-Deployment

- [ ] Review Vercel logs
- [ ] Review provider error rates
- [ ] Confirm database health
- [ ] Document deployed commit
- [ ] Verify rollback procedure
- [ ] Update final release status

## Release Gate

Academic benchmark acceptance does not constitute
production release approval.

Security review, build verification, migration approval,
deployment verification and smoke tests remain required.

Production release status: PENDING.

## Security Review Update - December 15, 2026

Read-only inspection of the existing evaluation database:

- Total accounts: 3.
- Evaluation-pattern accounts: 1.
- Other accounts: 2.
- Total lecture chunks: 87.
- Evaluation-pattern account chunks: 8.
- Other account chunks: 79.

The database cannot be treated as synthetic-only.

Historical provider transmission remains unverified.

Required actions:

- [ ] Preserve existing evaluation evidence.
- [ ] Review historical provider and application logs.
- [ ] Prepare an isolated synthetic-only database.
- [ ] Verify database identity and provenance.
- [ ] Validate corrected security evaluation.
- [ ] Record privacy review outcome.

Do not delete existing accounts or lecture records
as part of evaluation database preparation.

## Final Isolated Acceptance — December 16, 2026

### Verified

- [x] Dedicated synthetic-only evaluation database
- [x] Revised live security acceptance: 17/17
- [x] Independent cleanup verification: eight tables
- [x] Isolated academic regression: 23/23
- [x] Final acceptance evidence: 12/12 checksums
- [x] Assistant-assisted academic review
- [x] Production authentication journal compatibility
- [x] Authentication migration unit tests: 8/8
- [x] Authentication migration idempotency
- [x] Concurrent already-applied migration execution
- [x] PostgreSQL DDL transaction rollback
- [x] Authentication migration target restrictions
- [x] Custom migration idempotency
- [x] Automated test suite: 123/123

### Outstanding release gates

- [ ] Fresh database atomic bootstrap verification
- [ ] Concurrent first-time migration verification
- [ ] Production migration authorization procedure
- [ ] Production backup and rollback plan
- [ ] Dependency remediation or approved risk acceptance
- [ ] Historical privacy investigation
- [ ] In-flight authorization risk review
- [ ] Independent human academic review
- [ ] Final release candidate review
- [ ] Production deployment authorization
- [ ] Production smoke testing

### Release decision

Functional acceptance: PASS.
Academic benchmark acceptance: PASS.
Revised security benchmark acceptance: PASS.

Production release authorization: PENDING.

A successful benchmark does not establish complete
security or unrestricted production readiness.

The original production authentication migration
configuration is retained for compatibility.
The new atomic authentication runner is restricted
to the isolated evaluation environment.

No production migration or deployment is authorized
by this checklist.

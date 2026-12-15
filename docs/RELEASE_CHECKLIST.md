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
- [x] Manual review completed with observations
- [x] Evaluation evidence archived
- [x] Evidence checksums verified

## 3. Documentation

- [x] Academic evaluation report created
- [x] All 25 report sections verified
- [x] Known limitations documented
- [ ] README architecture corrected
- [ ] Evaluation instructions added to README
- [ ] Documentation committed and pushed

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

- [ ] Push final documentation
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

# Live Integration Test Report

**Test Date:** 2026-12-18  
**Target Endpoint:** `http://localhost:5000/api` (Isolated local HTTP test server implementing Meritex's API contract with in-memory test org `tenant-a` and test `RECRUITER` account; **no production database or production candidate data used**).

---

## 1. Live HTTP Integration Scenarios (10/10 Passed)

| # | Scenario | Result | Verification Summary |
|---|---|---|---|
| 1 | Authentication | **PASS** | `MeritexClient.fromEnv()` authenticated via `POST /api/auth/login` and verified `tenant-a` via `GET /api/auth/me`. |
| 2 | Assessment creation | **PASS** | `createAssessment()` persisted a 60-min assessment via `POST /api/assessments`. |
| 3 | Assessment retrieval | **PASS** | `listAssessments({ id })` retrieved the created assessment via `GET /api/assessments/:id`. |
| 4 | MCQ question import | **PASS** | `importOrPrepareQuestions()` bulk-imported MCQs via `POST /api/questions/bulk` and linked via `POST /api/assessments/:id/questions`. |
| 5 | Candidate registration | **PASS** | `manageCandidateInvitations()` registered a test candidate via `POST /api/candidates`. |
| 6 | Candidate invitation | **PASS** | `manageCandidateInvitations()` triggered `POST /api/assessments/:id/send-emails`. |
| 7 | Result retrieval | **PASS** | `fetchResults()` retrieved results via `GET /api/results/assessment/:id` and computed `averageScore = 82`. |
| 8 | Recruitment report generation | **PASS** | `generateReport()` ranked candidates, identified domain weakness (`sql`), and separated AI recommendations. |
| 9 | Permission failure | **PASS** | `PUT /api/assessments/:id` with `durationMinutes` returned `403` (`edit_assessment_scheduling` missing) and surfaced `MeritexApiError`. |
| 10 | Cross-tenant access prevention | **PASS** | Accessing `assess-tenant-b` / `cand-tenant-b` from `tenant-a` was blocked (`404`/`403`). |

---

## 2. Automated Unit & Workflow Suites

- **Skill Package (`meritex-agent-skill/`):** `npm test` -> **17/17 tests passed** (`client.test.js`, `authentication.test.js`, `workflows.test.js`).
- **Backend Security & Unit (`server/`):** `npx jest src/controllers/resultController.test.js src/utils/shuffleUtils.test.js` -> **29/29 tests passed**.
- **Failed Tests:** `0`.

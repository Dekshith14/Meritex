# XeSkillz (AssessHub) — Feature Requirement Document

**Source of truth:** Implemented behavior in [`server/`](../server/) (Express + PostgreSQL) and [`frontend/`](../frontend/) (React + Vite). Product branding in README/UI: **XeSkillz**; repo name **AssessHub**.

**Related:** [Gap prioritization](./GAP_PRIORITIZATION.md) for follow-up implementation work.

---

## 1. Product Overview

| Requirement | Description | Implementation |
|-------------|-------------|----------------|
| **FR-PO-01** | Enterprise assessment platform for creating timed MCQ tests, inviting candidates via share links, proctoring-lite security, and reporting scores by domain | Monorepo: [`package.json`](../package.json), [`README.md`](../README.md) |
| **FR-PO-02** | Multi-tenant SaaS: organizations isolated by `tenant_id`; Super Admin sees all tenants | Migrations [`010_rbac_system.sql`](../server/migrations/010_rbac_system.sql), [`011_saas_tenant_columns.sql`](../server/migrations/011_saas_tenant_columns.sql); scoping in [`Assessment.js`](../server/src/models/Assessment.js), [`assessmentController.js`](../server/src/controllers/assessmentController.js) |
| **FR-PO-03** | Staff authenticate via JWT; candidates use opaque `share_token` (no login) | [`authMiddleware.js`](../server/src/rbac/authMiddleware.js), [`jwtUtil.js`](../server/src/utils/jwtUtil.js), [`Candidate.js`](../server/src/models/Candidate.js) |
| **FR-PO-04** | Auto-migrations and background job to expire in-progress tests | [`server.js`](../server/server.js) (migrate + 60s sweeper), [`migrate.js`](../server/src/scripts/migrate.js) |
| **FR-PO-05** | Marketing landing + authenticated dashboard SPA | [`Index.tsx`](../frontend/src/pages/Index.tsx), [`App.tsx`](../frontend/src/App.tsx) |

```mermaid
flowchart TB
  subgraph staff [Staff - JWT]
    QB[Question Bank]
    AS[Assessments]
    AD[Admin/RBAC]
    RP[Reports]
  end
  subgraph public [Candidate - share_token]
    REG[Register]
    TAKE[Take Test]
    SUB[Submit/Auto-submit]
  end
  staff --> PG[(PostgreSQL)]
  public --> PG
```

---

## 2. User Roles

| Role | Intended capabilities (from README + seed) | Backend seed | Frontend visibility |
|------|---------------------------------------------|--------------|---------------------|
| **SUPER_ADMIN** | Cross-tenant full access | [`seed_rbac.js`](../server/src/scripts/seed_rbac.js) `ROLE_MAPPINGS` | Admin nav, bypass tenant checks |
| **ADMIN** | Tenant-wide users, roles, hierarchy, assessments | Same | [`Admin.tsx`](../frontend/src/pages/Admin.tsx), delete candidates |
| **MANAGER** | Team assessments/reports via `created_by_manager_id` + hierarchy | Same | Questions: `getMyDomain` / scoped lists |
| **RECRUITER** | Question bank, create/send assessments, candidates | Same | Primary content creator |
| **COLLABORATOR** | Limited create + view reports/questions | Same | No delete-heavy perms in seed |
| **Candidate** | Not a `users` row; entity in `candidates` | N/A | [`TestLanding.tsx`](../frontend/src/pages/TestLanding.tsx), [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx) |

**Custom roles:** Admins can create tenant roles and assign permission subsets.

| Requirement | Implementation |
|-------------|----------------|
| **FR-ROLE-01** | System roles seeded on setup | [`seed_rbac.js`](../server/src/scripts/seed_rbac.js), [`setup_all.js`](../server/src/scripts/setup_all.js) |
| **FR-ROLE-02** | Custom role CRUD | [`admin.js`](../server/src/routes/admin.js) → [`adminController.js`](../server/src/controllers/adminController.js); UI [`Admin.tsx`](../frontend/src/pages/Admin.tsx) |
| **FR-ROLE-03** | Manager–recruiter hierarchy | `manager_assignments` in [`010_rbac_system.sql`](../server/migrations/010_rbac_system.sql); [`POST /admin/hierarchy/assign`](../server/src/routes/admin.js) |

---

## 3. Main Modules

| Module | Purpose | Server | Frontend |
|--------|---------|--------|----------|
| **Auth** | Login, verify email, password reset/change | [`auth.js`](../server/src/routes/auth.js), [`authController.js`](../server/src/controllers/authController.js) | [`Auth.tsx`](../frontend/src/pages/Auth.tsx), [`VerifyEmail.tsx`](../frontend/src/pages/VerifyEmail.tsx), [`ResetPassword.tsx`](../frontend/src/pages/ResetPassword.tsx), [`useAuth.tsx`](../frontend/src/hooks/useAuth.tsx) |
| **Question Bank** | MCQ CRUD, CSV bulk, soft delete, usage check | [`questions.js`](../server/src/routes/questions.js), [`questionController.js`](../server/src/controllers/questionController.js), [`Question.js`](../server/src/models/Question.js) | [`Questions.tsx`](../frontend/src/pages/Questions.tsx), dialogs in [`components/questions/`](../frontend/src/components/questions/) |
| **Domains** | Dynamic categories (replaced PG enum) | [`domains.js`](../server/src/routes/domains.js), [`008_dynamic_domains.sql`](../server/migrations/008_dynamic_domains.sql) | [`Domains.tsx`](../frontend/src/pages/Domains.tsx) |
| **Assessments** | Create, schedule, security config, email invites | [`assessments.js`](../server/src/routes/assessments.js), [`assessmentController.js`](../server/src/controllers/assessmentController.js) | [`CreateAssessment.tsx`](../frontend/src/pages/CreateAssessment.tsx), [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx), [`SendLinkDialog.tsx`](../frontend/src/components/assessments/SendLinkDialog.tsx) |
| **Candidates** | Staff list + public self-registration | [`candidates.js`](../server/src/routes/candidates.js), [`candidateController.js`](../server/src/controllers/candidateController.js) | [`Candidates.tsx`](../frontend/src/pages/Candidates.tsx) |
| **Test Engine** | Randomized attempts, responses, violations | [`test.js`](../server/src/routes/test.js), [`testController.js`](../server/src/controllers/testController.js), [`TestAttempt.js`](../server/src/models/TestAttempt.js), [`shuffleUtils.js`](../server/src/utils/shuffleUtils.js) | [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx) |
| **Results** | Scores, domain breakdown, detailed answers | [`results.js`](../server/src/routes/results.js), [`resultController.js`](../server/src/controllers/resultController.js), [`Result.js`](../server/src/models/Result.js) | [`AssessmentResults.tsx`](../frontend/src/pages/AssessmentResults.tsx), [`CandidateDetailDialog.tsx`](../frontend/src/components/candidates/CandidateDetailDialog.tsx) |
| **Dashboard** | Aggregate stats | [`dashboard.js`](../server/src/routes/dashboard.js), [`dashboardController.js`](../server/src/controllers/dashboardController.js) | [`Dashboard.tsx`](../frontend/src/pages/Dashboard.tsx) |
| **Admin / RBAC** | Users, roles, permissions, hierarchy | [`admin.js`](../server/src/routes/admin.js), [`adminController.js`](../server/src/controllers/adminController.js) | [`Admin.tsx`](../frontend/src/pages/Admin.tsx) |
| **RBAC layer** | JWT + DB permissions per request | [`authMiddleware.js`](../server/src/rbac/authMiddleware.js), [`permissionMiddleware.js`](../server/src/rbac/permissionMiddleware.js), [`permissionService.js`](../server/src/rbac/permissionService.js) | [`PermissionContext.tsx`](../frontend/src/auth/PermissionContext.tsx) |

**Legacy / unused in runtime path:** [`supabase/`](../supabase/) migrations (Supabase-era); active DB is PostgreSQL via [`database.js`](../server/src/config/database.js).

---

## 4. Assessment Creation Flow

```mermaid
sequenceDiagram
  participant R as Recruiter
  participant FE as CreateAssessment
  participant API as assessmentsAPI
  participant DB as PostgreSQL

  R->>FE: Pick domains/difficulty counts
  FE->>API: GET /questions (pool per bucket)
  FE->>FE: Client shuffle + pick questionIds
  R->>FE: Title, duration, thresholds, security, schedule
  FE->>API: POST /assessments { questionIds, ... }
  API->>DB: assessments + assessment_questions
  API-->>FE: share_token
  FE-->>R: Link /test/{shareToken}
```

| Step | Requirement | Implementation |
|------|-------------|----------------|
| 1 | Authenticated user with `create_assessments` | Route [`POST /`](../server/src/routes/assessments.js); permission in [`seed_rbac.js`](../server/src/scripts/seed_rbac.js) |
| 2 | Configure duration, per-domain question mix (`questions_config`), pass thresholds (`thresholds`), anti-cheat (`security_config`) | [`createAssessment`](../server/src/controllers/assessmentController.js), defaults [`security.js`](../server/src/config/security.js) |
| 3 | Select concrete questions: frontend fetches pools and sends `questionIds` (not server-side random pick at create) | [`CreateAssessment.tsx`](../frontend/src/pages/CreateAssessment.tsx) → [`assessmentsAPI.create`](../frontend/src/lib/api.ts) |
| 4 | Optional scheduling: `expires_at`, `available_from`, `available_until`, `instructions` | Migrations [`017`](../server/migrations/017_assessment_expiry.sql), [`018`](../server/migrations/018_assessment_instructions.sql), [`020`](../server/migrations/020_assessment_availability.sql) |
| 5 | Unique title per tenant | [`019_unique_assessment_titles.sql`](../server/migrations/019_unique_assessment_titles.sql) |
| 6 | Generate assessment `share_token` | DB default in [`001_initial_schema.sql`](../server/migrations/001_initial_schema.sql) |
| 7 | Post-create: copy link, edit settings, bulk delete, send emails | [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx), [`SendLinkDialog.tsx`](../frontend/src/components/assessments/SendLinkDialog.tsx) → `POST /assessments/:id/send-link` |
| 8 | Alternative: assign/replace questions via API (unused by current UI) | `POST /assessments/:id/questions` → [`assignQuestions`](../server/src/controllers/assessmentController.js) |
| 9 | Audit log on create | [`assessmentController.js`](../server/src/controllers/assessmentController.js) (audit insert) |

**Update constraints (partial):** Granular permissions for scheduling/instructions/security in [`updateAssessment`](../server/src/controllers/assessmentController.js); FAQ claims question mix locked after start — **not explicitly enforced in update handler** (see GAP-04).

---

## 5. Candidate / Test-Taking Flow

```mermaid
sequenceDiagram
  participant C as Candidate
  participant FE as TestLanding/TakeTest
  participant API as testAPI
  participant TC as testController

  C->>FE: Open /test/{assessmentToken}
  FE->>API: GET /test/:token
  alt assessment token
    API-->>FE: requiresRegistration
    C->>FE: Name, email
    FE->>API: POST /candidates/register
    API-->>FE: candidate share_token
  end
  C->>FE: /test/{candidateToken}/take
  FE->>API: GET /test/:token
  TC->>TC: Create attempt, shuffle Q/options
  FE->>API: POST /test/:token/start
  loop Each answer
    FE->>API: POST /test/:token/response
  end
  opt Violations
    FE->>API: POST /test/:token/violation
  end
  C->>FE: Submit or timer expires
  FE->>API: POST /test/:token/submit
  TC->>TC: evaluateAndSaveResult
```

| Requirement | Behavior | Implementation |
|-------------|----------|----------------|
| **FR-TEST-01** | Two token types: assessment `share_token` (registration) vs candidate `share_token` (take) | [`getTestByToken`](../server/src/controllers/testController.js) |
| **FR-TEST-02** | Registration validates active assessment, availability window, expiry | [`registerCandidate`](../server/src/controllers/candidateController.js) |
| **FR-TEST-03** | Dedupe candidate by email per assessment | [`candidateController.js`](../server/src/controllers/candidateController.js) |
| **FR-TEST-04** | Per-attempt question order + option shuffle; `correct_answer` never sent | [`shuffleUtils.js`](../server/src/utils/shuffleUtils.js), [`005_test_attempts_randomization.sql`](../server/migrations/005_test_attempts_randomization.sql) |
| **FR-TEST-05** | Persist answers with server-side index translation | [`saveResponse`](../server/src/controllers/testController.js) |
| **FR-TEST-06** | Timer from `duration_minutes`; auto-submit on expiry | [`processAllExpiredTests`](../server/src/controllers/testController.js), [`server.js`](../server/server.js) interval |
| **FR-TEST-07** | Flag questions for review | `responses.is_flagged` — [`Response.js`](../server/src/models/Response.js), UI in [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx) |
| **FR-TEST-08** | Security: tab switch, fullscreen, copy/paste, devtools, resize, printscreen | Config [`security.js`](../server/src/config/security.js); client handlers [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx); log [`logViolation`](../server/src/controllers/testController.js) → `test_violations` |
| **FR-TEST-09** | `autoSubmitOnViolation` after max warnings | [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx) + test controller |
| **FR-TEST-10** | Attempt statuses: pending → in_progress → completed/expired | [`TestAttempt.js`](../server/src/models/TestAttempt.js) |
| **FR-TEST-11** | Completion UI inline (route `/complete` exists but unused after submit) | [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx) vs [`TestComplete.tsx`](../frontend/src/pages/TestComplete.tsx) |

---

## 6. Result Evaluation Flow

| Step | Requirement | Implementation |
|------|-------------|----------------|
| 1 | Trigger: manual submit, auto timer, or sweeper | [`submitTest`](../server/src/controllers/testController.js), [`processAllExpiredTests`](../server/src/controllers/testController.js) |
| 2 | Idempotent completion via `forceCompleteAttempt` | [`TestAttempt.js`](../server/src/models/TestAttempt.js), [`evaluateAndSaveResult`](../server/src/controllers/testController.js) |
| 3 | Score = % correct over total assigned questions | Lines 88–90 in [`testController.js`](../server/src/controllers/testController.js) |
| 4 | Per-domain breakdown in `domain_scores` JSON | Lines 69–99 in [`testController.js`](../server/src/controllers/testController.js) |
| 5 | Pass/fail: **overall threshold only** (`thresholds.overall`); per-domain thresholds stored but not used for `passed` | [`testController.js`](../server/src/controllers/testController.js) line 103 |
| 6 | Stats: attempted, correct, incorrect, unanswered | [`006_results_stats.sql`](../server/migrations/006_results_stats.sql), [`Result.createResult`](../server/src/models/Result.js) |
| 7 | `submission_mode`: manual vs auto | [`007_submission_mode.sql`](../server/migrations/007_submission_mode.sql) |
| 8 | Staff views: list by assessment, summary by candidate, question-level detail | [`resultController.js`](../server/src/controllers/resultController.js); UI [`AssessmentResults.tsx`](../frontend/src/pages/AssessmentResults.tsx) (incl. PDF export) |
| 9 | Pre-read sweep of expired tests on candidate/result APIs | [`candidateController.js`](../server/src/controllers/candidateController.js), [`resultController.js`](../server/src/controllers/resultController.js) |
| 10 | Violation count surfaced in detailed results | [`Result.js`](../server/src/models/Result.js) joins `test_violations` |

---

## 7. RBAC / Permissions

### Permission codes (seeded, used on routes)

| Code | Route/UI usage |
|------|----------------|
| `create_assessments` | POST/PUT assessments, send-link, assign questions |
| `delete_assessments` | DELETE, bulk-delete |
| `view_questions` | GET assessment questions |
| `create_questions` / `edit_questions` / `delete_questions` | Question + domain routes |
| `manage_candidates` | Candidate staff routes |
| `view_reports` | All result routes |
| `invite_users` | Admin user CRUD |
| `manage_roles` | Role/permission admin |
| `assign_hierarchy` | Hierarchy assign/unassign |

**Seeded but not wired to routes:** `publish_assessment`, `bulk_delete_assessments`, `assign_roles` (partially via admin user patch).

**Migration drift:** [`012_custom_roles.sql`](../server/migrations/012_custom_roles.sql) adds singular codes (`create_assessment`, `view_question_bank`) — routes use plural codes from [`seed_rbac.js`](../server/src/scripts/seed_rbac.js).

### Enforcement layers

| Layer | Implementation |
|-------|----------------|
| Route | [`requirePermission`](../server/src/rbac/permissionMiddleware.js) on routes |
| Controller | Tenant (`SUPER_ADMIN` bypass), field-level update perms in [`assessmentController.js`](../server/src/controllers/assessmentController.js), delete candidate ADMIN-only in [`candidateController.js`](../server/src/controllers/candidateController.js) |
| Data | Role-aware queries in [`Assessment.js`](../server/src/models/Assessment.js), [`questionController.js`](../server/src/controllers/questionController.js), [`resultController.js`](../server/src/controllers/resultController.js) |
| Frontend | [`PermissionContext.tsx`](../frontend/src/auth/PermissionContext.tsx), [`DashboardLayout.tsx`](../frontend/src/components/layout/DashboardLayout.tsx), partial gating in [`Questions.tsx`](../frontend/src/pages/Questions.tsx), [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx), [`Candidates.tsx`](../frontend/src/pages/Candidates.tsx) |

**Special:** Permission `all` grants everything ([`permissionMiddleware.js`](../server/src/rbac/permissionMiddleware.js)). `requireRole` middleware exists but is **not used** on any route.

**Auth notes:** Public registration disabled ([`auth.js`](../server/src/routes/auth.js) line 8). Permissions reloaded from DB on each request, not embedded in JWT.

---

## 8. Database Entities

| Entity | Key fields / relations | Schema / model |
|--------|------------------------|----------------|
| **users** | email, password_hash, tenant_id, manager_id, domain_id, verification, token_version | [`001`](../server/migrations/001_initial_schema.sql), [`003`](../server/migrations/003_user_verification.sql), [`010`](../server/migrations/010_rbac_system.sql), [`015`](../server/migrations/015_user_domain_assignment.sql) |
| **roles**, **permissions**, **role_permissions**, **user_roles** | RBAC | [`010_rbac_system.sql`](../server/migrations/010_rbac_system.sql) |
| **manager_assignments** | manager ↔ recruiter | [`010_rbac_system.sql`](../server/migrations/010_rbac_system.sql) |
| **domains** | name, tenant | [`008_dynamic_domains.sql`](../server/migrations/008_dynamic_domains.sql) |
| **questions** | domain_id, options JSONB, correct_answer, difficulty, soft delete | [`Question.js`](../server/src/models/Question.js), [`021_soft_delete_questions.sql`](../server/migrations/021_soft_delete_questions.sql) |
| **assessments** | share_token, questions_config, thresholds, security_config, status, scheduling | [`Assessment.js`](../server/src/models/Assessment.js) |
| **assessment_questions** | M:N order | [`001_initial_schema.sql`](../server/migrations/001_initial_schema.sql) |
| **candidates** | share_token, access_token_hash, status, timestamps | [`Candidate.js`](../server/src/models/Candidate.js), [`002_security_features.sql`](../server/migrations/002_security_features.sql) |
| **test_attempts** | randomized order JSON, attempt_status, submission_mode | [`005_test_attempts_randomization.sql`](../server/migrations/005_test_attempts_randomization.sql) |
| **responses** | selected_answer, is_flagged | [`Response.js`](../server/src/models/Response.js) |
| **test_violations** | type, metadata | [`002_security_features.sql`](../server/migrations/002_security_features.sql) |
| **results** | overall_score, domain_scores, passed, stats | [`Result.js`](../server/src/models/Result.js) |
| **audit_logs** | admin actions | [`010_rbac_system.sql`](../server/migrations/010_rbac_system.sql) |

**Enums:** `assessment_status`: active | inactive | completed ([`013_assessment_status.sql`](../server/migrations/013_assessment_status.sql)).

---

## 9. API Endpoints (canonical `/api/*` prefix)

Mounting: [`app.js`](../server/src/app.js) — dual mount `/api/*` and legacy paths without prefix.

### Auth — [`server/src/routes/auth.js`](../server/src/routes/auth.js)
- `POST /register` → 403 disabled
- `POST /login`, `GET /verify`, `POST /resend-verification`, `POST /forgot-password`, `POST /reset-password`
- `GET /me`, `PUT /profile`, `POST /change-password` (auth)

### Questions — [`server/src/routes/questions.js`](../server/src/routes/questions.js)
- `GET /`, `/my-domain`, `/assigned`, `/usage`
- `POST /`, `/bulk`; `PUT /:id`; `DELETE /:id`, `/bulk`

### Domains — [`server/src/routes/domains.js`](../server/src/routes/domains.js)
- `GET /`; `POST /`; `DELETE /:id`

### Assessments — [`server/src/routes/assessments.js`](../server/src/routes/assessments.js)
- `GET /`, `POST /`, `GET|PUT|DELETE /:id`, `POST /bulk-delete`
- `GET|POST /:id/questions`
- `POST /:id/send-link`, `POST /:id/send-emails`

### Candidates — [`server/src/routes/candidates.js`](../server/src/routes/candidates.js)
- `POST /register` (public)
- `GET /`, `GET /assessment/:assessmentId`, `POST /` (manage_candidates)
- `GET /token/:token` (public)
- `DELETE /:id`

### Test — [`server/src/routes/test.js`](../server/src/routes/test.js) (all public)
- `GET /:token`, `POST /:token/start`, `POST /:token/response`, `POST /:token/submit`, `POST /:token/violation`, `POST /violation`

### Results — [`server/src/routes/results.js`](../server/src/routes/results.js)
- `GET /`, `/candidate/:id`, `/candidate/:id/detailed`, `/assessment/:assessmentId`

### Dashboard — `GET /dashboard/stats`
### Admin — users, roles, permissions, hierarchy, stats
### Health — `GET /health` in [`app.js`](../server/src/app.js)

**Client mapping:** [`frontend/src/lib/api.ts`](../frontend/src/lib/api.ts)

---

## 10. UI Pages & Components

| Route | Page | Key components |
|-------|------|------------------|
| `/` | [`Index.tsx`](../frontend/src/pages/Index.tsx) | Marketing |
| `/auth` | [`Auth.tsx`](../frontend/src/pages/Auth.tsx) | [`PasswordValidator.tsx`](../frontend/src/components/auth/PasswordValidator.tsx) |
| `/verify` | [`VerifyEmail.tsx`](../frontend/src/pages/VerifyEmail.tsx) | |
| `/reset-password` | [`ResetPassword.tsx`](../frontend/src/pages/ResetPassword.tsx) | |
| `/dashboard` | [`Dashboard.tsx`](../frontend/src/pages/Dashboard.tsx) | [`DashboardLayout.tsx`](../frontend/src/components/layout/DashboardLayout.tsx) |
| `/dashboard/questions` | [`Questions.tsx`](../frontend/src/pages/Questions.tsx) | Question dialogs, CSV upload |
| `/dashboard/assessments` | [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx) | [`SendLinkDialog.tsx`](../frontend/src/components/assessments/SendLinkDialog.tsx), [`ExpiryStatus.tsx`](../frontend/src/components/ExpiryStatus.tsx) |
| `/dashboard/assessments/new` | [`CreateAssessment.tsx`](../frontend/src/pages/CreateAssessment.tsx) | |
| `/dashboard/assessments/:id/results` | [`AssessmentResults.tsx`](../frontend/src/pages/AssessmentResults.tsx) | |
| `/dashboard/candidates` | [`Candidates.tsx`](../frontend/src/pages/Candidates.tsx) | [`CandidateDetailDialog.tsx`](../frontend/src/components/candidates/CandidateDetailDialog.tsx) |
| `/dashboard/domains` | [`Domains.tsx`](../frontend/src/pages/Domains.tsx) | |
| `/dashboard/admin` | [`Admin.tsx`](../frontend/src/pages/Admin.tsx) | Users, roles, hierarchy tabs |
| `/test/:token` | [`TestLanding.tsx`](../frontend/src/pages/TestLanding.tsx) | |
| `/test/:token/take` | [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx) | Security UX |
| `/test/:token/complete` | [`TestComplete.tsx`](../frontend/src/pages/TestComplete.tsx) | Static; rarely navigated |
| `*` | [`NotFound.tsx`](../frontend/src/pages/NotFound.tsx) | |

**Shell:** [`App.tsx`](../frontend/src/App.tsx) wraps `AuthProvider` + `PermissionProvider` + React Query.

---

## 11. Edge Cases (implemented behavior)

| Case | Expected behavior | Where |
|------|-------------------|-------|
| Assessment not yet available | 403 `notStarted` + `availableFrom` | [`testController.js`](../server/src/controllers/testController.js) |
| Assessment expired / past `available_until` | 410 gone | Same + [`findAssessmentByShareToken`](../server/src/models/Assessment.js) |
| Inactive assessment | Registration/test blocked | Models + controllers |
| Duplicate email registration | Return existing candidate token | [`candidateController.js`](../server/src/controllers/candidateController.js) |
| Re-open test after complete | Blocked / result returned | [`testController.js`](../server/src/controllers/testController.js) |
| Double submit | `forceCompleteAttempt` returns existing result | [`evaluateAndSaveResult`](../server/src/controllers/testController.js) |
| Expired in-progress attempt | Auto-evaluate with `submission_mode: auto` | [`processAllExpiredTests`](../server/src/controllers/testController.js) |
| Tab-switch over limit | Warning then optional auto-submit | [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx) |
| JWT invalid / 401 | Redirect to `/auth` | [`api.ts`](../frontend/src/lib/api.ts) interceptor |
| Must change password | Redirect to reset flow | [`useAuth.tsx`](../frontend/src/hooks/useAuth.tsx), [`ResetPassword.tsx`](../frontend/src/pages/ResetPassword.tsx) |
| Question used in active assessment | Usage check before delete | [`Questions.tsx`](../frontend/src/pages/Questions.tsx) → `/questions/usage` |
| Soft-deleted questions | Excluded from pools | [`021_soft_delete_questions.sql`](../server/migrations/021_soft_delete_questions.sql) |
| Insufficient questions in pool at create time | Frontend validation / partial pool | [`CreateAssessment.tsx`](../frontend/src/pages/CreateAssessment.tsx) |

---

## 12. Missing or Unclear Requirements

See [GAP_PRIORITIZATION.md](./GAP_PRIORITIZATION.md) for priority, effort, and recommended fix order.

| ID | Gap | Evidence |
|----|-----|----------|
| **GAP-01** | README promises org logo/branding settings — **no settings API or UI** | [`README.md`](../README.md) FAQ; only static `/logo.png` in pages |
| **GAP-02** | `publish_assessment` permission unused — no explicit publish/draft workflow | Seeded in [`seed_rbac.js`](../server/src/scripts/seed_rbac.js); assessments use `is_active` + `status` without publish gate |
| **GAP-03** | Per-domain pass thresholds in UI/config but **only overall** drives `passed` | [`testController.js`](../server/src/controllers/testController.js) |
| **GAP-04** | FAQ: cannot change question mix after start — **not enforced** on `PUT /assessments/:id` | README vs [`updateAssessment`](../server/src/controllers/assessmentController.js) |
| **GAP-05** | Public staff `POST /auth/register` disabled; no signup UI | [`auth.js`](../server/src/routes/auth.js) |
| **GAP-06** | No centralized `ProtectedRoute`; per-page redirect duplication | All dashboard pages |
| **GAP-07** | Frontend permission gating incomplete (e.g. create/delete assessment buttons visible without `Can`) | [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx) relies on API 403 |
| **GAP-08** | `GET /results/candidate/:id` lacks tenant check in controller | [`resultController.js`](../server/src/controllers/resultController.js) |
| **GAP-09** | Singular vs plural permission codes in DB | [`012_custom_roles.sql`](../server/migrations/012_custom_roles.sql) vs routes |
| **GAP-10** | `assignQuestions` / `getQuestions` API unused by UI | [`api.ts`](../frontend/src/lib/api.ts) |
| **GAP-11** | Staff-created candidates (`POST /candidates`) unused in UI | [`api.ts`](../frontend/src/lib/api.ts) |
| **GAP-12** | Legacy auth middleware unused | [`middleware/auth.js`](../server/src/middleware/auth.js) |
| **GAP-13** | Default API URL points to production host | [`api.ts`](../frontend/src/lib/api.ts), [`.env.example`](../frontend/.env.example) |
| **GAP-14** | `requireRole` middleware never applied | [`permissionMiddleware.js`](../server/src/rbac/permissionMiddleware.js) |
| **GAP-15** | COLLABORATOR can `create_assessments` but not `delete_assessments` — unclear product intent | [`seed_rbac.js`](../server/src/scripts/seed_rbac.js) |

---

## 13. Future Enhancements (recommended, not implemented)

| Enhancement | Rationale |
|-------------|-----------|
| Organization branding API + tenant logo | Align with README FAQ |
| Enforce assessment immutability after first attempt | Security / fairness |
| Domain-level pass rules in evaluation | Use existing `thresholds` JSON fully |
| Publish/draft workflow using `publish_assessment` | Clearer lifecycle than `is_active` alone |
| Centralized route guards + consistent `Can` usage | Reduce 403 surprises and duplicate effects |
| Proctoring dashboard (violation timeline, screenshots) | Extend `test_violations` |
| Question types beyond MCQ | Schema is MCQ-specific |
| Analytics export / webhooks | Enterprise integrations |
| Rate limiting on public test endpoints | Abuse prevention |
| Consolidate permission migration codes | Operational clarity |
| Remove or document Supabase folder | Reduce confusion |

---

## 14. Requirement-to-File Index (quick lookup)

| Requirement area | Primary files |
|------------------|---------------|
| App bootstrap | [`server/src/app.js`](../server/src/app.js), [`server/server.js`](../server/server.js), [`frontend/src/App.tsx`](../frontend/src/App.tsx) |
| All SQL schema | [`server/migrations/*.sql`](../server/migrations/) |
| Assessment lifecycle | [`assessmentController.js`](../server/src/controllers/assessmentController.js), [`Assessment.js`](../server/src/models/Assessment.js), [`CreateAssessment.tsx`](../frontend/src/pages/CreateAssessment.tsx), [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx) |
| Test lifecycle | [`testController.js`](../server/src/controllers/testController.js), [`TestAttempt.js`](../server/src/models/TestAttempt.js), [`TakeTest.tsx`](../frontend/src/pages/TakeTest.tsx), [`TestLanding.tsx`](../frontend/src/pages/TestLanding.tsx) |
| Scoring & reports | [`testController.js`](../server/src/controllers/testController.js), [`Result.js`](../server/src/models/Result.js), [`resultController.js`](../server/src/controllers/resultController.js), [`AssessmentResults.tsx`](../frontend/src/pages/AssessmentResults.tsx) |
| RBAC | [`seed_rbac.js`](../server/src/scripts/seed_rbac.js), [`permissionService.js`](../server/src/rbac/permissionService.js), [`Admin.tsx`](../frontend/src/pages/Admin.tsx) |
| Email | [`emailService.js`](../server/src/utils/emailService.js) |
| API client | [`frontend/src/lib/api.ts`](../frontend/src/lib/api.ts) |

---

*This FRD reflects **as-built** behavior from the repository, not aspirational product docs. Last synced from codebase analysis.*

# Meritex Existing Architecture Audit

**Audit Date:** 2026-12-18  
**Target Repository:** `Dekshith14/Meritex` (`c:\Users\deksh\Downloads\Asseshub`)  
**Scope:** Complete source-code inspection of frontend, backend, database migrations, authentication, RBAC, and deployment configuration. No existing application files were modified.

---

## 1. High-Level Architecture

| Layer | Technology | Hosting | Entry Point / Notes |
|---|---|---|---|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Axios | Vercel (`https://meritex.vercel.app`) | `frontend/src/App.tsx`, API client in `frontend/src/lib/api.ts` (`VITE_API_URL`) |
| **Backend** | Node.js (>=20, ESM), Express 4.18, Helmet, CORS, Morgan, `express-rate-limit` | Render (`render.yaml`, `meritex-api`) | `server/server.js` -> `server/src/app.js` |
| **Database** | PostgreSQL (via `pg` pool; Supabase Session-mode pooler in production) | Supabase | `server/migrations/001_...` through `022_...` (auto-run on startup via `runMigration()`) |
| **Auth** | Custom JWT (`jsonwebtoken`) + `bcrypt` password hashing + DB-backed RBAC | Backend (`server/src/rbac/`) | No Supabase Auth runtime dependency; Supabase is used as managed PostgreSQL |
| **Email** | Nodemailer 8 (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) | External SMTP relay | `server/src/utils/emailService.js` |

### Key Architectural Characteristics
- **Dual Route Prefixing:** `server/src/app.js` mounts every route under both `/api/<resource>` and `/<resource>` (plus `/api/question-banks` and `/question-banks` aliased to `questionRoutes`).
- **CORS Policy:** Allows requests with **no `Origin` header** (server-to-server / CLI tools), and restricts browser origins to `CORS_ORIGIN`.
- **Rate Limiting:**
  - General API: 10,000 req / 15 min in production (5,000 in dev) per IP.
  - Auth endpoints (`/api/auth/login`, `/api/auth/register`): 100 req / 15 min in production (500 in dev).
  - Test-taking (`/api/test`): 50,000 req / 15 min.
- **Startup Side Effects:** `server.js` runs `runMigration()`, `ensureRBACSeeded()`, and a 60-second interval sweeper (`processAllExpiredTests()`) to auto-submit expired candidate attempts.

---

## 2. Authentication & JWT Implementation

- **Login Flow (`POST /api/auth/login`):**
  - Accepts `{ email, password }` (also matches `employee_id` via `User.findUserByIdentifier`).
  - Verifies password with `bcrypt.compare`.
  - Requires `is_verified === true` (returns `403` with `needsVerification: true` otherwise).
  - Signs a JWT (`jwtUtil.generateToken`) containing `{ userId, tenantId, roleIds, managerId, domainId, tokenVersion }` with `JWT_EXPIRES_IN` (default `7d` in `render.yaml` and `security.js`).
- **Public Registration Disabled:** `POST /api/auth/register` is hardcoded to return `403 Public registration is disabled`. Users are provisioned by admins via `POST /api/admin/users`.
- **Request Authentication (`requireAuth` in `server/src/rbac/authMiddleware.js`):**
  - Expects `Authorization: Bearer <token>`.
  - Verifies JWT signature using `AUTH_CONFIG.JWT_SECRET`.
  - **Important:** Permissions and roles are **not** trusted from the JWT payload; `permissionService.getUserRolesAndPermissions(decoded.userId, decoded.tenantId)` queries PostgreSQL on every request.
  - Attaches `req.auth = { userId, tenantId, managerId, domainId, roles, permissions }`.
- **Missing External Agent Auth:** There are **no** API keys, personal access tokens, OAuth2 client credentials, service accounts, or scoped/revocable machine tokens.

---

## 3. Multi-Tenant RBAC & Hierarchy Scoping

### System Roles (`server/src/scripts/seed_rbac.js`)
| Role | Scope | Key Permissions |
|---|---|---|
| `SUPER_ADMIN` | Global (cross-tenant) | All 17 permissions (`invite_users`, `manage_roles`, `create_questions`, `edit_questions`, `delete_questions`, `create_assessments`, `delete_assessments`, `view_questions`, `view_reports`, `manage_candidates`, `assign_hierarchy`, `assign_roles`, `publish_assessment`, `edit_assessment_security`, `edit_assessment_scheduling`, `edit_assessment_instructions`, `bulk_delete_assessments`) |
| `ADMIN` | Single `tenant_id` | Same as `SUPER_ADMIN` except `edit_assessment_security`, `edit_assessment_scheduling`, `edit_assessment_instructions` |
| `MANAGER` | `tenant_id` + `manager_id` hierarchy | `view_reports`, `manage_candidates`, `view_questions`, `create_assessments`, `assign_hierarchy` |
| `RECRUITER` | `tenant_id` + `manager_id` hierarchy | `create_questions`, `edit_questions`, `delete_questions`, `create_assessments`, `delete_assessments`, `manage_candidates`, `view_reports`, `view_questions` |
| `COLLABORATOR` | `tenant_id` + own created items | `create_assessments`, `view_questions`, `view_reports` |

### Critical RBAC Observation in `updateAssessment` (`PUT /api/assessments/:id`)
`assessmentController.updateAssessment` enforces granular checks beyond `create_assessments`:
- Modifying `durationMinutes`, `availableFrom`, `availableUntil`, or `expiresAt` requires `edit_assessment_scheduling` (or `SUPER_ADMIN`). Note that `ADMIN`, `MANAGER`, and `RECRUITER` do **not** have `edit_assessment_scheduling` in `ROLE_MAPPINGS` by default!
- Modifying `instructions` requires `edit_assessment_instructions`.
- Modifying `securityConfig` requires `edit_assessment_security`.

---

## 4. Complete API Endpoint Inventory

All routes are also accessible without the `/api` prefix.

### 4.1 Health Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Liveness check (`{ status: 'ok', timestamp }`) |
| `GET` | `/health/db` | Public | DB readiness check (`SELECT 1`) |

### 4.2 Auth Endpoints (`/api/auth`)
| Method | Path | Auth | Permission | Request Body / Query | Response |
|---|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | - | - | `403` (disabled) |
| `POST` | `/api/auth/login` | Public | - | `{ email, password }` | `{ success, data: { user, token, forcePasswordReset } }` |
| `GET` | `/api/auth/verify` | Public | - | `?token=...` | Email verification |
| `POST` | `/api/auth/resend-verification` | Public | - | `{ email }` | Resends verification email |
| `POST` | `/api/auth/forgot-password` | Public | - | `{ email }` | Sends reset email |
| `POST` | `/api/auth/reset-password` | Public | - | `{ token, newPassword }` | Resets password |
| `GET` | `/api/auth/me` | `requireAuth` | Any auth | - | Current user profile, roles, permissions |
| `PUT` | `/api/auth/profile` | `requireAuth` | Any auth | `{ fullName, companyName }` | Updated user |
| `POST` | `/api/auth/change-password` | `requireAuth` | Any auth | `{ newPassword }` | Password updated |

### 4.3 Assessments Endpoints (`/api/assessments`)
| Method | Path | Auth | Permission | Request Params / Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/assessments` | `requireAuth` | Any auth (role-aware) | - | `{ success, data: Assessment[] }` |
| `POST` | `/api/assessments` | `requireAuth` | `create_assessments` | `{ title, description?, instructions?, durationMinutes?, questionsConfig?, thresholds?, securityConfig?, questionIds?, expiresAt?, availableFrom?, availableUntil? }` | `201 { success, data: Assessment }` |
| `GET` | `/api/assessments/:id` | `requireAuth` | Any auth (tenant-checked) | `:id` (UUID) | `{ success, data: Assessment }` |
| `PUT` | `/api/assessments/:id` | `requireAuth` | `create_assessments` + granular (`edit_assessment_scheduling` / `instructions` / `security`) | `{ title?, description?, instructions?, durationMinutes?, isActive?, status?, securityConfig?, expiresAt?, availableFrom?, availableUntil? }` | `{ success, data: Assessment }` |
| `DELETE` | `/api/assessments/:id` | `requireAuth` | `delete_assessments` | `:id` (UUID) | `{ success, message }` |
| `POST` | `/api/assessments/bulk-delete` | `requireAuth` | `delete_assessments` | `{ ids: string[] }` | `{ success, message }` |
| `GET` | `/api/assessments/:id/questions` | `requireAuth` | `view_questions` | `:id` (UUID) | `{ success, data: Question[] }` |
| `POST` | `/api/assessments/:id/questions` | `requireAuth` | `create_assessments` | `{ questionIds: string[] }` | `{ success, message }` |
| `POST` | `/api/assessments/:id/send-link` | `requireAuth` | `create_assessments` | `{ emails: string[] }` | `{ success, message }` |
| `POST` | `/api/assessments/:id/send-emails` | `requireAuth` | `create_assessments` | `{ emails: string[] }` | `{ success, message }` |

### 4.4 Questions Endpoints (`/api/questions`, `/api/question-banks`)
| Method | Path | Auth | Permission | Request Params / Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/questions` | `requireAuth` | Any auth (role-scoped) | `?domain=&domainId=&difficulty=&search=&page=1&limit=10` | `{ success, total, page, limit, data: Question[] }` |
| `GET` | `/api/questions/my-domain` | `requireAuth` | Any auth | Same as above | Same as above |
| `GET` | `/api/questions/assigned` | `requireAuth` | Any auth | Same as above | Same as above |
| `GET` | `/api/questions/usage` | `requireAuth` | Any auth | `?ids=...` | Question usage counts |
| `POST` | `/api/questions` | `requireAuth` | `create_questions` | `{ domain?, domainId?, questionText, options: string[], correctAnswer: number, difficulty? }` | `201 { success, data: Question }` |
| `POST` | `/api/questions/bulk` | `requireAuth` | `create_questions` | `{ questions: Array<{ domain?, domainId?, domainName?, questionText, options, correctAnswer, difficulty? }> }` | `201` created questions |
| `PUT` | `/api/questions/:id` | `requireAuth` | `create_questions` | Question fields | Updated question |
| `DELETE` | `/api/questions/:id` | `requireAuth` | `delete_questions` | `:id` (UUID) | Soft-deleted |
| `DELETE` | `/api/questions/bulk` | `requireAuth` | `delete_questions` | `{ ids: string[] \| 'all', domainId?, search? }` | Bulk soft-deleted |

### 4.5 Domains Endpoints (`/api/domains`)
| Method | Path | Auth | Permission | Request Body | Response |
|---|---|---|---|---|---|
| `GET` | `/api/domains` | `requireAuth` | Any auth (role-aware) | - | `{ success, data: Domain[] }` |
| `POST` | `/api/domains` | `requireAuth` | `create_questions` | `{ name }` | `201 { success, data: Domain }` |
| `DELETE` | `/api/domains/:id` | `requireAuth` | `edit_questions` | `:id` | `{ success, message }` |

### 4.6 Candidates Endpoints (`/api/candidates`)
| Method | Path | Auth | Permission | Request Body | Response |
|---|---|---|---|---|---|
| `POST` | `/api/candidates/register` | Public | - | `{ assessmentId, name, email }` | `201` (or `200` if already registered) `{ success, data: Candidate }` |
| `GET` | `/api/candidates` | `requireAuth` | `manage_candidates` | - | `{ success, data: Candidate[] }` (includes `shareToken`) |
| `GET` | `/api/candidates/assessment/:assessmentId` | `requireAuth` | `manage_candidates` | `:assessmentId` | `{ success, data: Candidate[] }` |
| `POST` | `/api/candidates` | `requireAuth` | `manage_candidates` | `{ assessmentId, name, email }` | `201 { success, data: Candidate }` |
| `GET` | `/api/candidates/token/:token` | Public | - | `:token` | `{ success, data: Candidate }` |
| `DELETE` | `/api/candidates/:id` | `requireAuth` | `manage_candidates` (+ `ADMIN`/`SUPER_ADMIN` role check in controller) | `:id` | `{ success, message }` |

### 4.7 Results Endpoints (`/api/results`)
| Method | Path | Auth | Permission | Request Params | Response |
|---|---|---|---|---|---|
| `GET` | `/api/results` | `requireAuth` | `view_reports` | - | `{ success, data: ResultSummary[] }` |
| `GET` | `/api/results/assessment/:assessmentId` | `requireAuth` | `view_reports` | `:assessmentId` | `{ success, data: ResultSummary[] }` |
| `GET` | `/api/results/candidate/:candidateId` | `requireAuth` | `view_reports` | `:candidateId` | `{ success, data: Result }` (**Note:** no tenant check in controller) |
| `GET` | `/api/results/candidate/:candidateId/detailed` | `requireAuth` | `view_reports` | `:candidateId` | `{ success, data: DetailedResponse[] }` (**Note:** no tenant check in controller) |

### 4.8 Dashboard & Admin Endpoints (`/api/dashboard`, `/api/admin`)
| Method | Path | Auth | Permission | Description |
|---|---|---|---|---|
| `GET` | `/api/dashboard/stats` | `requireAuth` | Any auth | `{ totalQuestions, totalAssessments, totalCandidates, passRate }` (role-scoped) |
| `GET` | `/api/admin/users` | `requireAuth` | `invite_users` | List tenant users |
| `POST` | `/api/admin/users` | `requireAuth` | `invite_users` | Provision user with temporary password |
| `PATCH` | `/api/admin/users/:id` | `requireAuth` | `invite_users` | Update user |
| `DELETE` | `/api/admin/users/:id` | `requireAuth` | `invite_users` | Delete user |
| `GET` | `/api/admin/stats` | `requireAuth` | Any auth | Admin counts |
| `GET` | `/api/admin/roles` | `requireAuth` | Any auth | List roles |
| `POST/PATCH/DELETE` | `/api/admin/roles` | `requireAuth` | `manage_roles` | Custom role CRUD |
| `GET` | `/api/admin/permissions` | `requireAuth` | `manage_roles` | List all permissions |
| `GET` | `/api/admin/hierarchy` | `requireAuth` | Any auth | Manager-recruiter hierarchy |
| `POST` | `/api/admin/hierarchy/assign` | `requireAuth` | `assign_hierarchy` | Assign recruiter to manager |
| `POST` | `/api/admin/hierarchy/unassign` | `requireAuth` | `assign_hierarchy` | Unassign recruiter |

### 4.9 Candidate Test-Taking Endpoints (`/api/test`)
Public routes gated by candidate `share_token`: `GET /:token`, `POST /:token/start`, `POST /:token/response`, `POST /:token/submit`, `POST /:token/violation`, `POST /violation`.

---

## 5. Relevant Database Entities

1. **`users`**: `id` (UUID), `email`, `password_hash`, `full_name`, `company_name`, `tenant_id`, `employee_id`, `manager_id`, `domain_id`, `is_verified`, `must_change_password`.
2. **`roles` / `permissions` / `role_permissions` / `user_roles`**: Multi-tenant RBAC with global system roles (`tenant_id IS NULL`) and tenant-scoped custom roles.
3. **`domains`**: `id` (UUID), `name`, `slug`, `recruiter_id`, `tenant_id`, `created_by_manager_id`, `is_active`.
4. **`questions`**: `id` (UUID), `created_by`, `tenant_id`, `domain` (varchar), `domain_id` (UUID FK), `question_text`, `options` (JSONB array of strings), `correct_answer` (integer index), `difficulty` (`easy`/`medium`/`hard`), `created_by_manager_id`, `is_deleted` (soft delete).
5. **`assessments`**: `id` (UUID), `created_by`, `tenant_id`, `created_by_role`, `created_by_manager_id`, `title` (unique per tenant), `description`, `instructions`, `duration_minutes`, `questions_config` (JSONB), `thresholds` (JSONB), `security_config` (JSONB), `share_token`, `is_active`, `status`, `expires_at`, `available_from`, `available_until`.
6. **`assessment_questions`**: Junction table (`assessment_id`, `question_id`, `question_order`).
7. **`candidates`**: `id` (UUID), `assessment_id`, `name`, `email`, `share_token`, `access_token_hash`, `status` (`pending`, etc.), `started_at`, `completed_at`.
8. **`responses`**: `candidate_id`, `question_id`, `selected_answer` (integer), `is_flagged`, `answered_at`.
9. **`results`**: `candidate_id` (unique), `overall_score`, `domain_scores` (JSONB), `passed`, `total_questions`, `attempted_questions`, `correct_answers`, `incorrect_answers`, `unanswered_questions`, `submission_mode`, `calculated_at`.
10. **`audit_logs`**: `actor_id`, `action`, `target_id`, `metadata` (JSONB), `created_at`.

---

## 6. Missing API Capabilities & Integration Limitations

1. **No Scoped/Revocable API Keys:** External agents can only authenticate via `/api/auth/login` (user email + password -> 7-day JWT) or a pre-issued user JWT. There is no `api_keys` table, key prefixing, per-key permission scoping, or key revocation endpoint.
2. **No Descriptive / Open-Ended Questions:** `questions` only supports MCQ (`options` JSONB + integer `correct_answer`). Descriptive/coding/essay questions are not supported by the schema or test runner.
3. **No Server-Side AI Question Generation:** The backend has no LLM integration; question generation must be performed by the AI agent and persisted via `POST /api/questions` or `POST /api/questions/bulk`.
4. **No Assessment-Level Statistics Endpoint:** `GET /api/dashboard/stats` returns global/role-scoped totals (`totalQuestions`, `totalAssessments`, `totalCandidates`, `passRate`). Per-assessment statistics (average score, pass rate, score distribution) must be computed client-side from `GET /api/results/assessment/:assessmentId` and `GET /api/candidates/assessment/:assessmentId`.
5. **No Server-Side Candidate Comparison or Report Export:** Comparison and strengths/weaknesses analysis must be computed by the agent/skill from `GET /api/results/assessment/:assessmentId` and `GET /api/results/candidate/:candidateId/detailed`.
6. **No Individual Candidate Email Invite:** `POST /api/assessments/:id/send-emails` sends the *assessment* `share_token` link (public self-registration link) to a list of emails. Creating a candidate record via `POST /api/candidates` generates a candidate-specific `shareToken`, but does **not** trigger an email.
7. **Granular Update Permission Gap:** `PUT /api/assessments/:id` blocks `ADMIN`, `MANAGER`, and `RECRUITER` from updating `durationMinutes` or `expiresAt` unless `edit_assessment_scheduling` is explicitly granted via a custom role.
8. **Cross-Tenant IDOR Risk on Candidate Results:** `GET /api/results/candidate/:candidateId` and `GET /api/results/candidate/:candidateId/detailed` do not filter by `req.auth.tenantId`.

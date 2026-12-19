# Required Backend Changes for Production AI Agent Integration

This document details the backend enhancements recommended in `Dekshith14/Meritex` (`server/`) to support first-class, production-grade external AI agent integrations (such as Agensi.io).

> **Note:** Per project rules, none of these changes have been applied to the existing Meritex backend. The `meritex-agent-skill` package works with the **current** JWT authentication (`POST /api/auth/login` or pre-issued `MERITEX_API_TOKEN`) and documents these gaps transparently.

---

## 1. Dedicated Scoped & Revocable API Keys (High Priority)

### Current Gap
- `requireAuth` (`server/src/rbac/authMiddleware.js`) only accepts user session JWTs signed with `JWT_SECRET` (7-day expiry, no revocation list, full user permissions).
- External agents must either hold a user's email/password or a short-lived user JWT.

### Required Changes
1. **Database Migration (`api_keys` table):**
   - Columns: `id` (UUID), `tenant_id` (UUID FK), `created_by` (UUID FK to `users`), `name` (VARCHAR), `key_prefix` (VARCHAR(12)), `key_hash` (SHA-256 or bcrypt hash), `scopes` (JSONB / `TEXT[]` permission codes), `expires_at` (TIMESTAMPTZ), `last_used_at` (TIMESTAMPTZ), `revoked_at` (TIMESTAMPTZ), `created_at` (TIMESTAMPTZ).
2. **Auth Middleware Extension (`server/src/rbac/authMiddleware.js`):**
   - Support `Authorization: Bearer mtx_live_<...>` (or `X-API-Key`).
   - Look up by `key_prefix`, verify hash in constant time, check `revoked_at IS NULL` and `expires_at > NOW()`.
   - Intersect `api_key.scopes` with the creating user's active tenant permissions (least privilege).
   - Set `req.auth = { userId, tenantId, roles, permissions, authType: 'api_key', apiKeyId }`.
3. **API Key Management Endpoints (`/api/api-keys`):**
   - `POST /api/api-keys` (requires `manage_api_keys` or `ADMIN`) — returns plaintext key **once**.
   - `GET /api/api-keys` — lists metadata (prefix, scopes, last_used_at, expires_at), never hashes.
   - `DELETE /api/api-keys/:id` — sets `revoked_at = NOW()` and logs to `audit_logs`.
4. **Audit Logging:**
   - Record `apiKeyId` in `audit_logs.metadata` for all mutating agent actions.

---

## 2. Fix Cross-Tenant IDOR on Candidate Result Endpoints (Critical Security Fix)

### Current Gap
- `GET /api/results/candidate/:candidateId` (`resultController.getResultByCandidate`) and `GET /api/results/candidate/:candidateId/detailed` (`resultController.getDetailedResult`) query by `candidateId` without verifying that the candidate's assessment belongs to `req.auth.tenantId` (or manager hierarchy).

### Required Changes
- In `resultController.js`, join `candidates -> assessments` and enforce `a.tenant_id = req.auth.tenantId` (unless `SUPER_ADMIN`) and manager/recruiter hierarchy visibility before returning data.

---

## 3. Per-Assessment Statistics Endpoint (Medium Priority)

### Current Gap
- `GET /api/dashboard/stats` only returns aggregate counts across all visible assessments.

### Required Changes
- Add `GET /api/assessments/:id/stats` returning `{ totalCandidates, completedCount, pendingCount, averageScore, passRate, highestScore, lowestScore, domainAverages }`, scoped by `tenantId` and `view_reports` permission.

---

## 4. Descriptive / Open-Ended Question Support (Low Priority / Feature Expansion)

### Current Gap
- `questions` table requires `options` (JSONB) and `correct_answer` (INTEGER).

### Required Changes
- Add `question_type VARCHAR(50) DEFAULT 'mcq'` (`mcq` | `descriptive`), make `correct_answer` nullable for descriptive items, add `rubric TEXT` / `max_score INTEGER`, and add manual/AI grading workflow on `responses`.

---

## 5. Individual Candidate Invitation Email Trigger (Low Priority)

### Current Gap
- `POST /api/candidates` creates a candidate and `shareToken` without emailing the candidate.
- `POST /api/assessments/:id/send-emails` emails the assessment's shared registration link.

### Required Changes
- Add optional `sendInvite: boolean` to `POST /api/candidates` (or `POST /api/candidates/:id/send-invite`) to email the candidate's direct `/test/:shareToken` URL.

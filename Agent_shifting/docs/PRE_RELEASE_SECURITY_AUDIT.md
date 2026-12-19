# Pre-Release Security Audit

**Audit Date:** 2026-12-18  
**Scope:** Backend candidate result endpoints (`server/src/controllers/resultController.js`), JWT authentication & RBAC, and `meritex-agent-skill/` secret hygiene.

---

## 1. Backend Vulnerability Investigated & Fixed

### Issue: Cross-Tenant IDOR on Candidate Result Endpoints
- **Affected Endpoints:**
  1. `GET /api/results/candidate/:candidateId` (`resultController.getResultByCandidate`)
  2. `GET /api/results/candidate/:candidateId/detailed` (`resultController.getDetailedResult`)
- **Root Cause:** Both handlers queried `Result.findResultByCandidateId(candidateId)` / `Result.findDetailedResponsesByCandidateId(candidateId)` directly without checking whether the candidate's assessment belonged to `req.auth.tenantId` or the user's role hierarchy.
- **Additional Finding:** `getDetailedResult` contained a leftover debug `fetch('http://127.0.0.1:7732/ingest/...')` call logging `candidateId` and response counts.
- **Fix Applied (`server/src/controllers/resultController.js`):**
  - Added `verifyCandidateResultAccess(req.auth, candidateId)` helper:
    1. Looks up `Candidate.findCandidateById(candidateId)` (`404` if missing).
    2. Verifies `Assessment.findAssessmentById(candidate.assessment_id, isSuperAdmin ? null : tenantId)` (`403` if cross-tenant).
    3. For non-`SUPER_ADMIN` / non-`ADMIN` roles (`MANAGER`, `RECRUITER`, `COLLABORATOR`), verifies `candidate.assessment_id` is in `Assessment.findAssessmentsRoleAware(...)` (`403` if outside hierarchy).
  - Removed the leftover debug `fetch(...)` call in `getDetailedResult`.
- **Verification (`server/src/controllers/resultController.test.js`):**
  - `npx jest src/controllers/resultController.test.js src/utils/shuffleUtils.test.js` -> **29/29 tests passed** (proving `403` on cross-tenant `getResultByCandidate`, `403` on cross-tenant `getDetailedResult`, `403` on missing `view_reports`, and `200` on authorized same-tenant access).

---

## 2. API Authentication Review (JWT vs. Future Scoped API Keys)

| Aspect | Current Implementation | Security Implication |
|---|---|---|
| **Expiration** | `JWT_EXPIRES_IN` defaults to `7d` (`render.yaml`, `security.js`). | Long-lived bearer token; if leaked, valid until expiry. |
| **Permission Enforcement** | `requireAuth` resolves roles & permissions from PostgreSQL on every request (`permissionService.getUserRolesAndPermissions`). | Role/permission changes take effect immediately without waiting for JWT expiry. |
| **Tenant Restrictions** | `tenantId` is embedded in JWT and enforced by controllers/models. | Isolated per tenant (now including candidate result endpoints). |
| **Token Handling** | Skill reads `MERITEX_API_TOKEN` from env (or logs in via `POST /api/auth/login`), enforces `https://` for remote hosts, and redacts `Authorization`/tokens in logs. | Prevents accidental credential leakage in logs or plaintext HTTP. |
| **Revocation Limitations** | No JWT denylist or `tokenVersion` check in `authMiddleware.js`. | Individual tokens cannot be revoked before the 7-day expiry. |

### Future Scoped API-Key Design (Not Implemented — Requires DB Migration)
- **Database (`api_keys` table):** `id` (UUID), `tenant_id` (UUID), `created_by` (UUID), `name` (VARCHAR), `key_prefix` (VARCHAR(12)), `key_hash` (SHA-256), `scopes` (`TEXT[]`), `expires_at` (TIMESTAMPTZ), `last_used_at` (TIMESTAMPTZ), `revoked_at` (TIMESTAMPTZ).
- **Security Rules:** Plaintext key (`mtx_live_<random>`) shown once at creation; `requireAuth` intersects `api_key.scopes` with the creator's live DB permissions; `revoked_at` checked on every request; `apiKeyId` recorded in `audit_logs`.

# Gap Prioritization — XeSkillz (AssessHub)

Prioritized backlog derived from [FRD.md](./FRD.md) §12. Use this to plan implementation sprints.

**Legend**

| Priority | Meaning |
|----------|---------|
| **P0** | Security or data-isolation risk; fix before production |
| **P1** | Product correctness / doc mismatch users will notice |
| **P2** | UX and maintainability; reduces support burden |
| **P3** | Cleanup, optional features, or product decisions |

| Effort | Meaning |
|--------|---------|
| **S** | &lt; 1 day |
| **M** | 1–3 days |
| **L** | &gt; 3 days |

---

## Recommended fix order

| Order | ID | Priority | Effort | Summary |
|-------|-----|----------|--------|---------|
| 1 | GAP-08 | P0 | S | Add tenant/role-aware access check on `GET /results/candidate/:id` |
| 2 | GAP-04 | P1 | S | Block `questionIds` / `questions_config` updates when any candidate has `in_progress` or `completed` |
| 3 | GAP-03 | P1 | M | Apply per-domain thresholds in `evaluateAndSaveResult` (overall + domain rules) |
| 4 | GAP-09 | P1 | S | Migration to alias/remove singular permission codes; re-seed custom roles |
| 5 | GAP-13 | P2 | S | Default `VITE_API_URL` to `http://localhost:5000/api` in `.env.example` and api fallback |
| 6 | GAP-07 | P2 | M | Wrap assessment/question actions in `Can`; hide disabled actions |
| 7 | GAP-06 | P2 | M | Add `ProtectedRoute` + permission props in `App.tsx` |
| 8 | GAP-02 | P2 | M | Wire `publish_assessment` to activate/deactivate or draft status |
| 9 | GAP-12 | P3 | S | Remove or deprecate `middleware/auth.js` |
| 10 | GAP-14 | P3 | S | Use `requireRole` on admin-only routes or delete unused export |
| 11 | GAP-15 | P3 | S | Product decision: document COLLABORATOR matrix or adjust `seed_rbac.js` |
| 12 | GAP-05 | P3 | — | Intentional: keep invite-only onboarding unless product opens self-serve |
| 13 | GAP-10 | P3 | M | Use assign/get questions APIs in edit flow OR document as internal-only |
| 14 | GAP-11 | P3 | M | Add “Invite candidate” UI using `POST /candidates` |
| 15 | GAP-01 | P3 | L | Tenant branding settings (API + Admin UI + README alignment) |

---

## Detail by gap

### GAP-08 — Result API tenant isolation (P0)

| Field | Value |
|-------|-------|
| **Risk** | Authenticated user with `view_reports` could read another tenant’s result by candidate UUID |
| **Fix** | Mirror `getResultsByAssessment`: resolve candidate → assessment → tenant/hierarchy check |
| **Files** | [`server/src/controllers/resultController.js`](../server/src/controllers/resultController.js), [`server/src/models/Result.js`](../server/src/models/Result.js) |

### GAP-04 — Assessment immutability after attempts (P1)

| Field | Value |
|-------|-------|
| **Risk** | Question mix can change mid-campaign; unfair to in-flight candidates |
| **Fix** | In `updateAssessment` / `assignQuestions`, reject changes to `questionIds` if `EXISTS (candidates WHERE status IN ('in_progress','completed'))` |
| **Files** | [`assessmentController.js`](../server/src/controllers/assessmentController.js), [`Assessment.js`](../server/src/models/Assessment.js) |
| **Docs** | Update [`README.md`](../README.md) FAQ once enforced |

### GAP-03 — Domain pass thresholds (P1)

| Field | Value |
|-------|-------|
| **Risk** | UI collects per-domain thresholds; `passed` ignores them |
| **Fix** | `passed = overall >= thresholds.overall AND each domain >= thresholds[domainKey]` (define fail-if-any-domain-fails vs overall-only in product spec) |
| **Files** | [`testController.js`](../server/src/controllers/testController.js), [`CreateAssessment.tsx`](../frontend/src/pages/CreateAssessment.tsx), results display |

### GAP-09 — Permission code drift (P1)

| Field | Value |
|-------|-------|
| **Risk** | Custom roles created from migration 012 may lack effective permissions |
| **Fix** | One-time migration mapping singular → plural; document canonical codes in FRD |
| **Files** | New migration under [`server/migrations/`](../server/migrations/), [`seed_rbac.js`](../server/src/scripts/seed_rbac.js) |

### GAP-13 — Dev API URL defaults (P2)

| Field | Value |
|-------|-------|
| **Risk** | Local dev hits production API by mistake |
| **Fix** | `import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api'`; align [`.env.example`](../frontend/.env.example) |
| **Files** | [`frontend/src/lib/api.ts`](../frontend/src/lib/api.ts) |

### GAP-07 — Frontend permission gating (P2)

| Field | Value |
|-------|-------|
| **Risk** | Users see actions that 403; poor UX |
| **Fix** | `Can permission="create_assessments"` around create/edit; `delete_assessments` for delete |
| **Files** | [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx), [`Questions.tsx`](../frontend/src/pages/Questions.tsx), [`CreateAssessment.tsx`](../frontend/src/pages/CreateAssessment.tsx) |

### GAP-06 — Centralized route guards (P2)

| Field | Value |
|-------|-------|
| **Risk** | Duplicated `useEffect` redirects; easy to miss on new pages |
| **Fix** | `ProtectedRoute` with `requireAuth` + optional `permission` prop |
| **Files** | New `frontend/src/components/auth/ProtectedRoute.tsx`, [`App.tsx`](../frontend/src/App.tsx) |

### GAP-02 — Publish workflow (P2)

| Field | Value |
|-------|-------|
| **Risk** | `publish_assessment` permission is meaningless |
| **Fix** | `requirePermission('publish_assessment')` on PATCH that sets `is_active`/`status`; draft state before publish |
| **Files** | [`assessments.js`](../server/src/routes/assessments.js), [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx) |

### GAP-12 / GAP-14 — Dead code (P3)

| Field | Value |
|-------|-------|
| **Fix** | Remove legacy [`auth.js`](../server/src/middleware/auth.js) middleware; apply or remove `requireRole` |
| **Files** | [`permissionMiddleware.js`](../server/src/rbac/permissionMiddleware.js) |

### GAP-15 — COLLABORATOR role matrix (P3)

| Field | Value |
|-------|-------|
| **Decision needed** | Should collaborators create assessments without delete? |
| **Fix** | Document in FRD §2 or add `delete_assessments` to collaborator custom template |
| **Files** | [`seed_rbac.js`](../server/src/scripts/seed_rbac.js), [`FRD.md`](./FRD.md) |

### GAP-05 — Public staff registration (P3)

| Field | Value |
|-------|-------|
| **Status** | Likely **by design** (invite-only tenants) |
| **Action** | Clarify in README; no code change unless opening self-serve signup |

### GAP-10 / GAP-11 — Unused APIs (P3)

| Field | Value |
|-------|-------|
| **Options** | (A) Build UI for staff-invite candidates and post-create question edit; (B) Mark `@internal` in OpenAPI/docs and leave UI as-is |
| **Files** | [`api.ts`](../frontend/src/lib/api.ts), [`Candidates.tsx`](../frontend/src/pages/Candidates.tsx), [`Assessments.tsx`](../frontend/src/pages/Assessments.tsx) |

### GAP-01 — Organization branding (P3)

| Field | Value |
|-------|-------|
| **Scope** | `tenants.logo_url`, upload endpoint, Admin settings tab, email templates |
| **Effort** | L — cross-cutting |
| **Files** | New migration, admin routes, [`Admin.tsx`](../frontend/src/pages/Admin.tsx), [`emailService.js`](../server/src/utils/emailService.js) |

---

## Sprint suggestions

### Sprint A — Security & fairness (1 week)

- GAP-08, GAP-04, GAP-09

### Sprint B — Scoring & UX (1 week)

- GAP-03, GAP-13, GAP-07, GAP-06

### Sprint C — Product polish (2 weeks)

- GAP-02, GAP-10, GAP-11, GAP-01 (partial: logo URL only)

### Backlog / hygiene

- GAP-12, GAP-14, GAP-15, GAP-05 (documentation only)

---

## Mapping to FRD future enhancements

| FRD §13 enhancement | Related gaps |
|---------------------|--------------|
| Organization branding | GAP-01 |
| Assessment immutability | GAP-04 |
| Domain-level pass rules | GAP-03 |
| Publish/draft workflow | GAP-02 |
| Centralized route guards | GAP-06, GAP-07 |
| Consolidate permission codes | GAP-09 |
| Rate limiting on test endpoints | *(new — not in GAP list)* |
| Remove/document Supabase | *(new — not in GAP list)* |

---

*Update this document when gaps are closed; reference PR/issue IDs in commit messages.*

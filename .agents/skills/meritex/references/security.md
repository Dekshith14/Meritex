# Security Guidelines for Meritex AI Agents

1. **Least-Privilege Accounts:** Configure `MERITEX_API_TOKEN` using a `RECRUITER`, `MANAGER`, or `ADMIN` account—never `SUPER_ADMIN`.
2. **No Credential Leakage:**
   - `MeritexClient` automatically redacts `Authorization`, `token`, `password`, `secret`, `shareToken`, and `api_key` in error details and logs.
   - Never print `.env` contents or raw JWTs in agent responses.
3. **Transport Security:** `validateBaseUrl()` enforces `https://` for all non-localhost hosts.
4. **Multi-Tenant Isolation:**
   - Meritex enforces `tenant_id` and `manager_id` scoping on assessments, questions, candidates, and assessment-level results.
   - **Known Backend Gap:** `GET /api/results/candidate/:candidateId` and `/detailed` do not verify `tenantId` in the current backend controller. Always pass `--assessment-id` to `fetch-results.js` when querying a specific candidate so the client verifies assessment visibility first.
5. **No RBAC Bypass:** If the API returns `403 Forbidden`, report the missing permission (`create_assessments`, `view_reports`, `edit_assessment_scheduling`, etc.) to the user and stop.

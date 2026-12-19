# Integration Testing Guide (Non-Production)

> **Warning:** Never run destructive integration tests against production (`https://meritex.vercel.app` or the production Render API). Always test against a local Meritex server (`http://localhost:5000/api`) with a disposable PostgreSQL database or a dedicated staging environment.

## 1. Automated Unit & Mocked Workflow Tests (Safe, Offline)
```bash
cd meritex-agent-skill
npm test
```
Runs 17 tests covering connectivity, 401/403/429 handling, timeouts, secret redaction, cross-tenant checks, dry-run validation, MCQ import, candidate invitations, and report generation using mocked `fetch` responses.

## 2. Live Local Integration Verification
1. Start the local Meritex backend (`cd server && npm run dev`) against a local PostgreSQL instance.
2. Obtain a JWT for a test **Recruiter** or **Manager** user (not `SUPER_ADMIN`):
   ```bash
   curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"recruiter@local.test","password":"<TEST_PASSWORD>"}'
   ```
3. Export environment variables in your shell:
   ```powershell
   $env:MERITEX_API_BASE_URL="http://localhost:5000/api"
   $env:MERITEX_API_TOKEN="<JWT_FROM_STEP_2>"
   ```
4. Run non-destructive read & dry-run checks:
   ```bash
   node scripts/list-assessments.js --stats
   node scripts/create-assessment.js --dry-run --title "Integration Test Assessment" --duration 30 --questions-config '{"java":10}'
   ```
5. Optionally test live creation and cleanup in your local dev database.

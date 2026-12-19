# Meritex API Reference (Verified Endpoints)

All endpoints are mounted under `/api/<resource>` (and aliased at `/<resource>`).

## Health
- `GET /health` — Public liveness check.
- `GET /health/db` — Public database readiness check.

## Authentication
- `POST /api/auth/login` — Body: `{ email, password }`. Returns `{ success, data: { user, token, forcePasswordReset } }`.
- `GET /api/auth/me` — Auth required. Returns current user, `roles`, `permissions`, `tenantId`.

## Assessments
- `GET /api/assessments` — Auth required (role-aware). Lists visible assessments.
- `POST /api/assessments` — Permission: `create_assessments`. Body: `{ title, description?, instructions?, durationMinutes?, questionsConfig?, thresholds?, securityConfig?, questionIds?, expiresAt?, availableFrom?, availableUntil? }`.
- `GET /api/assessments/:id` — Auth required (tenant-checked).
- `PUT /api/assessments/:id` — Permission: `create_assessments` (+ `edit_assessment_scheduling`, `edit_assessment_instructions`, or `edit_assessment_security` if modifying those fields).
- `DELETE /api/assessments/:id` — Permission: `delete_assessments`.
- `GET /api/assessments/:id/questions` — Permission: `view_questions`.
- `POST /api/assessments/:id/questions` — Permission: `create_assessments`. Body: `{ questionIds: string[] }`.
- `POST /api/assessments/:id/send-emails` — Permission: `create_assessments`. Body: `{ emails: string[] }`. Sends assessment registration link.

## Questions & Domains
- `GET /api/domains` — Auth required.
- `POST /api/domains` — Permission: `create_questions`. Body: `{ name }`.
- `GET /api/questions` — Auth required. Query: `domain`, `domainId`, `difficulty`, `search`, `page`, `limit`.
- `POST /api/questions` — Permission: `create_questions`. Body: `{ domain?, domainId?, questionText, options: string[], correctAnswer: number, difficulty? }`.
- `POST /api/questions/bulk` — Permission: `create_questions`. Body: `{ questions: Array<...> }` (supports `domainName` auto-creation).

## Candidates
- `GET /api/candidates` — Permission: `manage_candidates`.
- `GET /api/candidates/assessment/:assessmentId` — Permission: `manage_candidates`.
- `POST /api/candidates` — Permission: `manage_candidates`. Body: `{ assessmentId, name, email }`.
- `DELETE /api/candidates/:id` — Permission: `manage_candidates` + `ADMIN` or `SUPER_ADMIN`.

## Results & Dashboard
- `GET /api/results` — Permission: `view_reports`.
- `GET /api/results/assessment/:assessmentId` — Permission: `view_reports`.
- `GET /api/results/candidate/:candidateId` — Permission: `view_reports`.
- `GET /api/results/candidate/:candidateId/detailed` — Permission: `view_reports`.
- `GET /api/dashboard/stats` — Auth required. Returns `{ totalQuestions, totalAssessments, totalCandidates, passRate }`.

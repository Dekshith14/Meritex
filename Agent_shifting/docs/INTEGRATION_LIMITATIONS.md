# Integration Limitations

1. **No Scoped/Revocable Machine API Keys:** Meritex currently authenticates external callers using 7-day user JWTs (`POST /api/auth/login`). Tokens cannot be individually revoked or scoped to a subset of the user's permissions without backend changes.
2. **MCQ-Only Question Bank:** Meritex's `questions` table and test runner only support multiple-choice questions (`options` + integer `correctAnswer`). Descriptive, essay, and live-coding questions are unsupported.
3. **No Per-Assessment Statistics Endpoint:** Assessment-level metrics (average score, pass rate, domain averages) are computed by `fetch-results.js` from `GET /api/results/assessment/:assessmentId`.
4. **Granular Update Permissions:** `PUT /api/assessments/:id` requires `edit_assessment_scheduling`, `edit_assessment_instructions`, or `edit_assessment_security` to update those respective fields; standard `ADMIN`, `MANAGER`, and `RECRUITER` roles do not have these permissions by default.
5. **Candidate Email vs. Candidate Record Creation:** `POST /api/candidates` creates a candidate `shareToken` without sending an email; `POST /api/assessments/:id/send-emails` sends the assessment's shared registration link.
6. **Backend Candidate Result Tenant Gap:** `GET /api/results/candidate/:candidateId` does not filter by `tenantId` in the current backend controller. `fetch-results.js` mitigates this when `--assessment-id` is supplied by checking `GET /api/assessments/:assessmentId` first.

# Candidate Management & Invitations

## Supported Operations (Requires `manage_candidates` or `create_assessments`)
1. **Register a Candidate (`POST /api/candidates`):**
   - Requires `{ assessmentId, name, email }`.
   - Generates a candidate record with `status: 'pending'` and a unique `shareToken` (`/test/<shareToken>`).
   - **Important:** Creating a candidate record does **not** automatically send an email.
2. **Send Assessment Link Emails (`POST /api/assessments/:id/send-emails`):**
   - Requires `create_assessments` permission and `{ emails: string[] }`.
   - Emails the assessment's shared registration link (`/test/<assessment.shareToken>`) via Meritex's SMTP service.
3. **Check Invitation / Completion Status (`GET /api/candidates` or `GET /api/candidates/assessment/:id`):**
   - Returns candidate statuses (`pending`, `in_progress`, `completed`), `startedAt`, and `completedAt`.

## Privacy Rules
- Never expose `shareToken` or candidate email addresses unnecessarily in broad summaries.
- Never reuse a candidate's `shareToken` as a recruiter API credential.
- Only `ADMIN` or `SUPER_ADMIN` can delete candidates (`DELETE /api/candidates/:id`).

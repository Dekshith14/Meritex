# Assessment & Question Workflows

## 1. Planning vs. Creating an Assessment
- **Planning (`--dry-run`):** Use `create-assessment.js --dry-run` to validate `title`, `durationMinutes` (5–480), `questionsConfig`, and `thresholds` (0–100) without mutating Meritex.
- **Live Creation:** Run `create-assessment.js` without `--dry-run`. Meritex enforces **unique assessment titles per tenant** and assigns `status = 'active'` and a unique `shareToken`.

## 2. Difficulty Levels & Question Bank
- Meritex supports **Multiple-Choice Questions (MCQs)** only (`options: string[]`, `correctAnswer: number` 0-based index).
- Difficulty values: `easy`, `medium`, `hard`.
- **Descriptive / Essay / Coding questions are NOT supported** by the Meritex backend. If requested, inform the user clearly instead of fabricating support.
- Use `generate-questions.js` without `--save` to validate drafted MCQs locally, and with `--save` to persist via `POST /api/questions/bulk`. Pass `--assessment-id <uuid>` to link the newly created questions to an assessment.

## 3. Granular Update Restrictions
When updating an existing assessment (`PUT /api/assessments/:id`):
- Updating `durationMinutes`, `availableFrom`, `availableUntil`, or `expiresAt` requires `edit_assessment_scheduling`.
- Updating `instructions` requires `edit_assessment_instructions`.
- Updating `securityConfig` requires `edit_assessment_security`.
Standard `ADMIN`, `MANAGER`, and `RECRUITER` roles do not have these three permissions by default; set these fields during initial `POST /api/assessments` creation whenever possible.

# Results, Scoring, & Recruitment Reporting

## Supported Endpoints (Requires `view_reports`)
- `GET /api/results` — All completed results for assessments visible to the user's role/hierarchy.
- `GET /api/results/assessment/:assessmentId` — Completed results for a specific assessment (tenant-verified).
- `GET /api/results/candidate/:candidateId` — Single candidate summary scorecard.
- `GET /api/results/candidate/:candidateId/detailed` — Question-by-question responses (`questionText`, `options`, `correctAnswer`, `selectedAnswer`, `domain`, `difficulty`).

## Reporting Rules
1. **Never Invent Scores:** If `results` is empty, report `0` completed candidates and `null` averages.
2. **Separate Fact from Recommendation:**
   - `systemStatistics` and `systemScores` come strictly from Meritex (`overallScore`, `domainScores`, `passed`, `tabSwitchCount`).
   - `aiGeneratedRecommendations` are explicitly labeled as advisory AI insights.
3. **Candidate-Facing Confidentiality:** Never share `correctAnswer` or detailed answer keys with candidates.

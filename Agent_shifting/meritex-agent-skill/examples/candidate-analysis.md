# Example: Candidate Comparison & Skill-Gap Report

**User Prompts:**
> "Compare the performance of candidates who completed the Java assessment."
> "Generate a report showing candidate strengths and weaknesses."

## Step 1: List Assessments to Find the Target ID
```bash
node scripts/list-assessments.js --search "Java"
```

## Step 2: Generate Structured Report
```bash
node scripts/generate-report.js --assessment-id "<ASSESSMENT_ID>" --threshold 65
```

## Expected Output Structure
- `systemStatistics`: Real cohort metrics (`totalCompleted`, `passedCount`, `passRatePercent`, `averageScore`, `domainAverages`).
- `candidateRankings`: Ranked list with `systemScores` (`overallScore`, `passed`, `domainScores`, `tabSwitchCount`) and `analysis` (`strengths`, `weaknesses`).
- `aiGeneratedRecommendations`: Clearly separated advisory observations.

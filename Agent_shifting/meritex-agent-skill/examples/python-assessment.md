# Example: Python Assessment & Candidate Invitations

**User Prompt:**
> "Create a Python assessment for 20 candidates."

## Step 1: Create the Assessment
```bash
node scripts/create-assessment.js --json '{
  "title": "Python Backend Engineer Assessment",
  "description": "Evaluates Python 3 fundamentals, data structures, and async programming.",
  "durationMinutes": 45,
  "questionsConfig": { "python": 20 },
  "thresholds": { "overall": 60 }
}'
```

## Step 2: Register Candidates & Send Invitation Emails
Once the recruiter provides the candidate list (or emails):
```bash
node scripts/invite-candidates.js \
  --assessment-id "<ASSESSMENT_ID>" \
  --candidates '[{"name":"Alice Chen","email":"alice@example.com"},{"name":"Bob Patel","email":"bob@example.com"}]' \
  --send-emails "alice@example.com,bob@example.com"
```

## Step 3: Check Invitation Status
```bash
node scripts/invite-candidates.js --assessment-id "<ASSESSMENT_ID>" --list
```

# Meritex AI Recruitment Assistant (`meritex-agent-skill`)

A portable, zero-dependency, Agensi.io-compatible AI Agent Skill for interacting with the **Meritex** assessment platform.

## Features
- **Zero external runtime dependencies** (Node.js 20+ native `fetch` and `node:test`).
- **Assessment Management:** Validate configurations (`--dry-run`), create assessments, list/filter assessments, and inspect assessment questions.
- **Question Management:** Validate and bulk-import MCQ questions (`easy`, `medium`, `hard`) into Meritex domains and assessments. Explicitly reports unsupported types (e.g., descriptive questions).
- **Candidate Management:** Register candidates, list invitation statuses, and trigger assessment invitation emails.
- **Results & Recruitment Intelligence:** Fetch real-time results, compute cohort statistics, rank candidates, and generate skill-gap reports separating system-generated scores from AI recommendations.
- **Security-First:** Secret-redacting logger, HTTPS enforcement for remote hosts, strict RBAC respect, and no hardcoded credentials.

## Quick Start

```bash
# 1. Configure environment
cp .env.example .env
# Edit .env with MERITEX_API_BASE_URL and MERITEX_API_TOKEN

# 2. Run automated tests (uses mocked HTTP responses)
npm test

# 3. Validate SKILL.md frontmatter
npm run validate:skill
```

## CLI Usage Examples

```bash
# Dry-run assessment planning (offline)
node scripts/create-assessment.js --dry-run --title "Java Backend Assessment" --duration 60 --questions-config '{"java":30}'

# List completed assessments
node scripts/list-assessments.js --status completed

# Generate recruitment report for an assessment
node scripts/generate-report.js --assessment-id <ASSESSMENT_UUID> --threshold 60
```

## Portability & Backend Requirements
- **Offline / Independent:** Assessment configuration validation (`--dry-run`), MCQ payload validation, and report formatting logic work without a live Meritex server.
- **Requires Meritex API:** Persisting assessments, importing questions, inviting candidates, and fetching live results require a reachable Meritex backend (`MERITEX_API_BASE_URL`) and valid user JWT (`MERITEX_API_TOKEN` or `MERITEX_EMAIL`/`MERITEX_PASSWORD`).

See `references/` for full API, authentication, workflow, and security documentation.

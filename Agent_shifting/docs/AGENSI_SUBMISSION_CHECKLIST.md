# Agensi.io Submission Checklist (`meritex-agent-skill`)

Reference: https://www.agensi.io/sell and https://www.agensi.io/docs/creator-quickstart

## Package Verification
- [x] **Valid `SKILL.md` with YAML frontmatter:** `name`, `description`, `version`, `license`, `compatibility`, `metadata` verified.
- [x] **Clear skill description & intent routing:** Distinguishes dry-run config generation, live assessment creation, MCQ drafting, bulk question import, and result analysis.
- [x] **Executable scripts:** All 7 scripts in `scripts/` use Node.js 20+ ESM with zero external runtime dependencies.
- [x] **Documentation & examples:** 6 guides in `references/` and 3 end-to-end examples in `examples/`.
- [x] **No hardcoded secrets:** Verified no JWTs, passwords, database URLs, or Supabase keys in `meritex-agent-skill/`.
- [x] **No unnecessary dependencies:** `dependencies` is empty; uses native `fetch` and `node:test`.
- [x] **No fabricated API capabilities:** Descriptive questions and server-side AI generation are explicitly reported as unsupported.
- [x] **Automated tests pass:** 17/17 tests passing via `npm test` using mocked HTTP responses (no production URLs in tests).
- [x] **ZIP-ready package:** `meritex-agent-skill.zip` excludes `.env`, `node_modules`, and temporary files.
- [x] **Existing Meritex app unchanged:** Verified via `git status` on the main repository.

## Portability Notes for Agensi Reviewers
- **Offline / Independent Capabilities:** Assessment configuration validation (`--dry-run`), MCQ schema validation, and report structure generation work without a live Meritex server.
- **External API Capabilities:** Persisting assessments, importing questions, registering/inviting candidates, and fetching live results require the user to configure `MERITEX_API_BASE_URL` and `MERITEX_API_TOKEN` (or `MERITEX_EMAIL` / `MERITEX_PASSWORD`).

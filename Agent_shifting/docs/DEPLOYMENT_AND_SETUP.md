# Deployment, Setup, and Repository Extraction Guide

## 1. Standalone Setup (`meritex-agent-skill/`)
1. Copy `meritex-agent-skill/` to your target environment (or extract `meritex-agent-skill.zip`).
2. Ensure **Node.js >= 20.0.0** is installed (`node -v`). No `npm install` is required because the package has zero external dependencies.
3. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Set:
   - `MERITEX_API_BASE_URL`: Your Meritex backend API URL (e.g., `http://localhost:5000/api` for local dev, or `https://<your-render-service>.onrender.com/api` for deployed backend).
   - `MERITEX_API_TOKEN`: A JWT obtained from `POST /api/auth/login` using a non-Super-Admin recruiter/manager account.
4. Verify installation:
   ```bash
   npm test
   npm run validate:skill
   ```

## 2. Extracting into a Separate GitHub Repository
Because `meritex-agent-skill/` was built in isolation inside `Agent_shifting/meritex-agent-skill/`:
```bash
cp -r Agent_shifting/meritex-agent-skill ../meritex-agent-skill-repo
cd ../meritex-agent-skill-repo
git init
git add .
git commit -m "Initial commit: Meritex AI Recruitment Assistant skill"
```
No workspace-relative imports or parent repository files are referenced by `meritex-agent-skill/`.

# Meritex Authentication Guide

## How Meritex Authenticates API Requests
Meritex uses **JWT Bearer tokens** (`Authorization: Bearer <token>`) verified by `requireAuth` (`server/src/rbac/authMiddleware.js`).
- Tokens are signed with `JWT_SECRET` (default TTL: `7d`).
- On every request, Meritex resolves the user's **roles** and **permissions** live from PostgreSQL (`user_roles`, `roles`, `role_permissions`, `permissions`), scoped by `tenantId`.

## Configuring `meritex-agent-skill`

### Option A: Pre-Issued User JWT (Recommended)
1. Obtain a JWT for a dedicated non-Super-Admin recruiter or manager account via `POST /api/auth/login`.
2. Set in your environment:
   ```bash
   MERITEX_API_BASE_URL=https://your-meritex-backend.example.com/api
   MERITEX_API_TOKEN=<your_jwt_token>
   ```

### Option B: Login Credentials in Environment
If `MERITEX_API_TOKEN` is omitted, `MeritexClient.fromEnv()` will call `POST /api/auth/login` using:
- `MERITEX_EMAIL`
- `MERITEX_PASSWORD`

Note: `POST /api/auth/login` is rate-limited (100 requests / 15 minutes in production). Always reuse the token across calls within a session rather than logging in per request.

## Current Limitation
Meritex does not yet support scoped, revocable machine API keys (`mtx_live_...`). See `docs/REQUIRED_BACKEND_CHANGES.md` for the recommended API key architecture.

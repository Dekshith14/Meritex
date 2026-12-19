<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="frontend/public/brand/meritex-soft-mint-color-on-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="frontend/public/brand/meritex-soft-mint-dark-on-color.svg" />
    <img alt="Meritex" src="frontend/public/brand/meritex-soft-mint-dark-on-color.svg" height="44" />
  </picture>

  <h3>Enterprise Talent &amp; Skills Assessment Platform</h3>
  <p>
    Structured domain evaluation, zero-plugin browser exam integrity, automated grading, and role-scoped hiring analytics.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite%205-101B17?style=flat-square&labelColor=B9F5D0" alt="Frontend React 18 and Vite 5" />
    <img src="https://img.shields.io/badge/UI-Tailwind%20%2B%20shadcn%2Fui-101B17?style=flat-square&labelColor=B9F5D0" alt="Tailwind and shadcn/ui" />
    <img src="https://img.shields.io/badge/Backend-Node.js%2020%20%2B%20Express-101B17?style=flat-square&labelColor=B9F5D0" alt="Backend Node.js and Express" />
    <img src="https://img.shields.io/badge/Database-PostgreSQL%20%2F%20Supabase-101B17?style=flat-square&labelColor=B9F5D0" alt="PostgreSQL and Supabase" />
  </p>

  <p>
    <a href="#product-demo">Demo</a> •
    <a href="#system-architecture">Architecture</a> •
    <a href="#assessment-lifecycle">Workflow</a> •
    <a href="#local-development">Quick Start</a> •
    <a href="DEPLOYMENT.md">Deployment Guide</a> •
    <a href="docs/FRD.md">FRD</a>
  </p>
</div>

---

## Product Demo

<div align="center">
  <a href="docs/assets/meritex-product-demo.mp4" title="Watch full 1080p MP4 product video with audio">
    <img src="docs/assets/meritex-product-demo.gif" alt="Meritex Product Walkthrough — Workspace Overview, dMAT Question Bank, Browser Exam Integrity, Scorecards, and RBAC" width="100%" />
  </a>
  <p>
    <sub>
      25s product walkthrough (with soundtrack &amp; UI audio in MP4) ·
      <a href="docs/assets/meritex-product-demo.mp4">Download / Watch 1080p MP4 (with audio)</a> •
      <a href="https://meritex.vercel.app">Live App</a>
    </sub>
  </p>
</div>

---

## Overview

**Meritex** enables hiring teams, managers, and recruiters to build domain-balanced skill assessments, dispatch secure tokenized candidate invitations, enforce browser-level integrity controls, and inspect automated scorecards without desktop plugins.

| Capability | Details |
| :--- | :--- |
| **Question Bank & Domains** | Built-in tracks (`Behavioral`, `Arithmetic`, `Logical`, `Quantitative`), dMAT visual items, custom organization domains, and bulk CSV import. |
| **Blueprint & Thresholds** | Per-domain Easy / Medium / Hard difficulty splits, 1–180 minute timers, scheduled availability windows, and dual-level (overall + per-domain) passing thresholds. |
| **Browser Exam Integrity** | Fullscreen enforcement, tab-switch warning caps with optional auto-submit, copy/paste and right-click lock, print-screen guards, and window-resize logging. |
| **Randomization & Anti-Leak** | Cryptographic per-candidate question & option shuffling (`shuffleUtils`) where answer keys never leave the server during active tests. |
| **Scorecards & Exports** | Instant pass/fail grading, question-by-question audit trails, and one-click **PDF** (`html2pdf.js`) and **Excel (`.xlsx`)** exports. |
| **Multi-Tier RBAC** | Tenant-scoped permissions with `SUPER_ADMIN`, `ADMIN`, `MANAGER`, `RECRUITER`, `COLLABORATOR`, custom roles, and manager-to-recruiter hierarchy. |

---

## System Architecture

Meritex runs as a decoupled SPA + REST API with a dual-environment PostgreSQL layer (Local PostgreSQL in development, Supabase Session Pooler in production):

```mermaid
flowchart LR
    User["Recruiter / Admin / Candidate"] -->|HTTPS| CDN["Vercel Static Edge (React + Vite SPA)"]
    CDN -->|"/api/* REST + JWT"| API["Render Web Service (Node 20 + Express)"]

    subgraph Backend["Backend Services (server/)"]
        API --> Auth["RBAC & JWT Auth Middleware"]
        API --> Routes["Express Route Controllers"]
        Sweeper["60s Expiry Sweeper (setInterval)"] --> Routes
        Routes --> Mailer["Nodemailer (SMTP Port 587)"]
    end

    Mailer -->|Invites / Verification / Resets| Inbox["Candidate & Team Email"]

    Routes --> Pool["pg Connection Pool (database.js)"]
    Pool -->|"Local Dev (DB_HOST)"| LocalPG[("Local PostgreSQL")]
    Pool -->|"Production (DATABASE_URL + SSL)"| SupaPG[("Supabase PostgreSQL Session Pooler")]
```

---

## Assessment Lifecycle

End-to-end flow from test configuration through randomized delivery and server-side grading:

```mermaid
sequenceDiagram
    actor R as Recruiter
    participant UI as Meritex Dashboard
    participant API as Express API
    participant DB as PostgreSQL
    actor C as Candidate

    R->>UI: Configure domains, difficulty mix, thresholds & integrity rules
    UI->>API: POST /api/assessments
    API->>DB: Save assessment & security_config
    R->>UI: Invite candidate email(s)
    UI->>API: POST /api/candidates/invite
    API->>DB: Create candidate + unique share_token
    API-->>C: Email link (/test/:token)

    C->>API: Start attempt (/api/test/:token/start)
    API->>DB: Create test_attempt + crypto-shuffled question/option order
    API-->>C: Return sanitized questions (no correct_answer)

    loop During Timed Session
        C->>API: Save answers & integrity events (tab switches / resize / fullscreen)
    end

    alt Candidate submits or timer / violation limit triggers
        C->>API: POST /api/test/:token/submit (or 60s sweeper closes expired attempt)
        API->>DB: Resolve shuffled indices, compute domain scores & pass/fail
        API-->>R: Instant scorecard + PDF / XLSX export
    end
```

---

## Role-Based Access Control

| Role | Scope | Core Responsibilities |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | Global | Full platform visibility, system settings, and multi-tenant management |
| `ADMIN` | Tenant | User onboarding, custom role builder, manager-recruiter hierarchy, full tenant access |
| `MANAGER` | Team | Oversee assigned recruiters, review cohort reports, create assessments |
| `RECRUITER` | Creator | Manage question banks, configure assessments, invite candidates, view reports |
| `COLLABORATOR` | Restricted | View-only report access and limited assessment collaboration |

---

## Repository Structure

```text
Asseshub/
├── frontend/                   # React 18 + TypeScript + Tailwind + shadcn/ui (Vercel)
│   ├── public/brand/           # Official Meritex SVG brand marks & app icons
│   ├── src/
│   │   ├── auth/               # Permission context & RBAC guards
│   │   ├── components/         # Landing studio, dashboard layout, question visualizers, shadcn/ui
│   │   ├── hooks/              # Auth, theme (light/dark), toast, responsive hooks
│   │   ├── lib/                # Axios API client (VITE_API_URL) & utilities
│   │   └── pages/              # Public landing, auth, dashboard, test runner, results
│   └── vercel.json             # SPA fallback rewrites & immutable asset caching
├── server/                     # Node.js ESM + Express + pg backend (Render)
│   ├── migrations/             # 23 ordered SQL migrations (001 through 022)
│   ├── src/
│   │   ├── config/             # Dual-mode pg Pool (database.js) & security constants
│   │   ├── controllers/        # Auth, assessments, questions, candidates, test, results, admin
│   │   ├── models/             # PostgreSQL query models
│   │   ├── rbac/               # JWT verification, permission middleware & service
│   │   ├── routes/             # REST endpoints (/api/* + /health + /health/db)
│   │   ├── scripts/            # Auto-migrator, RBAC seeder, SuperAdmin CLI, expired-attempt sweeper
│   │   └── utils/              # Nodemailer templates, password hashing, crypto shuffle & tests
│   └── server.js               # Startup sequence: migrate -> ensureRBACSeeded -> HTTP + 60s sweeper
├── docs/                       # Product requirements (FRD.md), gap prioritization & demo assets
│   └── assets/                 # Product demo video (1080p MP4) & README preview GIF
├── render.yaml                 # Render Blueprint for free-tier API deployment
├── DEPLOYMENT.md               # Step-by-step Supabase + Render + Vercel deployment guide
└── package.json                # Root monorepo convenience scripts
```

---

## Local Development

### Prerequisites
- **Node.js 20+** and **npm**
- **PostgreSQL 14+** running locally

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Create `server/.env` from [server/.env.example](server/.env.example) and `frontend/.env` from [frontend/.env.example](frontend/.env.example):

```env
# server/.env (Local PostgreSQL)
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=aptitude_ace
DB_USER=postgres
DB_PASSWORD=your_local_postgres_password
DB_SSL=false
DB_POOL_MAX=15
JWT_SECRET=your_local_dev_secret
FRONTEND_URL=http://localhost:8081
CORS_ORIGIN=http://localhost:8081,http://localhost:5173
```

```env
# frontend/.env
VITE_API_URL=http://localhost:5000/api/
```

### 3. Run Database & Development Servers
Ensure your local PostgreSQL database (`aptitude_ace`) exists, then start both apps from the repo root:

```bash
npm run dev
```

- **Frontend:** `http://localhost:8081`
- **Backend API:** `http://localhost:5000` (health checks at `/health` and `/health/db`)
- On startup, `server/server.js` automatically applies pending SQL migrations (`server/migrations/`) and initializes RBAC roles if the database is empty.

### Bootstrap SuperAdmin (Fresh Database)
When `ensureRBACSeeded()` (or `npm --prefix server run seed`) initializes a brand-new database:
- **Default Email:** `dekshith.m1404@gmail.com` *(override with `SUPER_ADMIN_EMAIL`)*
- **Default Password:** `Admin@123` *(override with `SUPER_ADMIN_PASSWORD`; password change is required on first login)*
- To promote any existing registered user to `SUPER_ADMIN`:
  ```bash
  cd server
  node src/scripts/assign_superadmin.js user@yourdomain.com
  ```

---

## Available Scripts

| Scope | Command | Purpose |
| :--- | :--- | :--- |
| **Root** | `npm run dev` | Run Express backend (`--watch`) and Vite frontend concurrently |
| **Frontend** | `npm --prefix frontend run build` | Production build (`dist/`) |
| **Frontend** | `npm --prefix frontend run test` | Run Vitest unit & branding tests |
| **Frontend** | `npm --prefix frontend run lint` | Run ESLint across frontend source |
| **Server** | `npm --prefix server run migrate` | Manually apply pending SQL migrations |
| **Server** | `npm --prefix server run seed` | Seed permissions, system roles, and bootstrap SuperAdmin |
| **Server** | `npm --prefix server run test` | Run Jest tests (`shuffleUtils.test.js`) |

---

## Deployment

Meritex is pre-configured for a **$0 free-tier production stack**:
- **Database:** Supabase PostgreSQL (IPv4 Session Pooler on port `5432`)
- **Backend:** Render Free Web Service via [render.yaml](render.yaml)
- **Frontend:** Vercel via [frontend/vercel.json](frontend/vercel.json)

See **[DEPLOYMENT.md](DEPLOYMENT.md)** for full environment variable lists, Supabase Session Pooler setup, and local-to-cloud `pg_dump` / `pg_restore` migration commands.

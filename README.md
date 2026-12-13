# WORKPULSE AI

**Intelligent Project, Team & Workflow Management Platform**  
*Transformando trabalho em resultados mensuráveis.*

WORKPULSE AI is a multi-tenant SaaS platform for project, task, team, workflow, productivity, and AI-assisted operational management. It supports personal and organizational workspaces with real data persistence, server-side authorization, and configurable workflows.

> Branding note: product name **WORKPULSE AI** (brand mark: **WORK+** / WORKPLUS), per product specification.

## Status
Phase 1 (Foundation) — in progress. See [`docs/development-roadmap.md`](docs/development-roadmap.md).

## Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query, Zustand, React Hook Form, Zod, dnd-kit, Recharts, Lucide React
- **Backend:** Netlify Functions (TypeScript), REST API (`/api/v1`), modular monolith
- **Database:** PostgreSQL + Drizzle ORM (migrations)
- **AI:** Server-side provider layer (Netlify AI Gateway / compatible), structured outputs, usage tracking
- **Testing:** Vitest, Playwright

## Repository layout
See the specification and `docs/architecture.md`. Main areas:
- `apps/web` — web application
- `netlify/functions` — API and jobs
- `packages/database` — schema/migrations/seed
- `packages/domain` — entities, policies, services
- `packages/shared` — schemas/contracts/constants
- `packages/ai` — prompts/providers/services
- `docs` — technical documentation

## Getting started
1. Install dependencies: `npm install`
2. Copy env: `cp .env.example .env` (set `DATABASE_URL` and `AUTH_SESSION_SECRET`)
3. Run migrations: `npm run db:migrate`
4. Start dev (app): `npm run dev`
5. Start dev (Netlify + functions): `npm run dev:netlify`

## Core rules (non-negotiable)
- No `localStorage` as primary database.
- No fake metrics or fake functionality.
- Authorization enforced on the server (RBAC + tenant isolation).
- No secrets in code/client.
- Critical business rules in domain services/policies, not only UI.

## Documentation
- [Architecture](docs/architecture.md)
- [Database](docs/database.md)
- [Permissions](docs/permissions.md)
- [API](docs/api.md)
- [Deployment](docs/deployment.md)
- [Roadmap](docs/development-roadmap.md)

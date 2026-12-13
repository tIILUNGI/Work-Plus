# Development Roadmap — WORKPULSE AI

## Phase status

| Phase | Scope | Status |
|---|---|---|
| 1 | Foundation, auth, onboarding | IN PROGRESS |
| 2 | Workspaces & organizations | PENDING |
| 3 | Members, departments, teams | PENDING |
| 4 | Projects & permissions | PENDING |
| 5 | Tasks & assignments | PENDING |
| 6 | Kanban & workflow | PENDING |
| 7 | List & Calendar | PENDING |
| 8 | Collaboration & notifications | PENDING |
| 9 | Analytics & reports | PENDING |
| 10 | AI intelligence | PENDING |
| 11 | Freemium & billing | PENDING |
| 12 | Hardening & production readiness | PENDING |

## Phase 1 checklist (current)
- [x] Repository inspected / environment evaluated
- [x] Architecture + permission + data model defined (initial)
- [x] Monorepo structure created
- [x] Base configs (TS, env, Netlify, workspaces)
- [x] Install dependencies
- [x] Database package + Drizzle schema (identity/workspace/org core)
- [ ] Migrations generated and applied (blocked until `DATABASE_URL` provided)
- [x] Shared contracts/schemas (auth, errors, pagination base)
- [x] Domain policies (RBAC foundation)
- [x] API function entry + auth routes (register/login/logout/me/verify/reset/invite-accept)
- [x] Web app shell + routing + auth/onboarding screens (wired to API)
- [ ] Auth flows working end-to-end against real DB (blocked until `DATABASE_URL` + migrations)
- [x] Unit/integration tests for permissions (RBAC) — 5/5 passing
- [ ] Integration tests for auth (requires DB test setup)
- [x] Typecheck passing (shared/domain/web)

## Known issues / blockers
- No `DATABASE_URL` configured yet: real migrations/DB execution blocked.
- No email provider configured: verification/reset will use console/log mode in dev.
- Netlify CLI not installed globally: use `npx netlify dev`.

## Decisions log
- 2026-12-13: Project created at `Documents/Default Project/workpulse-ai`. Name: WORKPULSE AI (brand mark WORK+/WORKPLUS). Modular monolith + Netlify Functions (Hono router) + PostgreSQL/Drizzle + server-side sessions.
- 2026-12-13: No local Postgres detected; DB to be provided via `DATABASE_URL` (Neon recommended).

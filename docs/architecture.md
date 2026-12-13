# Architecture — WORKPULSE AI

## Overview
Modular monolith SaaS. Frontend (React/Vite) consumes a versioned REST API (`/api/v1`) served by a single Netlify Function entry (`netlify/functions/api.mts`) using a router (Hono). Business rules live in `packages/domain` (policies/services), data access in `packages/database` (Drizzle/PostgreSQL), shared contracts in `packages/shared`.

## Modules
1. Identity & Authentication
2. Workspaces
3. Organizations
4. Memberships & Permissions (RBAC)
5. Departments
6. Teams
7. Projects
8. Tasks
9. Workflow Engine
10. Collaboration
11. Notifications
12. Analytics
13. AI Intelligence
14. Reports
15. Subscriptions & Billing
16. Audit Logs

## Request flow
Client -> API router -> auth middleware (session) -> tenant/workspace resolver -> validation (Zod) -> policy check (RBAC) -> domain service -> Drizzle repository -> PostgreSQL. Transactions for multi-record operations. Audit log for sensitive operations.

## Multi-tenancy
- Every organizational query scoped by authorized `workspace_id`/`organization_id` from the session membership.
- Resource IDs from client are never trusted without ownership/tenant verification (IDOR protection).
- Personal workspace data isolated per user; org data isolated per organization.

## Key technical decisions
- Netlify Functions + Hono router for `/api/v1` (single entry, modular handlers).
- PostgreSQL (Neon/serverless compatible) via `DATABASE_URL`.
- Drizzle ORM, versioned migrations.
- Server-side sessions (opaque token, hashed in DB, HttpOnly cookie).
- Object storage adapter for attachments (private; metadata in DB).
- AI provider abstraction (server-side only, structured/validated output, usage tracked).
- Plans/limits configurable in DB.

## Status
Phase 1 foundation being implemented. This document must be updated as modules land.

# WORK+

WORK+ is a full-stack workspace management platform for teams and individuals. It brings projects, tasks, team collaboration, internal communication, and role-based access into one product-focused interface.

The repository includes a React web app, an Express/TypeScript API, PostgreSQL migrations, and a local demo mode that keeps the product usable even when the API/database is not running.

## Highlights

- **Landing page + authentication flows** — marketing landing page, sign in, personal registration, business registration, password recovery flow, and invite acceptance screen.
- **Workspace dashboard** — project and task overview with status, priority, and deadline visibility.
- **Project and task management** — Kanban board, list view, drag-and-drop status changes, task details drawer, assignee/priority filters, quick filters, and team activity.
- **Role-based access control** — different navigation and permissions for Owner, Admin, Manager, Member, and personal workspaces.
- **Company intranet** — company profile, departments, department heads, member directory, and setup wizard.
- **Internal communication** — announcements/comments and team chat (general channel, department channels, and direct messages).
- **Bilingual UI** — Portuguese and English across the landing page and internal product.
- **Theme support** — dark/light mode inside the internal product; landing/auth keep their fixed visual identity.
- **AI assistant (local test mode)** — generates workspace summaries and suggestions from real workspace data.
- **Demo fallback** — when the API is unavailable, the web app falls back to local demo data stored in the browser.

## User Roles & Access

| Area | Personal workspace | Owner / Admin | Manager | Member |
|---|---|---|---|---|
| Dashboard | Yes | Yes | Yes | Yes |
| Projects & board | Yes | Yes | Yes | Yes (view/work) |
| My tasks | Yes | Yes | Yes | Yes |
| Company intranet | No | Yes | Yes (view) | Yes (view) |
| Company setup/config | No | Yes | No | No |
| Members management | No | Yes | Yes | No |
| Announcements/chat | No | Yes | Yes | Yes |
| Reports | Yes | Yes | Yes | No |
| AI assistant | Yes | Yes | Yes | Yes |
| Settings / notifications | Yes | Yes | Yes | Yes |

> Permissions are enforced in the UI/routes and supported by the mock/demo API behavior. The production API includes role-aware checks for core operations.

## Tech Stack

**Web**
- React 18 + TypeScript
- Vite
- React Router
- Zustand
- Tailwind CSS
- dnd-kit (drag and drop)
- Lucide icons

**API**
- Node.js + TypeScript
- Express
- PostgreSQL (`pg`)
- Zod validation
- JWT auth / cookie-based session handling
- Pino logging

**Tooling**
- npm workspaces (monorepo)
- ESLint / Prettier
- TypeScript project references/checks

## Project Structure

```text
.
├── apps/
│   ├── web/                 # React/Vite frontend
│   │   ├── public/          # Static assets
│   │   └── src/
│   │       ├── app/         # Router
│   │       ├── components/  # Shared UI/auth/access components
│   │       ├── i18n/        # PT/EN dictionaries and translation hook
│   │       ├── layouts/     # App shell
│   │       ├── lib/         # Access/utility helpers
│   │       ├── pages/       # Product pages
│   │       ├── services/    # API client + mock API fallback
│   │       ├── stores/      # Auth/preferences state
│   │       └── types/       # Shared frontend types
│   └── api/                 # Express API
│       ├── migrations/      # SQL migrations
│       └── src/
│           ├── modules/     # Auth, workspaces, projects, tasks, etc.
│           ├── middlewares/ # Auth/RBAC/error handling
│           └── db/          # Migration/seed scripts
├── packages/
│   └── types/               # Shared types
├── netlify.toml             # Netlify build + SPA redirect config
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL 15+ (optional, only for the real API/database flow)

### 1. Install dependencies

```bash
npm install
```

### 2. Run the web app (demo mode)

```bash
npm run dev -w @workpulse/web
```

The app will be available at the Vite local URL (usually `http://localhost:5173`).

If the API is not running, the frontend automatically uses the local demo/mock data layer.

### 3. Run the API (optional)

Create an environment file for the API (for example `apps/api/.env`) with the required database/auth settings, then run:

```bash
npm run db:migrate -w @workpulse/api
npm run db:seed -w @workpulse/api
npm run dev -w @workpulse/api
```

The web app proxies `/api` to `http://localhost:8888` during development.

## Demo Accounts

When using the local demo data, you can sign in with:

| Role | Email | Password |
|---|---|---|
| Owner | `owner@workplus.demo` | `Demo@12345` |
| Manager | `gestor@workplus.demo` | `Demo@12345` |
| Member | `membro@workplus.demo` | `Demo@12345` |

You can also create new personal/business accounts in demo mode; created credentials are persisted in browser local storage.

## Available Scripts

From the repository root:

```bash
# Web
npm run dev -w @workpulse/web
npm run build -w @workpulse/web
npm run typecheck -w @workpulse/web

# API
npm run dev -w @workpulse/api
npm run build -w @workpulse/api
npm run db:migrate -w @workpulse/api
npm run db:seed -w @workpulse/api
```

## Netlify Deployment

This repository is ready for Netlify deployment of the **web frontend**.

The included [`netlify.toml`](./netlify.toml) configures:

- build command: `npm run build -w @workpulse/web`
- publish directory: `apps/web/dist`
- SPA redirect: `/* -> /index.html` (for React Router routes)

### Netlify UI settings

If you configure manually in Netlify, use:

- **Build command:** `npm run build -w @workpulse/web`
- **Publish directory:** `apps/web/dist`
- **Node version:** 20

> Note: the deployed frontend works in demo mode without a backend. To connect a real backend, deploy the API separately and configure the frontend API/proxy strategy for that environment.

## Main Product Areas

- **Landing:** product presentation and call-to-action.
- **Auth:** login, registration, invite acceptance, password recovery.
- **Dashboard:** workspace summary and recent work.
- **Projects:** project list and project board/list task management.
- **My Tasks:** personal task view.
- **Company:** company profile, setup wizard, and departments.
- **Members:** team directory and member onboarding.
- **Communication:** internal announcements and comments.
- **Chat:** general, department, and direct internal messages.
- **Reports:** workspace metrics.
- **AI:** local assistant based on workspace data.
- **Settings:** profile/preferences.

## Notes

- Demo data is stored in browser `localStorage` (key: `workplus_demo_v1`).
- The app is designed to be responsive, but the best experience is on desktop/tablet for board and admin workflows.
- The AI assistant currently runs in local/test mode (no external LLM key required).

## License

This project is provided as-is for product/demo/development use. Add a license file if you plan to distribute it publicly.

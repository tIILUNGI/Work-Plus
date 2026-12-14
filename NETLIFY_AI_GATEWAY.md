# Netlify AI Gateway — WORK+

This document describes how WORK+ integrates with **Netlify AI Gateway** for AI-powered workspace assistance.

## What is implemented

WORK+ uses Netlify AI Gateway through the official OpenAI Node.js SDK on the server side (Netlify Functions). The frontend never calls the gateway directly and never receives API keys.

### Server-side components

- `packages/ai/src/aiClient.ts` — OpenAI client configured from environment variables (`OPENAI_API_KEY`, `OPENAI_BASE_URL`, optional `OPENAI_MODEL`).
- `packages/ai/src/aiService.ts` — builds workspace context, prompts the model, returns structured results.
- `packages/ai/src/aiTypes.ts` — shared AI types.
- `netlify/functions/api.mts` — main API (Hono) with AI routes:
  - `POST /api/v1/workspaces/:id/ai` (assistant / action-based)
  - `POST /api/v1/workspaces/:id/ai/summary`
  - `POST /api/v1/workspaces/:id/ai/risks`
  - `GET /api/v1/ai/status` (auth required)
- `netlify/functions/ai-assistant.ts` — dedicated function (`/api/v1/ai/assistant`)
- `netlify/functions/ai-project-summary.ts` — `/api/v1/ai/project-summary`
- `netlify/functions/ai-task-insights.ts` — `/api/v1/ai/task-insights`
- `netlify/functions/ai-risk-analysis.ts` — `/api/v1/ai/risk-analysis`
- `netlify/functions/_aiHelpers.mts` — shared auth/rate-limit/snapshot helpers for dedicated functions.

### Frontend components

- `apps/web/src/services/ai/aiClient.ts` — frontend wrapper (calls backend only).
- `apps/web/src/pages/AiPage.tsx` — AI assistant UI (workspace context, loading/error states, PT/EN).

## How it works

1. User sends a prompt from the WORK+ AI page.
2. Frontend calls `POST /api/v1/workspaces/:id/ai` (cookie auth, same as rest of API).
3. Backend validates auth, workspace access, and request payload.
4. Backend builds a workspace snapshot (projects/tasks/members) from authorized data.
5. Backend calls Netlify AI Gateway via OpenAI SDK (`OPENAI_BASE_URL` + `OPENAI_API_KEY`).
6. Backend returns a structured JSON response (`reply`, `model`, `usage`, `provider`).

## Environment variables

Netlify AI Gateway injects these automatically in Netlify Functions when enabled:

- `OPENAI_API_KEY` — gateway-provided key (do not expose)
- `OPENAI_BASE_URL` — gateway base URL

Optional:

- `OPENAI_MODEL` — model override (default: `gpt-4.1-mini`)

For local development with Netlify CLI, `netlify dev` can inject gateway env vars for the selected site.

## Local development

```bash
npm install
npx netlify dev
```

`netlify dev` runs the Vite app and Netlify Functions together and provides the Netlify runtime.

> A plain `npm run dev -w @workplus/web` starts only the Vite frontend. The real AI Gateway endpoint will not be available in that mode unless you also provide valid `OPENAI_*` env vars to the function runtime.

## Deploy

```bash
npx netlify deploy --build
# or production
npx netlify deploy --build --prod
```

You can also deploy via Git push if the Netlify site is connected to the repository.

## Verifying the integration (real)

1. Deploy the site to Netlify (AI Gateway requires a deployed Netlify project/runtime).
2. Enable AI Gateway for the site in Netlify.
3. Open WORK+ AI page and ask a question.
4. Confirm the response comes from the backend endpoint and includes `provider: "netlify-ai-gateway"` and a `model`.
5. In Netlify, check AI Gateway/observability/logs for the request.

Do not consider the integration verified only because the UI renders or the code compiles.

## Security notes

- No AI keys in frontend code.
- No credentials committed to git.
- Auth required for AI endpoints.
- Workspace access checked before building context.
- Basic rate limiting applied.
- AI responses are suggestions only; no automatic task/project mutation.

## Limitations / troubleshooting

- **AI not configured (503):** enable Netlify AI Gateway for the site or run with `netlify dev`.
- **Unauthorized (401):** user session missing/expired.
- **Rate limit (429):** too many requests; wait and retry.
- **Empty/invalid model response:** backend returns a clear error.
- Demo mode (frontend fallback) still works without a live AI Gateway connection; demo AI responses are local and not gateway-backed.

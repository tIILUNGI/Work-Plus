# Deployment — WORKPULSE AI

## Target
Netlify (web + functions). PostgreSQL managed externally (Neon/Netlify DB compatible).

## Build
- Build command: `npm run build`
- Publish: `apps/web/dist`
- Functions: `netlify/functions`
- Node: 20+

## Environment variables
See `.env.example`. Required for production:
- `DATABASE_URL`
- `AUTH_SESSION_SECRET` (long random)
- `APP_URL`
- provider keys for email/storage/AI/billing as enabled

All secrets server-side only.

## Database migrations
Run `npm run db:migrate` against the target `DATABASE_URL` during release (controlled step). Never auto-migrate destructively.

## Security checklist
- HTTPS only, secure cookies.
- AuthZ on every endpoint.
- Tenant isolation verified.
- Rate limiting on auth/sensitive endpoints.
- File upload validation + private storage.
- Audit logs for sensitive ops.
- Backups and restore procedure documented/tested.

## Observability
- Structured logs with request IDs.
- Error tracking (provider to be configured).
- Health endpoint: `GET /api/v1/health`.

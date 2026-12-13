# API — WORKPULSE AI

Base prefix: `/api/v1`
Format: JSON. Auth: server-side session cookie.

## Response envelope
Success:
```json
{ "success": true, "data": {}, "meta": { "timestamp": "ISO-8601" } }
```
Error:
```json
{ "success": false, "error": { "code": "STRING_CODE", "message": "Human readable", "details": [] }, "meta": { "requestId": "...", "timestamp": "ISO-8601" } }
```

## Auth
- POST /api/v1/auth/register/personal
- POST /api/v1/auth/register/organization
- POST /api/v1/auth/login
- POST /api/v1/auth/logout
- POST /api/v1/auth/forgot-password
- POST /api/v1/auth/reset-password
- POST /api/v1/auth/verify-email
- POST /api/v1/auth/invitations/accept
- GET  /api/v1/auth/me

## Workspaces / Organizations
- GET/POST /api/v1/workspaces
- GET /api/v1/workspaces/:id
- GET/PATCH /api/v1/organizations/:id
- GET /api/v1/organizations/:id/members
- POST /api/v1/organizations/:id/invitations
- GET /api/v1/organizations/:id/departments
- GET /api/v1/organizations/:id/teams

## Projects / Tasks / Analytics / AI / Notifications / Subscription
As defined in the technical specification. Endpoints are added per phase; this document is the contract reference and must be updated with request/response schemas and permission notes.

## Conventions
- Pagination: `?page=&pageSize=` (or cursor where needed).
- Filtering/sorting explicit per resource.
- IDs are UUIDs; tenant access validated server-side.
- No internal stack traces/secrets in responses.

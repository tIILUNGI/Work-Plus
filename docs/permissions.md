# Permissions (RBAC) — WORKPULSE AI

## Roles
- **OWNER** — organization owner.
- **ADMIN** — organization administration.
- **MANAGER** — manages projects/teams/tasks within scope.
- **MEMBER** — executes assigned/permitted work.
- **GUEST** — limited access to specific projects.

## Core rules (server-enforced)

### Projects
- OWNER/ADMIN/MANAGER: create shared projects.
- All org members: create personal projects inside the org (private by default).
- Personal project visibility managed by owner per policy; shared project membership explicit.
- Managers manage projects within authorized scope.

### Tasks
- Authorized project members can create tasks in accessible projects.
- MEMBER can self-assign (`POST /tasks/:id/self-assign`).
- MEMBER **cannot** assign tasks to others. Backend rejects with 403.
- OWNER/ADMIN/MANAGER can assign/reassign to collaborators (`POST /tasks/:id/assign`).
- Status transitions validated by workflow engine and permissions.

### Administration
- OWNER/ADMIN: org settings, members, invitations, roles, subscriptions (per policy).
- MANAGER: scoped management.
- GUEST: read/limited actions only on granted projects.

## Enforcement
- Policies live in `packages/domain/src/policies`.
- Every API handler: authenticate -> resolve tenant membership -> authorize(action, resource) -> execute.
- Never rely on frontend hiding. Direct API calls are validated.
- Permission tests required for every critical operation (see `tests/permissions`).

## Matrix (summary)
| Action | Owner | Admin | Manager | Member | Guest |
|---|---:|---:|---:|---:|---:|
| Org settings | Y | Y | N | N | N |
| Manage members | Y | Y | scoped | N | N |
| Create shared project | Y | Y | Y | N | N |
| Create personal project | Y | Y | Y | Y | policy |
| Create task (accessible project) | Y | Y | Y | Y | limited |
| Assign task to others | Y | Y | Y | N | N |
| Self-assign | Y | Y | Y | Y | policy |
| Change workflow | Y | Y | Y | N | N |
| Global reports | Y | Y | scoped | personal | N |
| Manage subscription | Y | auth | N | N | N |

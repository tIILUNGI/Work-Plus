import type { Role } from "@workpulse/shared";
export type { Role };

export type Action =
  | "org:read"
  | "org:update"
  | "org:manage_members"
  | "org:manage_settings"
  | "org:manage_billing"
  | "project:create_shared"
  | "project:create_personal"
  | "project:read"
  | "project:update"
  | "project:manage_members"
  | "project:manage_workflow"
  | "task:create"
  | "task:read"
  | "task:update"
  | "task:assign_others"
  | "task:self_assign"
  | "task:transition"
  | "report:view_global"
  | "report:view_scoped"
  | "report:view_personal";

const ROLE_RANK: Record<Role, number> = {
  OWNER: 5,
  ADMIN: 4,
  MANAGER: 3,
  MEMBER: 2,
  GUEST: 1,
};

export function hasMinRole(role: Role, min: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[min];
}

const ROLE_PERMISSIONS: Record<Role, Set<Action>> = {
  OWNER: new Set<Action>([
    "org:read","org:update","org:manage_members","org:manage_settings","org:manage_billing",
    "project:create_shared","project:create_personal","project:read","project:update","project:manage_members","project:manage_workflow",
    "task:create","task:read","task:update","task:assign_others","task:self_assign","task:transition",
    "report:view_global","report:view_scoped","report:view_personal",
  ]),
  ADMIN: new Set<Action>([
    "org:read","org:update","org:manage_members","org:manage_settings","org:manage_billing",
    "project:create_shared","project:create_personal","project:read","project:update","project:manage_members","project:manage_workflow",
    "task:create","task:read","task:update","task:assign_others","task:self_assign","task:transition",
    "report:view_global","report:view_scoped","report:view_personal",
  ]),
  MANAGER: new Set<Action>([
    "org:read",
    "project:create_shared","project:create_personal","project:read","project:update","project:manage_members","project:manage_workflow",
    "task:create","task:read","task:update","task:assign_others","task:self_assign","task:transition",
    "report:view_scoped","report:view_personal",
  ]),
  MEMBER: new Set<Action>([
    "org:read",
    "project:create_personal","project:read",
    "task:create","task:read","task:update","task:self_assign","task:transition",
    "report:view_personal",
  ]),
  GUEST: new Set<Action>([
    "org:read",
    "project:read",
    "task:read",
    "report:view_personal",
  ]),
};

export function can(role: Role, action: Action): boolean {
  return ROLE_PERMISSIONS[role].has(action);
}

export function assertCan(role: Role, action: Action): void {
  if (!can(role, action)) {
    const e = new Error(`Forbidden: role ${role} cannot perform ${action}`);
    e.name = "ForbiddenError";
    throw e;
  }
}

/**
 * Task assignment rule:
 * - Any authorized member may self-assign.
 * - Only OWNER/ADMIN/MANAGER may assign tasks to other users.
 */
export function canAssignTask(params: {
  actorRole: Role;
  actorUserId: string;
  targetUserId: string;
}): boolean {
  if (params.actorUserId === params.targetUserId) return can(params.actorRole, "task:self_assign");
  return can(params.actorRole, "task:assign_others");
}

import type { WorkspaceSummary } from "../stores/auth";

export type AppRole = "OWNER" | "ADMIN" | "MANAGER" | "MEMBER";

export function normalizeRole(role?: string | null): AppRole {
  const r = (role ?? "MEMBER").toUpperCase();
  if (r === "OWNER" || r === "ADMIN" || r === "MANAGER") return r;
  return "MEMBER";
}

export function getAccess(ws?: WorkspaceSummary | null) {
  const type = ws?.type ?? "PERSONAL";
  const role = normalizeRole(ws?.role);
  const isOrg = type === "ORGANIZATION";
  const isOwner = role === "OWNER";
  const isAdmin = role === "ADMIN";
  const isManager = role === "MANAGER";
  const isMember = role === "MEMBER";
  const isManagement = isOwner || isAdmin || isManager;

  return {
    type,
    role,
    isOrg,
    isPersonal: !isOrg,
    isOwner,
    isAdmin,
    isManager,
    isMember,
    isManagement,
    canSeeCompany: isOrg,
    canConfigureCompany: isOrg && (isOwner || isAdmin),
    canSeeMembers: isOrg && isManagement,
    canManageMembers: isOrg && isManagement,
    canSeeCommunication: isOrg,
    canSeeChat: isOrg,
    canSeeReports: !isOrg || isManagement,
    canSeeAi: true,
    canManageProjects: !isOrg || isManagement,
    canCreateTasks: true,
    canManageDepartments: isOrg && (isOwner || isAdmin),
  };
}

export type Access = ReturnType<typeof getAccess>;

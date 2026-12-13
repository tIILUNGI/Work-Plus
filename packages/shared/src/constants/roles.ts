export const ROLES = ["OWNER", "ADMIN", "MANAGER", "MEMBER", "GUEST"] as const;
export type Role = (typeof ROLES)[number];

export const WORKSPACE_TYPES = ["PERSONAL", "ORGANIZATION"] as const;
export type WorkspaceType = (typeof WORKSPACE_TYPES)[number];

export const PROJECT_VISIBILITIES = ["PRIVATE", "INTERNAL", "TEAM", "DEPARTMENT"] as const;
export type ProjectVisibility = (typeof PROJECT_VISIBILITIES)[number];

export const PROJECT_TYPES = ["PERSONAL", "SHARED", "DEPARTMENT", "TEAM"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const DEFAULT_TASK_STATUSES = [
  "BACKLOG",
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
] as const;
export type DefaultTaskStatus = (typeof DEFAULT_TASK_STATUSES)[number];

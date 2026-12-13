import { pgEnum } from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["OWNER", "ADMIN", "MANAGER", "MEMBER", "GUEST"]);
export const workspaceTypeEnum = pgEnum("workspace_type", ["PERSONAL", "ORGANIZATION"]);
export const projectTypeEnum = pgEnum("project_type", ["PERSONAL", "SHARED", "DEPARTMENT", "TEAM"]);
export const projectVisibilityEnum = pgEnum("project_visibility", ["PRIVATE", "INTERNAL", "TEAM", "DEPARTMENT"]);
export const taskPriorityEnum = pgEnum("task_priority", ["LOW", "MEDIUM", "HIGH", "URGENT"]);
export const invitationStatusEnum = pgEnum("invitation_status", ["PENDING", "ACCEPTED", "EXPIRED", "REVOKED"]);
export const memberStatusEnum = pgEnum("member_status", ["ACTIVE", "INACTIVE", "SUSPENDED"]);
export const planCodeEnum = pgEnum("plan_code", ["FREE", "PRO", "BUSINESS"]);
export const subscriptionStatusEnum = pgEnum("subscription_status", ["ACTIVE", "TRIALING", "PAST_DUE", "CANCELED"]);

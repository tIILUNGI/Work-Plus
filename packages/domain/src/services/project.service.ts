import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb, projects, projectMembers, taskStatuses, taskTransitions, workspaces, workspaceMembers, organizations } from "@workpulse/database";
import { Errors } from "@workpulse/shared";
import { can, type Role } from "../policies/rbac";

const DEFAULT_STATUSES = [
  { name: "Backlog", key: "BACKLOG", color: "#6b7280", sortOrder: 0, isFinal: false },
  { name: "To Do", key: "TODO", color: "#3b82f6", sortOrder: 1, isFinal: false },
  { name: "In Progress", key: "IN_PROGRESS", color: "#f59e0b", sortOrder: 2, isFinal: false },
  { name: "In Review", key: "IN_REVIEW", color: "#8b5cf6", sortOrder: 3, isFinal: false },
  { name: "Done", key: "DONE", color: "#10b981", sortOrder: 4, isFinal: true },
];

async function requireWorkspaceMembership(userId: string, workspaceId: string) {
  const db = getDb();
  const row = (await db.select({ w: workspaces, m: workspaceMembers }).from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.status, "ACTIVE"), isNull(workspaces.deletedAt))).limit(1))[0];
  if (!row) throw Errors.forbidden("No access to this workspace");
  return row;
}

async function seedDefaultWorkflow(db: ReturnType<typeof getDb>, projectId: string) {
  const inserted = await db.insert(taskStatuses).values(DEFAULT_STATUSES.map((s) => ({ projectId, ...s }))).returning();
  const byKey = new Map(inserted.map((s) => [s.key, s.id]));
  const pairs = [["BACKLOG","TODO"],["TODO","IN_PROGRESS"],["IN_PROGRESS","IN_REVIEW"],["IN_REVIEW","DONE"],["IN_REVIEW","IN_PROGRESS"],["TODO","BACKLOG"]];
  const values = pairs.map(([from, to]) => ({ projectId, fromStatusId: byKey.get(from!)!, toStatusId: byKey.get(to!)! })).filter(v => v.fromStatusId && v.toStatusId);
  if (values.length) await db.insert(taskTransitions).values(values);
  return inserted;
}

export async function createProject(userId: string, input: {
  workspaceId: string; name: string; description?: string; type?: "PERSONAL"|"SHARED"|"DEPARTMENT"|"TEAM"; visibility?: "PRIVATE"|"INTERNAL"|"TEAM"|"DEPARTMENT"; priority?: string; startDate?: string; dueDate?: string;
}) {
  const { w, m } = await requireWorkspaceMembership(userId, input.workspaceId);
  const type = input.type ?? "PERSONAL";
  if (type !== "PERSONAL" && !can(m.role as Role, "project:create_shared")) throw Errors.forbidden("Only managers/admins/owners can create shared projects");
  if (type === "PERSONAL" && !can(m.role as Role, "project:create_personal")) throw Errors.forbidden();
  const visibility = type === "PERSONAL" ? "PRIVATE" : (input.visibility ?? "INTERNAL");
  const db = getDb();
  let organizationId: string | null = null;
  if (w.type === "ORGANIZATION") {
    const org = (await db.select().from(organizations).where(eq(organizations.workspaceId, w.id)).limit(1))[0];
    organizationId = org?.id ?? null;
  }
  const [project] = await db.insert(projects).values({
    workspaceId: input.workspaceId,
    organizationId,
    name: input.name, description: input.description ?? null, type, visibility, priority: input.priority ?? "MEDIUM",
    ownerUserId: userId, startDate: input.startDate ?? null, dueDate: input.dueDate ?? null,
  }).returning();
  if (!project) throw Errors.internal("Failed to create project");
  await db.insert(projectMembers).values({ projectId: project.id, userId, role: "OWNER" });
  await seedDefaultWorkflow(db, project.id);
  return project;
}

export async function listProjects(userId: string, workspaceId: string) {
  await requireWorkspaceMembership(userId, workspaceId);
  const db = getDb();
  // Visible if: personal project owned by user, or shared project where user is project member, or manager/admin/owner in workspace sees shared projects in workspace.
  // For MVP simplicity: return projects in workspace where user is project member OR is owner of personal project; managers+ also see shared projects.
  const membership = (await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId))).limit(1))[0];
  const role = (membership?.role ?? "MEMBER") as Role;
  const all = await db.select().from(projects).where(and(eq(projects.workspaceId, workspaceId), isNull(projects.deletedAt))).orderBy(desc(projects.createdAt));
  const myMemberships = await db.select().from(projectMembers).where(eq(projectMembers.userId, userId));
  const memberProjectIds = new Set(myMemberships.map((m) => m.projectId));
  return all.filter((p) => {
    if (memberProjectIds.has(p.id)) return true;
    if (p.type === "PERSONAL") return p.ownerUserId === userId; // private personal
    // shared projects: managers/admin/owner can see within workspace scope
    return can(role, "project:read") && can(role, "report:view_scoped");
  });
}

export async function getProject(userId: string, projectId: string) {
  const db = getDb();
  const project = (await db.select().from(projects).where(and(eq(projects.id, projectId), isNull(projects.deletedAt))).limit(1))[0];
  if (!project) throw Errors.notFound("Project not found");
  const { m } = await requireWorkspaceMembership(userId, project.workspaceId);
  const pm = (await db.select().from(projectMembers).where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId))).limit(1))[0];
  const role = m.role as Role;
  const isMember = !!pm;
  const canSee = isMember || (project.type !== "PERSONAL" && can(role, "report:view_scoped")) || (project.type === "PERSONAL" && project.ownerUserId === userId);
  if (!canSee) throw Errors.forbidden();
  const statuses = await db.select().from(taskStatuses).where(eq(taskStatuses.projectId, projectId)).orderBy(taskStatuses.sortOrder);
  return { project, statuses, myRole: pm?.role ?? role, isMember };
}

export async function getProjectOrThrow(userId: string, projectId: string) {
  return getProject(userId, projectId);
}

import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb, tasks, taskStatuses, taskTransitions, taskAssignees, taskComments, taskActivityLogs, projectMembers, projects, workspaceMembers, notifications, users } from "@workpulse/database";
import { Errors } from "@workpulse/shared";
import { can, canAssignTask, type Role } from "../policies/rbac";

function isOverdue(task: { dueDate: string | null; completedAt: Date | null; statusKey: string }) {
  if (!task.dueDate || task.completedAt) return false;
  if (task.statusKey === "DONE") return false;
  const today = new Date().toISOString().slice(0, 10);
  return task.dueDate < today;
}

async function requireProjectAccess(userId: string, projectId: string) {
  const db = getDb();
  const project = (await db.select().from(projects).where(and(eq(projects.id, projectId), isNull(projects.deletedAt))).limit(1))[0];
  if (!project) throw Errors.notFound("Project not found");
  const wm = (await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, project.workspaceId), eq(workspaceMembers.userId, userId), eq(workspaceMembers.status, "ACTIVE"))).limit(1))[0];
  if (!wm) throw Errors.forbidden("No workspace access");
  const pm = (await db.select().from(projectMembers).where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId))).limit(1))[0];
  const role = (wm.role as Role);
  const isMember = !!pm;
  const canSee = isMember || (project.type !== "PERSONAL" && (can(role, "report:view_scoped") || can(role, "project:read"))) || (project.type === "PERSONAL" && project.ownerUserId === userId);
  if (!canSee) throw Errors.forbidden();
  // For personal projects, only owner (and explicit members) may access.
  if (project.type === "PERSONAL" && project.ownerUserId !== userId && !isMember) throw Errors.forbidden();
  return { project, workspaceRole: role, projectMembership: pm ?? null };
}

async function logTask(db: ReturnType<typeof getDb>, taskId: string, actorUserId: string | null, action: string, metadata?: Record<string, unknown>) {
  await db.insert(taskActivityLogs).values({ taskId, actorUserId, action, metadata: metadata ? JSON.stringify(metadata) : null });
}

export async function createTask(userId: string, projectId: string, input: { title: string; description?: string; priority?: "LOW"|"MEDIUM"|"HIGH"|"URGENT"; dueDate?: string; startDate?: string; assigneeUserId?: string | null; statusKey?: string }) {
  const { project, workspaceRole } = await requireProjectAccess(userId, projectId);
  if (!can(workspaceRole, "task:create")) throw Errors.forbidden();
  const db = getDb();
  const statuses = await db.select().from(taskStatuses).where(eq(taskStatuses.projectId, projectId));
  const statusKey = input.statusKey ?? "TODO";
  const status = statuses.find((s) => s.key === statusKey) ?? statuses.find((s) => s.key === "TODO") ?? statuses[0];
  if (!status) throw Errors.badRequest("Project has no workflow statuses");

  let assigneeUserId: string | null = null;
  if (input.assigneeUserId) {
    if (!canAssignTask({ actorRole: workspaceRole, actorUserId: userId, targetUserId: input.assigneeUserId })) {
      throw Errors.forbidden("Members can only self-assign tasks");
    }
    // ensure assignee is workspace member
    const assigneeMember = (await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, project.workspaceId), eq(workspaceMembers.userId, input.assigneeUserId), eq(workspaceMembers.status, "ACTIVE"))).limit(1))[0];
    if (!assigneeMember) throw Errors.badRequest("Assignee is not a workspace member");
    assigneeUserId = input.assigneeUserId;
  }

  const [task] = await db.insert(tasks).values({
    workspaceId: project.workspaceId, organizationId: project.organizationId, projectId,
    statusId: status.id, statusKey: status.key,
    title: input.title, description: input.description ?? null, priority: input.priority ?? "MEDIUM",
    creatorUserId: userId, assigneeUserId, startDate: input.startDate ?? null, dueDate: input.dueDate ?? null,
  }).returning();
  if (!task) throw Errors.internal("Failed to create task");
  if (assigneeUserId) {
    await db.insert(taskAssignees).values({ taskId: task.id, userId: assigneeUserId, assignedByUserId: userId });
    if (assigneeUserId !== userId) {
      await db.insert(notifications).values({ workspaceId: project.workspaceId, organizationId: project.organizationId, userId: assigneeUserId, type: "task.assigned", title: "Task assigned", body: `You were assigned: ${task.title}`, data: { taskId: task.id, projectId } });
    }
  }
  await logTask(db, task.id, userId, "task.created", { title: task.title });
  return { ...task, isOverdue: isOverdue(task) };
}

export async function listTasks(userId: string, projectId: string) {
  await requireProjectAccess(userId, projectId);
  const db = getDb();
  const rows = await db.select().from(tasks).where(and(eq(tasks.projectId, projectId), isNull(tasks.deletedAt))).orderBy(desc(tasks.createdAt));
  const assigneeIds = [...new Set(rows.map((t) => t.assigneeUserId).filter(Boolean))] as string[];
  const assignees = assigneeIds.length ? await db.select({ id: users.id, name: users.name, email: users.email }).from(users) : [];
  const byId = new Map(assignees.map((u) => [u.id, u]));
  return rows.map((t) => ({ ...t, isOverdue: isOverdue(t), assignee: t.assigneeUserId ? byId.get(t.assigneeUserId) ?? null : null }));
}

export async function getTask(userId: string, taskId: string) {
  const db = getDb();
  const task = (await db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).limit(1))[0];
  if (!task) throw Errors.notFound("Task not found");
  await requireProjectAccess(userId, task.projectId);
  const comments = await db.select({ c: taskComments, u: users }).from(taskComments).innerJoin(users, eq(taskComments.authorUserId, users.id)).where(eq(taskComments.taskId, taskId)).orderBy(desc(taskComments.createdAt));
  const activity = await db.select().from(taskActivityLogs).where(eq(taskActivityLogs.taskId, taskId)).orderBy(desc(taskActivityLogs.createdAt)).limit(50);
  const assignee = task.assigneeUserId ? (await db.select({ id: users.id, name: users.name, email: users.email }).from(users).where(eq(users.id, task.assigneeUserId)).limit(1))[0] ?? null : null;
  return {
    ...task,
    isOverdue: isOverdue(task),
    assignee,
    comments: comments.map((r) => ({ id: r.c.id, body: r.c.body, createdAt: r.c.createdAt, author: { id: r.u.id, name: r.u.name } })),
    activity,
  };
}

export async function updateTask(userId: string, taskId: string, input: Partial<{ title: string; description: string | null; priority: "LOW"|"MEDIUM"|"HIGH"|"URGENT"; dueDate: string | null; startDate: string | null; statusKey: string }>) {
  const db = getDb();
  const task = (await db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).limit(1))[0];
  if (!task) throw Errors.notFound("Task not found");
  const { workspaceRole } = await requireProjectAccess(userId, task.projectId);
  if (!can(workspaceRole, "task:update")) throw Errors.forbidden();

  const patch: any = { updatedAt: new Date() };
  if (input.title !== undefined) patch.title = input.title;
  if (input.description !== undefined) patch.description = input.description;
  if (input.priority !== undefined) patch.priority = input.priority;
  if (input.dueDate !== undefined) patch.dueDate = input.dueDate;
  if (input.startDate !== undefined) patch.startDate = input.startDate;

  if (input.statusKey !== undefined && input.statusKey !== task.statusKey) {
    await transitionTask(userId, taskId, input.statusKey);
    return getTask(userId, taskId);
  }

  const [updated] = await db.update(tasks).set(patch).where(eq(tasks.id, taskId)).returning();
  await logTask(db, taskId, userId, "task.updated", input as any);
  return { ...updated!, isOverdue: isOverdue(updated!) };
}

export async function selfAssignTask(userId: string, taskId: string) {
  const db = getDb();
  const task = (await db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).limit(1))[0];
  if (!task) throw Errors.notFound("Task not found");
  const { workspaceRole, project } = await requireProjectAccess(userId, task.projectId);
  if (!canAssignTask({ actorRole: workspaceRole, actorUserId: userId, targetUserId: userId })) throw Errors.forbidden();
  const [updated] = await db.update(tasks).set({ assigneeUserId: userId, updatedAt: new Date() }).where(eq(tasks.id, taskId)).returning();
  await db.insert(taskAssignees).values({ taskId, userId, assignedByUserId: userId });
  await logTask(db, taskId, userId, "task.self_assigned", { assigneeUserId: userId });
  return { ...updated!, isOverdue: isOverdue(updated!) };
}

export async function assignTask(userId: string, taskId: string, targetUserId: string) {
  const db = getDb();
  const task = (await db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).limit(1))[0];
  if (!task) throw Errors.notFound("Task not found");
  const { workspaceRole, project } = await requireProjectAccess(userId, task.projectId);
  if (!canAssignTask({ actorRole: workspaceRole, actorUserId: userId, targetUserId })) {
    throw Errors.forbidden("You do not have permission to assign tasks to other users");
  }
  const assigneeMember = (await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, project.workspaceId), eq(workspaceMembers.userId, targetUserId), eq(workspaceMembers.status, "ACTIVE"))).limit(1))[0];
  if (!assigneeMember) throw Errors.badRequest("Assignee is not a workspace member");
  const [updated] = await db.update(tasks).set({ assigneeUserId: targetUserId, updatedAt: new Date() }).where(eq(tasks.id, taskId)).returning();
  await db.insert(taskAssignees).values({ taskId, userId: targetUserId, assignedByUserId: userId });
  if (targetUserId !== userId) {
    await db.insert(notifications).values({ workspaceId: project.workspaceId, organizationId: project.organizationId, userId: targetUserId, type: "task.assigned", title: "Task assigned", body: `You were assigned: ${task.title}`, data: { taskId, projectId: project.id } });
  }
  await logTask(db, taskId, userId, "task.assigned", { assigneeUserId: targetUserId });
  return { ...updated!, isOverdue: isOverdue(updated!) };
}

export async function transitionTask(userId: string, taskId: string, toStatusKey: string) {
  const db = getDb();
  const task = (await db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).limit(1))[0];
  if (!task) throw Errors.notFound("Task not found");
  const { workspaceRole } = await requireProjectAccess(userId, task.projectId);
  if (!can(workspaceRole, "task:transition")) throw Errors.forbidden();

  const statuses = await db.select().from(taskStatuses).where(eq(taskStatuses.projectId, task.projectId));
  const from = statuses.find((s) => s.key === task.statusKey);
  const to = statuses.find((s) => s.key === toStatusKey);
  if (!to) throw Errors.badRequest("Invalid target status");
  if (from && from.id === to.id) return { ...task, isOverdue: isOverdue(task) };

  // Validate transition if transitions exist for project
  const transitions = await db.select().from(taskTransitions).where(eq(taskTransitions.projectId, task.projectId));
  if (transitions.length > 0 && from) {
    const allowed = transitions.some((tr) => tr.fromStatusId === from.id && tr.toStatusId === to.id);
    if (!allowed) throw Errors.badRequest(`Transition not allowed: ${task.statusKey} -> ${toStatusKey}`);
  }

  const completedAt = to.isFinal ? new Date() : null;
  const [updated] = await db.update(tasks).set({ statusId: to.id, statusKey: to.key, completedAt, updatedAt: new Date() }).where(eq(tasks.id, taskId)).returning();
  await logTask(db, taskId, userId, "task.transitioned", { from: task.statusKey, to: to.key });
  return { ...updated!, isOverdue: isOverdue(updated!) };
}

export async function addTaskComment(userId: string, taskId: string, body: string) {
  const db = getDb();
  const task = (await db.select().from(tasks).where(and(eq(tasks.id, taskId), isNull(tasks.deletedAt))).limit(1))[0];
  if (!task) throw Errors.notFound("Task not found");
  await requireProjectAccess(userId, task.projectId);
  const [comment] = await db.insert(taskComments).values({ taskId, authorUserId: userId, body }).returning();
  await logTask(db, taskId, userId, "task.commented");
  const author = (await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.id, userId)).limit(1))[0];
  return { ...comment!, author };
}

export async function listMyTasks(userId: string, workspaceId: string) {
  const db = getDb();
  const wm = (await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId), eq(workspaceMembers.status, "ACTIVE"))).limit(1))[0];
  if (!wm) throw Errors.forbidden();
  const rows = await db.select().from(tasks).where(and(eq(tasks.workspaceId, workspaceId), eq(tasks.assigneeUserId, userId), isNull(tasks.deletedAt))).orderBy(desc(tasks.createdAt));
  return rows.map((t) => ({ ...t, isOverdue: isOverdue(t) }));
}

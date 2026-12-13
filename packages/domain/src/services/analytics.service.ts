import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { getDb, tasks, projects, workspaceMembers } from "@workpulse/database";
import { Errors } from "@workpulse/shared";

function isOverdueSql() {
  // overdue = has due date, not done, due date < today
  return sql<boolean>`(${tasks.dueDate} is not null and ${tasks.completedAt} is null and ${tasks.statusKey} <> 'DONE' and ${tasks.dueDate} < current_date)`;
}

export async function getWorkspaceAnalytics(userId: string, workspaceId: string) {
  const db = getDb();
  const wm = (await db.select().from(workspaceMembers).where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.userId, userId), eq(workspaceMembers.status, "ACTIVE"))).limit(1))[0];
  if (!wm) throw Errors.forbidden();

  const allTasks = await db.select().from(tasks).where(and(eq(tasks.workspaceId, workspaceId), isNull(tasks.deletedAt)));
  const allProjects = await db.select().from(projects).where(and(eq(projects.workspaceId, workspaceId), isNull(projects.deletedAt)));

  const total = allTasks.length;
  const completed = allTasks.filter((t) => t.statusKey === "DONE" || t.completedAt).length;
  const inProgress = allTasks.filter((t) => t.statusKey === "IN_PROGRESS").length;
  const pending = allTasks.filter((t) => !t.completedAt && t.statusKey !== "DONE").length;
  const overdue = allTasks.filter((t) => t.dueDate && !t.completedAt && t.statusKey !== "DONE" && t.dueDate < new Date().toISOString().slice(0, 10)).length;
  const myTasks = allTasks.filter((t) => t.assigneeUserId === userId);
  const myOverdue = myTasks.filter((t) => t.dueDate && !t.completedAt && t.statusKey !== "DONE" && t.dueDate < new Date().toISOString().slice(0, 10)).length;

  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);
  const overdueRate = total === 0 ? 0 : Math.round((overdue / total) * 100);

  return {
    totals: { projects: allProjects.length, tasks: total, completed, pending, inProgress, overdue },
    personal: {
      assigned: myTasks.length,
      completed: myTasks.filter((t) => t.statusKey === "DONE" || t.completedAt).length,
      pending: myTasks.filter((t) => !t.completedAt && t.statusKey !== "DONE").length,
      overdue: myOverdue,
      inProgress: myTasks.filter((t) => t.statusKey === "IN_PROGRESS").length,
    },
    rates: { completionRate, overdueRate },
    // No fabricated trends; trends require snapshots over time (Phase 9/metrics snapshots).
    trendsAvailable: false,
  };
}

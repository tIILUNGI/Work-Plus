import { Hono } from "hono";
import { handle } from "hono/netlify";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Context } from "hono";
import { err, ok, Errors, AppError } from "../../packages/shared/src/index";
import {
  personalRegisterSchema, organizationRegisterSchema, loginSchema,
  forgotPasswordSchema, resetPasswordSchema, verifyEmailSchema, acceptInvitationSchema,
} from "../../packages/shared/src/index";
import {
  registerPersonal, registerOrganization, login as loginService, getSessionUser, revokeSession, getMe,
  verifyEmail, requestPasswordReset, resetPassword, acceptInvitation,
  listMyWorkspaces, getOrganizationByWorkspace, listMembers, createInvitation, listInvitations,
  createProject, listProjects, getProject,
  createTask, listTasks, getTask, updateTask, selfAssignTask, assignTask, transitionTask, addTaskComment, listMyTasks,
  getWorkspaceAnalytics,
} from "../../packages/domain/src/index";
import { z } from "zod";
import { getDb, notifications, notes, meetings } from "../../packages/database/src/index";
import { and, desc, eq } from "drizzle-orm";
import { runWorkspaceAi, isAiConfigured } from "../../packages/ai/src/index";
import type { WorkspaceAiSnapshot } from "../../packages/ai/src/index";

type Env = { Variables: { userId?: string; sessionToken?: string } };
const app = new Hono<Env>().basePath("/api/v1");

const COOKIE_NAME = process.env.AUTH_COOKIE_NAME ?? "wp_session";
const isProd = process.env.NODE_ENV === "production";
const cookieOpts = (expiresAt?: Date) => ({ httpOnly: true, secure: isProd, sameSite: "Lax" as const, path: "/", ...(expiresAt ? { expires: expiresAt } : {}) });
const getReqMeta = (c: Context) => ({ ipAddress: c.req.header("x-nf-client-connection-ip") ?? c.req.header("x-forwarded-for") ?? null, userAgent: c.req.header("user-agent") ?? null });

async function parseBody<T>(c: Context, schema: { parse: (v: unknown) => T }): Promise<T> {
  let body: unknown; try { body = await c.req.json(); } catch { throw Errors.badRequest("Invalid JSON body"); }
  try { return schema.parse(body); } catch (e: any) { throw Errors.validation(e?.errors ?? e?.message, "Validation failed"); }
}
async function requireAuth(c: Context<Env>) {
  const token = getCookie(c, COOKIE_NAME);
  if (!token) throw Errors.unauthorized();
  const session = await getSessionUser(token);
  if (!session) throw Errors.unauthorized();
  c.set("userId", session.user.id); c.set("sessionToken", token);
  return session;
}

app.get("/health", (c) => c.json(ok({ status: "ok", service: "workpulse-ai" })));

// Auth
app.post("/auth/register/personal", async (c) => { authRateLimit(c, "register", 10, 10 * 60_000); const input = await parseBody(c, personalRegisterSchema); const r = await registerPersonal(input, getReqMeta(c)); setCookie(c, COOKIE_NAME, r.session.token, cookieOpts(r.session.expiresAt)); const { session, ...data } = r; return c.json(ok({ ...data, session: { expiresAt: session.expiresAt } }), 201); });
app.post("/auth/register/organization", async (c) => { authRateLimit(c, "register-org", 10, 10 * 60_000); const input = await parseBody(c, organizationRegisterSchema); const r = await registerOrganization(input, getReqMeta(c)); setCookie(c, COOKIE_NAME, r.session.token, cookieOpts(r.session.expiresAt)); const { session, ...data } = r; return c.json(ok({ ...data, session: { expiresAt: session.expiresAt } }), 201); });
app.post("/auth/login", async (c) => { authRateLimit(c, "login", 10, 60_000); const input = await parseBody(c, loginSchema); const r = await loginService(input, getReqMeta(c)); setCookie(c, COOKIE_NAME, r.session.token, cookieOpts(r.session.expiresAt)); return c.json(ok({ user: r.user, session: { expiresAt: r.session.expiresAt } })); });
app.post("/auth/logout", async (c) => { const token = getCookie(c, COOKIE_NAME); if (token) await revokeSession(token).catch(() => undefined); deleteCookie(c, COOKIE_NAME, { path: "/" }); return c.json(ok({ loggedOut: true })); });
app.get("/auth/me", async (c) => { const s = await requireAuth(c); return c.json(ok(await getMe(s.user.id))); });
app.post("/auth/verify-email", async (c) => { const { token } = await parseBody(c, verifyEmailSchema); return c.json(ok(await verifyEmail(token))); });
app.post("/auth/forgot-password", async (c) => { authRateLimit(c, "forgot", 5, 10 * 60_000); const { email } = await parseBody(c, forgotPasswordSchema); return c.json(ok(await requestPasswordReset(email))); });
app.post("/auth/reset-password", async (c) => { authRateLimit(c, "reset", 10, 10 * 60_000); const { token, password } = await parseBody(c, resetPasswordSchema); return c.json(ok(await resetPassword(token, password))); });
app.post("/auth/invitations/accept", async (c) => { const input = await parseBody(c, acceptInvitationSchema); const r = await acceptInvitation(input.token, { name: input.name, password: input.password }); setCookie(c, COOKIE_NAME, r.session.token, cookieOpts(r.session.expiresAt)); const { session, ...data } = r; return c.json(ok({ ...data, session: { expiresAt: session.expiresAt } })); });

// Workspaces / org
app.get("/workspaces", async (c) => { const s = await requireAuth(c); return c.json(ok(await listMyWorkspaces(s.user.id))); });
app.get("/workspaces/:id/organization", async (c) => { const s = await requireAuth(c); return c.json(ok(await getOrganizationByWorkspace(s.user.id, c.req.param("id")))); });
app.get("/workspaces/:id/members", async (c) => { const s = await requireAuth(c); return c.json(ok(await listMembers(s.user.id, c.req.param("id")))); });
app.get("/workspaces/:id/invitations", async (c) => { const s = await requireAuth(c); return c.json(ok(await listInvitations(s.user.id, c.req.param("id")))); });
app.post("/workspaces/:id/invitations", async (c) => { const s = await requireAuth(c); const body = await parseBody(c, z.object({ email: z.string().email(), role: z.enum(["ADMIN","MANAGER","MEMBER","GUEST"]) })); return c.json(ok(await createInvitation(s.user.id, c.req.param("id"), body as any)), 201); });

// Projects
app.get("/workspaces/:workspaceId/projects", async (c) => { const s = await requireAuth(c); return c.json(ok(await listProjects(s.user.id, c.req.param("workspaceId")))); });
app.post("/workspaces/:workspaceId/projects", async (c) => {
  const s = await requireAuth(c);
  const body = await parseBody(c, z.object({ name: z.string().min(2).max(160), description: z.string().max(4000).optional(), type: z.enum(["PERSONAL","SHARED","DEPARTMENT","TEAM"]).optional(), visibility: z.enum(["PRIVATE","INTERNAL","TEAM","DEPARTMENT"]).optional(), priority: z.string().optional(), startDate: z.string().optional(), dueDate: z.string().optional() }));
  return c.json(ok(await createProject(s.user.id, { workspaceId: c.req.param("workspaceId"), ...body })), 201);
});
app.get("/projects/:id", async (c) => { const s = await requireAuth(c); return c.json(ok(await getProject(s.user.id, c.req.param("id")))); });

// Tasks
app.get("/projects/:projectId/tasks", async (c) => { const s = await requireAuth(c); return c.json(ok(await listTasks(s.user.id, c.req.param("projectId")))); });
app.post("/projects/:projectId/tasks", async (c) => {
  const s = await requireAuth(c);
  const body = await parseBody(c, z.object({ title: z.string().min(1).max(240), description: z.string().max(8000).optional(), priority: z.enum(["LOW","MEDIUM","HIGH","URGENT"]).optional(), dueDate: z.string().optional(), startDate: z.string().optional(), assigneeUserId: z.string().uuid().nullable().optional(), statusKey: z.string().optional() }));
  return c.json(ok(await createTask(s.user.id, c.req.param("projectId"), body)), 201);
});
app.get("/tasks/:id", async (c) => { const s = await requireAuth(c); return c.json(ok(await getTask(s.user.id, c.req.param("id")))); });
app.patch("/tasks/:id", async (c) => {
  const s = await requireAuth(c);
  const body = await parseBody(c, z.object({ title: z.string().min(1).max(240).optional(), description: z.string().max(8000).nullable().optional(), priority: z.enum(["LOW","MEDIUM","HIGH","URGENT"]).optional(), dueDate: z.string().nullable().optional(), startDate: z.string().nullable().optional(), statusKey: z.string().optional() }));
  return c.json(ok(await updateTask(s.user.id, c.req.param("id"), body)));
});
app.post("/tasks/:id/self-assign", async (c) => { const s = await requireAuth(c); return c.json(ok(await selfAssignTask(s.user.id, c.req.param("id")))); });
app.post("/tasks/:id/assign", async (c) => { const s = await requireAuth(c); const body = await parseBody(c, z.object({ userId: z.string().uuid() })); return c.json(ok(await assignTask(s.user.id, c.req.param("id"), body.userId))); });
app.post("/tasks/:id/transition", async (c) => { const s = await requireAuth(c); const body = await parseBody(c, z.object({ statusKey: z.string().min(1) })); return c.json(ok(await transitionTask(s.user.id, c.req.param("id"), body.statusKey))); });
app.get("/tasks/:id/comments", async (c) => { const s = await requireAuth(c); const t = await getTask(s.user.id, c.req.param("id")); return c.json(ok(t.comments)); });
app.post("/tasks/:id/comments", async (c) => { const s = await requireAuth(c); const body = await parseBody(c, z.object({ body: z.string().min(1).max(4000) })); return c.json(ok(await addTaskComment(s.user.id, c.req.param("id"), body.body)), 201); });
app.get("/tasks/:id/activity", async (c) => { const s = await requireAuth(c); const t = await getTask(s.user.id, c.req.param("id")); return c.json(ok(t.activity)); });

// My tasks / analytics
app.get("/workspaces/:workspaceId/my-tasks", async (c) => { const s = await requireAuth(c); return c.json(ok(await listMyTasks(s.user.id, c.req.param("workspaceId")))); });
app.get("/workspaces/:workspaceId/analytics", async (c) => { const s = await requireAuth(c); return c.json(ok(await getWorkspaceAnalytics(s.user.id, c.req.param("workspaceId")))); });

// Notes
app.get("/workspaces/:workspaceId/notes", async (c) => {
  const s = await requireAuth(c); const wsId = c.req.param("workspaceId"); const db = getDb();
  return c.json(ok(await db.select().from(notes).where(eq(notes.workspaceId, wsId)).orderBy(desc(notes.updatedAt))));
});
app.post("/workspaces/:workspaceId/notes", async (c) => {
  const s = await requireAuth(c); const wsId = c.req.param("workspaceId"); const db = getDb();
  const body = await parseBody(c, z.object({ title: z.string().min(1).max(200), content: z.string().max(50000).optional() }));
  const [row] = await db.insert(notes).values({ workspaceId: wsId, authorUserId: s.user.id, title: body.title, content: body.content ?? "" }).returning();
  return c.json(ok(row), 201);
});
app.patch("/workspaces/:workspaceId/notes/:noteId", async (c) => {
  const s = await requireAuth(c); const wsId = c.req.param("workspaceId"); const noteId = c.req.param("noteId"); const db = getDb();
  const body = await parseBody(c, z.object({ title: z.string().min(1).max(200).optional(), content: z.string().max(50000).optional() }));
  const [row] = await db.update(notes).set({ ...body, updatedAt: new Date() }).where(and(eq(notes.id, noteId), eq(notes.workspaceId, wsId))).returning();
  if (!row) throw Errors.notFound("Nota n?o encontrada");
  return c.json(ok(row));
});
app.delete("/workspaces/:workspaceId/notes/:noteId", async (c) => {
  const s = await requireAuth(c); const wsId = c.req.param("workspaceId"); const noteId = c.req.param("noteId"); const db = getDb();
  await db.delete(notes).where(and(eq(notes.id, noteId), eq(notes.workspaceId, wsId)));
  return c.json(ok({ deleted: true }));
});

// Meetings
app.get("/workspaces/:workspaceId/meetings", async (c) => {
  const s = await requireAuth(c); const wsId = c.req.param("workspaceId"); const db = getDb();
  return c.json(ok(await db.select().from(meetings).where(eq(meetings.workspaceId, wsId)).orderBy(desc(meetings.createdAt))));
});
app.post("/workspaces/:workspaceId/meetings", async (c) => {
  const s = await requireAuth(c); const wsId = c.req.param("workspaceId"); const db = getDb();
  const body = await parseBody(c, z.object({ title: z.string().min(1).max(200), description: z.string().max(2000).optional(), scheduledAt: z.string().nullable().optional() }));
  const code = Math.random().toString(36).slice(2,8) + "-" + Math.random().toString(36).slice(2,6);
  const [row] = await db.insert(meetings).values({ workspaceId: wsId, code, title: body.title, description: body.description ?? "", scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : null, createdByUserId: s.user.id }).returning();
  return c.json(ok(row), 201);
});
app.delete("/workspaces/:workspaceId/meetings/:meetingId", async (c) => {
  const s = await requireAuth(c); const wsId = c.req.param("workspaceId"); const meetingId = c.req.param("meetingId"); const db = getDb();
  await db.delete(meetings).where(and(eq(meetings.id, meetingId), eq(meetings.workspaceId, wsId)));
  return c.json(ok({ deleted: true }));
});
// Public meeting lookup (no auth) - allows joining by link
app.get("/meetings/code/:code", async (c) => {
  const db = getDb(); const code = c.req.param("code");
  const [row] = await db.select().from(meetings).where(eq(meetings.code, code)).limit(1);
  if (!row) throw Errors.notFound("Reuni?o n?o encontrada");
  return c.json(ok({ code: row.code, title: row.title, description: row.description, scheduledAt: row.scheduledAt }));
});

// AI (Netlify AI Gateway)
const rateHits = new Map<string, { count: number; resetAt: number }>();
function rateLimit(key: string, limit: number, windowMs: number, message: string) {
  const now = Date.now();
  const entry = rateHits.get(key);
  if (!entry || entry.resetAt < now) { rateHits.set(key, { count: 1, resetAt: now + windowMs }); return; }
  entry.count += 1;
  if (entry.count > limit) throw Errors.tooManyRequests(message);
}
function aiRateLimit(key: string, limit = 20, windowMs = 60_000) {
  return rateLimit(key, limit, windowMs, "AI rate limit exceeded. Please wait a moment and try again.");
}
function authRateLimit(c: any, scope: string, limit: number, windowMs: number) {
  const ip = c.req.header("x-nf-client-connection-ip") || c.req.header("x-forwarded-for") || "unknown";
  return rateLimit(`auth:${scope}:${ip}`, limit, windowMs, "Too many attempts. Please wait and try again.");
}

async function buildWorkspaceSnapshot(userId: string, workspaceId: string): Promise<WorkspaceAiSnapshot> {
  const wsList = await listMyWorkspaces(userId);
  const ws = wsList.find((w: any) => w.id === workspaceId);
  if (!ws) throw Errors.forbidden("You do not have access to this workspace");

  const projects = await listProjects(userId, workspaceId).catch(() => [] as any[]);
  const tasksNested = await Promise.all(
    (projects as any[]).slice(0, 20).map(async (p: any) => {
      const rows = await listTasks(userId, p.id).catch(() => [] as any[]);
      return (rows as any[]).map((t: any) => ({
        id: t.id,
        title: t.title,
        status: t.statusKey ?? t.status ?? "UNKNOWN",
        priority: t.priority ?? "MEDIUM",
        dueDate: t.dueDate ?? null,
        assigneeName: t.assignee?.name ?? t.assigneeName ?? null,
        projectName: p.name,
        completed: Boolean(t.completedAt) || t.statusKey === "DONE",
      }));
    })
  );
  const members = await listMembers(userId, workspaceId).catch(() => [] as any[]);

  return {
    workspace: { id: ws.id, name: ws.name, type: ws.type },
    projects: (projects as any[]).slice(0, 30).map((p: any) => ({ id: p.id, name: p.name, status: p.status ?? null, dueDate: p.dueDate ?? null })),
    tasks: tasksNested.flat().slice(0, 120),
    membersCount: (members as any[]).length,
  };
}

app.post("/workspaces/:id/ai", async (c) => {
  const s = await requireAuth(c);
  const workspaceId = c.req.param("id");
  aiRateLimit(`${s.user.id}:${workspaceId}`);
  const body = await parseBody(c, z.object({
    prompt: z.string().max(4000).optional().default(""),
    lang: z.enum(["pt", "en"]).optional().default("pt"),
    action: z.enum(["assistant", "project_summary", "task_insights", "risk_analysis"]).optional().default("assistant"),
  }));

  if (!isAiConfigured()) {
    throw new AppError("AI_NOT_CONFIGURED", 503, "AI Gateway is not configured for this environment. Enable Netlify AI Gateway or set OPENAI_API_KEY/OPENAI_BASE_URL.");
  }

  const snapshot = await buildWorkspaceSnapshot(s.user.id, workspaceId);
  const result = await runWorkspaceAi({ action: body.action, prompt: body.prompt, locale: body.lang, snapshot });
  return c.json(ok(result));
});

app.post("/workspaces/:id/ai/summary", async (c) => {
  const s = await requireAuth(c);
  const workspaceId = c.req.param("id");
  aiRateLimit(`${s.user.id}:${workspaceId}:summary`);
  const body = await parseBody(c, z.object({ lang: z.enum(["pt", "en"]).optional().default("pt"), prompt: z.string().max(4000).optional().default("") }));
  if (!isAiConfigured()) throw new AppError("AI_NOT_CONFIGURED", 503, "AI Gateway is not configured for this environment.");
  const snapshot = await buildWorkspaceSnapshot(s.user.id, workspaceId);
  const result = await runWorkspaceAi({ action: "project_summary", prompt: body.prompt, locale: body.lang, snapshot });
  return c.json(ok(result));
});

app.post("/workspaces/:id/ai/risks", async (c) => {
  const s = await requireAuth(c);
  const workspaceId = c.req.param("id");
  aiRateLimit(`${s.user.id}:${workspaceId}:risks`);
  const body = await parseBody(c, z.object({ lang: z.enum(["pt", "en"]).optional().default("pt"), prompt: z.string().max(4000).optional().default("") }));
  if (!isAiConfigured()) throw new AppError("AI_NOT_CONFIGURED", 503, "AI Gateway is not configured for this environment.");
  const snapshot = await buildWorkspaceSnapshot(s.user.id, workspaceId);
  const result = await runWorkspaceAi({ action: "risk_analysis", prompt: body.prompt, locale: body.lang, snapshot });
  return c.json(ok(result));
});

app.get("/ai/status", async (c) => {
  await requireAuth(c);
  return c.json(ok({ configured: isAiConfigured(), provider: "netlify-ai-gateway", model: process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini" }));
});

// Notifications (simple)
app.get("/notifications", async (c) => {
  const s = await requireAuth(c);
  const db = getDb();
  const rows = await db.select().from(notifications).where(eq(notifications.userId, s.user.id)).orderBy(desc(notifications.createdAt)).limit(50);
  return c.json(ok(rows));
});
app.patch("/notifications/:id/read", async (c) => {
  const s = await requireAuth(c);
  const db = getDb();
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.id, c.req.param("id")), eq(notifications.userId, s.user.id)));
  return c.json(ok({ read: true }));
});

app.notFound((c) => c.json(err("NOT_FOUND", "Route not found"), 404));
app.onError((error: Error, c) => {
  if (error instanceof AppError) return c.json(err(error.code, error.message, error.details), error.status as 400);
  console.error("[api_error]", { message: error.message, stack: error.stack });
  return c.json(err("INTERNAL_ERROR", "Internal server error"), 500);
});

export default handle(app);

export const config = {
  path: "/api/*",
};

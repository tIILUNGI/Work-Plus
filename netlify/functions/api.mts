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
import { getDb, notifications } from "../../packages/database/src/index";
import { and, desc, eq } from "drizzle-orm";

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
app.post("/auth/register/personal", async (c) => { const input = await parseBody(c, personalRegisterSchema); const r = await registerPersonal(input, getReqMeta(c)); setCookie(c, COOKIE_NAME, r.session.token, cookieOpts(r.session.expiresAt)); const { session, ...data } = r; return c.json(ok({ ...data, session: { expiresAt: session.expiresAt } }), 201); });
app.post("/auth/register/organization", async (c) => { const input = await parseBody(c, organizationRegisterSchema); const r = await registerOrganization(input, getReqMeta(c)); setCookie(c, COOKIE_NAME, r.session.token, cookieOpts(r.session.expiresAt)); const { session, ...data } = r; return c.json(ok({ ...data, session: { expiresAt: session.expiresAt } }), 201); });
app.post("/auth/login", async (c) => { const input = await parseBody(c, loginSchema); const r = await loginService(input, getReqMeta(c)); setCookie(c, COOKIE_NAME, r.session.token, cookieOpts(r.session.expiresAt)); return c.json(ok({ user: r.user, session: { expiresAt: r.session.expiresAt } })); });
app.post("/auth/logout", async (c) => { const token = getCookie(c, COOKIE_NAME); if (token) await revokeSession(token).catch(() => undefined); deleteCookie(c, COOKIE_NAME, { path: "/" }); return c.json(ok({ loggedOut: true })); });
app.get("/auth/me", async (c) => { const s = await requireAuth(c); return c.json(ok(await getMe(s.user.id))); });
app.post("/auth/verify-email", async (c) => { const { token } = await parseBody(c, verifyEmailSchema); return c.json(ok(await verifyEmail(token))); });
app.post("/auth/forgot-password", async (c) => { const { email } = await parseBody(c, forgotPasswordSchema); return c.json(ok(await requestPasswordReset(email))); });
app.post("/auth/reset-password", async (c) => { const { token, password } = await parseBody(c, resetPasswordSchema); return c.json(ok(await resetPassword(token, password))); });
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

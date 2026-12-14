import { getCookie } from "hono/cookie";
import { getSessionUser, listMyWorkspaces, listProjects, listTasks, listMembers } from "../../packages/domain/src/index";
import { Errors, AppError } from "../../packages/shared/src/index";
import { isAiConfigured, runWorkspaceAi } from "../../packages/ai/src/index";
import type { WorkspaceAiSnapshot, AiAction } from "../../packages/ai/src/index";

const COOKIE_NAME = process.env.AUTH_COOKIE_NAME ?? "wp_session";

const hits = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) { hits.set(key, { count: 1, resetAt: now + windowMs }); return; }
  entry.count += 1;
  if (entry.count > limit) throw Errors.tooManyRequests("AI rate limit exceeded. Please wait a moment and try again.");
}

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}
export function ok<T>(data: T, status = 200) { return json({ success: true, data }, status); }
export function err(code: string, message: string, details?: unknown, status = 400) {
  return json({ success: false, error: { code, message, details } }, status);
}

export async function requireUser(req: Request) {
  const cookie = req.headers.get("cookie") ?? "";
  // minimal cookie parse
  const match = cookie.split(/;\s*/).find((p) => p.startsWith(`${COOKIE_NAME}=`));
  const token = match ? decodeURIComponent(match.slice(COOKIE_NAME.length + 1)) : null;
  if (!token) throw Errors.unauthorized();
  const session = await getSessionUser(token);
  if (!session) throw Errors.unauthorized();
  return session.user;
}

export async function buildSnapshot(userId: string, workspaceId: string): Promise<WorkspaceAiSnapshot> {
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

export async function handleAiRequest(req: Request, forcedAction: AiAction) {
  if (req.method !== "POST") return err("METHOD_NOT_ALLOWED", "Use POST", undefined, 405);
  try {
    const user = await requireUser(req);
    const body = await req.json().catch(() => ({} as any));
    const workspaceId = String(body?.workspaceId || "");
    if (!workspaceId) return err("VALIDATION_ERROR", "workspaceId is required", undefined, 400);
    const prompt = String(body?.prompt || "").slice(0, 4000);
    const locale = body?.lang === "en" ? "en" : "pt";
    rateLimit(`${user.id}:${forcedAction}:${workspaceId}`);
    if (!isAiConfigured()) {
      return err("AI_NOT_CONFIGURED", "AI Gateway is not configured for this environment. Enable Netlify AI Gateway or set OPENAI_API_KEY/OPENAI_BASE_URL.", undefined, 503);
    }
    const snapshot = await buildSnapshot(user.id, workspaceId);
    const result = await runWorkspaceAi({ action: forcedAction, prompt, locale, snapshot });
    return ok(result);
  } catch (e: any) {
    if (e instanceof AppError) return err(e.code, e.message, e.details, e.status);
    const status = Number(e?.status) || 500;
    const code = e?.code || "AI_ERROR";
    const message = e?.message || "AI request failed";
    return err(code, message, undefined, status);
  }
}

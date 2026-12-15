import { mockRequest } from "./mockApi";

export type ApiError = { code: string; message: string; details?: unknown };

export class ApiRequestError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const DEMO_MODE_KEY = "workplus_demo_mode";
let sessionDemoFallback = false;

export function isDemoMode() {
  if (sessionDemoFallback) return true;
  try {
    return localStorage.getItem(DEMO_MODE_KEY) === "1";
  } catch {
    return false;
  }
}
export function setDemoMode(v: boolean) {
  sessionDemoFallback = v;
  try {
    localStorage.setItem(DEMO_MODE_KEY, v ? "1" : "0");
  } catch {
    /* storage indisponível */
  }
}
export function clearSessionDemoFallback() {
  sessionDemoFallback = false;
}

async function demoRequest<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    return await mockRequest<T>(path, init);
  } catch (e: any) {
    if (e instanceof ApiRequestError) throw e;
    const status = typeof e?.status === "number" ? e.status : 400;
    throw new ApiRequestError(status, e?.code ?? "DEMO_ERROR", e?.message ?? "Operação inválida no modo demo");
  }
}

function shouldFallbackToDemo(resStatus: number, contentType: string) {
  if (!contentType.includes("application/json")) return true;
  if (resStatus >= 500) return true; // backend quebrado/sem env/DB
  return false;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Modo demo explícito (persistido) ou fallback automático de sessão.
  if (isDemoMode()) return demoRequest<T>(path, init);

  try {
    const res = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      credentials: "include",
    });

    const contentType = res.headers.get("content-type") ?? "";
    if (shouldFallbackToDemo(res.status, contentType)) {
      // Fallback automático só para esta sessão (tenta backend de novo no próximo carregamento).
      sessionDemoFallback = true;
      return demoRequest<T>(path, init);
    }

    const json = await res.json().catch(() => null);
    if (!json || !json.success) {
      const e = json?.error;
      if (res.status >= 500) {
        sessionDemoFallback = true;
        return demoRequest<T>(path, init);
      }
      throw new ApiRequestError(res.status, e?.code ?? "REQUEST_FAILED", e?.message ?? "O pedido falhou", e?.details);
    }
    return json.data as T;
  } catch (e: any) {
    if (e instanceof ApiRequestError) throw e;
    // Erro de rede / backend indisponível -> fallback frontend-only.
    sessionDemoFallback = true;
    return demoRequest<T>(path, init);
  }
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

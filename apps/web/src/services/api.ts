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
export function isDemoMode() {
  try {
    return localStorage.getItem(DEMO_MODE_KEY) === "1";
  } catch {
    return false;
  }
}
export function setDemoMode(v: boolean) {
  try {
    localStorage.setItem(DEMO_MODE_KEY, v ? "1" : "0");
  } catch {
    /* storage indisponível */
  }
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // Modo demo local (localStorage) quando ativado, ou fallback automático se API indisponível.
  if (isDemoMode()) return demoRequest<T>(path, init);

  try {
    const res = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
      credentials: "include",
    });

    const contentType = res.headers.get("content-type") ?? "";
    // Sem API real (proxy devolve HTML/5xx) → ativa o modo demo e responde localmente.
    if (!contentType.includes("application/json")) {
      setDemoMode(true);
      return demoRequest<T>(path, init);
    }

    const json = await res.json().catch(() => null);
    if (!json || !json.success) {
      const e = json?.error;
      // Se a API real respondeu erro de servidor (ex.: DB/env não configurado em produção),
      // ativa fallback demo para manter o produto utilizável.
      if (res.status >= 500) {
        setDemoMode(true);
        return demoRequest<T>(path, init);
      }
      throw new ApiRequestError(res.status, e?.code ?? "REQUEST_FAILED", e?.message ?? "O pedido falhou", e?.details);
    }
    return json.data as T;
  } catch (e: any) {
    if (e instanceof ApiRequestError) throw e;
    // Erro de rede → demo local.
    setDemoMode(true);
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

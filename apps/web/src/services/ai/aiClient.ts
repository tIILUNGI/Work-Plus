import { api } from "../api";
import type { AiResponse, AiAction } from "./aiTypes";

export async function askWorkspaceAi(params: {
  workspaceId: string;
  prompt: string;
  lang: "pt" | "en";
  action?: AiAction;
}): Promise<AiResponse> {
  return api.post<AiResponse>(`/api/v1/workspaces/${params.workspaceId}/ai`, {
    prompt: params.prompt,
    lang: params.lang,
    action: params.action ?? "assistant",
  });
}

export async function getWorkspaceAiSummary(workspaceId: string, lang: "pt" | "en", prompt = "") {
  return api.post<AiResponse>(`/api/v1/workspaces/${workspaceId}/ai/summary`, { prompt, lang });
}

export async function getWorkspaceAiRisks(workspaceId: string, lang: "pt" | "en", prompt = "") {
  return api.post<AiResponse>(`/api/v1/workspaces/${workspaceId}/ai/risks`, { prompt, lang });
}

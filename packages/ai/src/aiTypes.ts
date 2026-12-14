export type AiRole = "system" | "user" | "assistant";

export type AiMessage = {
  role: AiRole;
  content: string;
};

export type AiAction = "assistant" | "project_summary" | "task_insights" | "risk_analysis";

export type AiRequestContext = {
  workspaceId?: string;
  projectId?: string;
  taskId?: string;
  locale?: "pt" | "en";
  userId: string;
};

export type AiResult = {
  reply: string;
  action: AiAction;
  model: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
  provider: "netlify-ai-gateway";
};

export type WorkspaceAiSnapshot = {
  workspace: { id: string; name: string; type: string };
  projects: Array<{ id: string; name: string; status?: string | null; dueDate?: string | null }>;
  tasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    dueDate?: string | null;
    assigneeName?: string | null;
    projectName?: string | null;
    completed?: boolean;
  }>;
  membersCount: number;
};

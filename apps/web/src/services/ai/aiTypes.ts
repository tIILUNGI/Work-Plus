export type AiAction = "assistant" | "project_summary" | "task_insights" | "risk_analysis";

export type AiResponse = {
  reply: string;
  action: AiAction;
  model: string;
  provider: "netlify-ai-gateway";
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
    totalTokens?: number;
  };
};

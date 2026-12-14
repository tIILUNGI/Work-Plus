import { getOpenAIClient, getAiConfig } from "./aiClient";
import type { AiAction, AiMessage, AiResult, WorkspaceAiSnapshot } from "./aiTypes";

function systemPrompt(locale: "pt" | "en") {
  if (locale === "en") {
    return [
      "You are WORK+, an AI assistant inside a work management platform.",
      "Help users understand projects, tasks, risks, priorities and next actions.",
      "Use only the context provided. Do not invent data, people, dates or metrics.",
      "If information is missing, say so clearly.",
      "Never change tasks, projects, assignments or deadlines. Recommendations are suggestions only.",
      "Be clear, practical and concise. Use short sections/bullets when useful.",
      "Reply in English.",
    ].join(" ");
  }
  return [
    "Você é o WORK+, um assistente de IA dentro de uma plataforma de gestão de trabalho.",
    "Ajude os utilizadores a entender projetos, tarefas, riscos, prioridades e próximos passos.",
    "Use apenas o contexto fornecido. Não invente dados, pessoas, datas ou métricas.",
    "Se faltar informação, diga isso claramente.",
    "Nunca altere tarefas, projetos, responsáveis ou prazos. Recomendações são apenas sugestões.",
    "Seja claro, prático e conciso. Use secções/listas curtas quando útil.",
    "Responda em português.",
  ].join(" ");
}

function formatSnapshot(snapshot: WorkspaceAiSnapshot) {
  const lines: string[] = [];
  lines.push(`WORKSPACE: ${snapshot.workspace.name} (${snapshot.workspace.type})`);
  lines.push(`MEMBERS: ${snapshot.membersCount}`);
  lines.push(`PROJECTS (${snapshot.projects.length}):`);
  for (const p of snapshot.projects.slice(0, 30)) {
    lines.push(`- ${p.name} | status=${p.status ?? "n/a"} | due=${p.dueDate ?? "n/a"}`);
  }
  lines.push(`TASKS (${snapshot.tasks.length}):`);
  for (const t of snapshot.tasks.slice(0, 80)) {
    lines.push(
      `- [${t.status}] [${t.priority}] ${t.title} | project=${t.projectName ?? "n/a"} | assignee=${t.assigneeName ?? "unassigned"} | due=${t.dueDate ?? "n/a"}`
    );
  }
  return lines.join("\n");
}

function buildUserPrompt(action: AiAction, userPrompt: string, snapshot: WorkspaceAiSnapshot, locale: "pt" | "en") {
  const header =
    action === "project_summary"
      ? (locale === "en" ? "Generate a project/workspace summary." : "Gera um resumo do projeto/workspace.")
      : action === "task_insights"
      ? (locale === "en" ? "Provide task insights and next actions." : "Fornece insights sobre tarefas e próximos passos.")
      : action === "risk_analysis"
      ? (locale === "en" ? "Analyze risks, delays and bottlenecks." : "Analisa riscos, atrasos e bloqueios.")
      : (locale === "en" ? "Answer the user's question." : "Responde à pergunta do utilizador.");

  return [
    header,
    userPrompt ? `USER_REQUEST: ${userPrompt}` : "",
    "CONTEXT:",
    formatSnapshot(snapshot),
  ].filter(Boolean).join("\n\n");
}

export async function runWorkspaceAi(args: {
  action: AiAction;
  prompt?: string;
  locale?: "pt" | "en";
  snapshot: WorkspaceAiSnapshot;
}): Promise<AiResult> {
  const locale = args.locale === "en" ? "en" : "pt";
  const prompt = (args.prompt ?? "").trim().slice(0, 4000);
  const client = getOpenAIClient();
  const { model } = getAiConfig();

  const messages: AiMessage[] = [
    { role: "system", content: systemPrompt(locale) },
    { role: "user", content: buildUserPrompt(args.action, prompt, args.snapshot, locale) },
  ];

  const response = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.3,
    max_tokens: 700,
  });

  const reply = response.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    const err = new Error(locale === "en" ? "AI returned an empty response." : "A IA devolveu uma resposta vazia.");
    (err as any).code = "AI_EMPTY_RESPONSE";
    (err as any).status = 502;
    throw err;
  }

  return {
    reply,
    action: args.action,
    model: response.model || model,
    usage: {
      inputTokens: response.usage?.prompt_tokens,
      outputTokens: response.usage?.completion_tokens,
      totalTokens: response.usage?.total_tokens,
    },
    provider: "netlify-ai-gateway",
  };
}

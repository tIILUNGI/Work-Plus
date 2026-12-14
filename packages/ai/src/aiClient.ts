import OpenAI from "openai";

export const DEFAULT_AI_MODEL = process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";

let _client: OpenAI | null = null;

export function getAiConfig() {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const baseURL = process.env.OPENAI_BASE_URL?.trim();
  return { apiKey, baseURL, model: DEFAULT_AI_MODEL };
}

export function isAiConfigured() {
  const { apiKey } = getAiConfig();
  return Boolean(apiKey);
}

export function getOpenAIClient() {
  if (_client) return _client;
  const { apiKey, baseURL } = getAiConfig();
  if (!apiKey) {
    const err = new Error(
      "AI is not configured. In Netlify, enable AI Gateway for this site. For local development, run with Netlify CLI (netlify dev) or set OPENAI_API_KEY/OPENAI_BASE_URL."
    );
    (err as any).code = "AI_NOT_CONFIGURED";
    (err as any).status = 503;
    throw err;
  }
  _client = new OpenAI({
    apiKey,
    ...(baseURL ? { baseURL } : {}),
    timeout: 25_000,
    maxRetries: 1,
  });
  return _client;
}

export function resetAiClientForTests() {
  _client = null;
}

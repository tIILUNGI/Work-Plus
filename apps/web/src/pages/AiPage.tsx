import { useState } from "react";
import { BrainCircuit, Send, Sparkles } from "lucide-react";
import { askWorkspaceAi } from "../services/ai/aiService";
import { ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { useT } from "../i18n";
import { Card, PageHeader, SectionHeading } from "../components/ui";

export function AiPage() {
  const { t, lang } = useT();
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ model?: string; provider?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask(customPrompt?: string) {
    if (!ws) return;
    const q = (customPrompt ?? prompt).trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const res = await askWorkspaceAi({ workspaceId: ws.id, prompt: q, lang, action: "assistant" });
      setAnswer(res.reply);
      setMeta({ model: res.model, provider: res.provider });
      if (customPrompt) setPrompt(customPrompt);
    } catch (e: any) {
      if (e instanceof ApiRequestError && e.code === "AI_NOT_CONFIGURED") {
        setError(lang === "pt"
          ? "A liga??o AI n?o est? configurada neste ambiente. No Netlify, ative o AI Gateway (ou defina OPENAI_API_KEY/OPENAI_BASE_URL)."
          : "AI is not configured in this environment. In Netlify, enable AI Gateway (or set OPENAI_API_KEY/OPENAI_BASE_URL).");
      } else {
        setError(e?.message ?? (lang === "pt" ? "Erro ao contactar a IA." : "Error contacting AI."));
      }
    } finally {
      setLoading(false);
    }
  }

  const suggestions = lang === "pt"
    ? ["Resumo do workspace", "Quais são os riscos?", "O que devo priorizar esta semana?"]
    : ["Workspace summary", "What are the risks?", "What should I prioritize this week?"];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("ai.kicker")}
        title={t("ai.titleFull")}
        subtitle={t("ai.subtitleFull")}
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="p-5 xl:col-span-7">
          <SectionHeading title={t("ai.preview")} hint={t("ai.previewHint")} />
          <div className="mt-4 space-y-3">
            <textarea
              className="input min-h-[120px] resize-none"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t("ai.inputPlaceholder").replace(" (em breve)...", "...").replace(" (coming soon)...", "...")}
            />
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button key={s} type="button" onClick={() => void ask(s)} className="btn-soft btn-sm">
                  <Sparkles size={13} /> {s}
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => void ask()} disabled={loading || !prompt.trim()} className="btn-primary disabled:opacity-50">
                <Send size={14} /> {loading ? (lang === "pt" ? "A analisar..." : "Analyzing...") : t("ai.send")}
              </button>
            </div>
            {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-200/90">{error}</div>}
            {answer && (
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-4">
                <div className="mb-2 flex items-center justify-between gap-2 text-[12px] font-semibold text-white/70">
                  <span className="flex items-center gap-2"><BrainCircuit size={14} className="text-iris-300" /> WORK+ AI</span>
                  {meta?.model && <span className="text-[10px] font-normal text-white/30">{meta.provider === "netlify-ai-gateway" ? "Netlify AI Gateway" : meta.provider} ? {meta.model}</span>}
                </div>
                <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-white/70">{answer}</pre>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-5 xl:col-span-5">
          <SectionHeading title={t("ai.capabilities")} hint={t("ai.previewHint")} />
          <ul className="mt-4 space-y-3">
            {[
              { title: t("ai.cap1.title"), desc: t("ai.cap1.desc") },
              { title: t("ai.cap2.title"), desc: t("ai.cap2.desc") },
              { title: t("ai.cap3.title"), desc: t("ai.cap3.desc") },
              { title: t("ai.cap4.title"), desc: t("ai.cap4.desc") },
            ].map((item) => (
              <li key={item.title} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
                <div className="text-[13px] font-medium text-white/80">{item.title}</div>
                <div className="mt-1 text-[12px] leading-relaxed text-white/40">{item.desc}</div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

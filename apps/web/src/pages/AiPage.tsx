import { useT } from "../i18n";
import { Link } from "react-router-dom";
import {
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  Database,
  KeyRound,
  ListChecks,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  WandSparkles,
} from "lucide-react";
import { Badge, Card, PageHeader, SectionHeading, cn } from "../components/ui";

const capabilities = [
  {
    icon: ListChecks,
    title: "Assistente de tarefas",
    text: "Transforma notas em tarefas claras, com prioridade e prazo sugeridos — sempre com confirmação.",
  },
  {
    icon: TrendingUp,
    title: "Análise de risco",
    text: "Sinaliza projetos com atrasos ou sobrecarga com base nos dados reais do workspace.",
  },
  {
    icon: ClipboardList,
    title: "Resumo semanal",
    text: "Um resumo do que avançou, do que está bloqueado e do que precisa de decisão.",
  },
  {
    icon: WandSparkles,
    title: "Produtividade da equipa",
    text: "Sugere melhorias a partir do histórico de execução, sem expor dados fora do workspace.",
  },
];

export function AiPage() {
  const { t } = useT();
  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Inteligência"
        title="IA do WORK+"
        subtitle="Assistência contextual baseada nos dados autorizados do seu espaço de trabalho."
        actions={
          <Badge tone="amber" dot>
            Provider não configurado
          </Badge>
        }
      />

      <div className="relative overflow-hidden rounded-3xl border border-brand-400/20 bg-gradient-to-br from-brand-600/90 via-brand-700/80 to-ink-900 p-6 shadow-glow sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-20" />
        <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-mint-400/20 blur-[90px]" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/70">
              <BrainCircuit size={12} /> Módulo de IA
            </span>
            <h2 className="mt-4 text-[26px] font-semibold leading-tight tracking-tight text-white sm:text-[32px]">
              Inteligência com contexto.
              <br />
              <span className="text-white/55">Nunca com métricas inventadas.</span>
            </h2>
            <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-white/55">
              Este módulo está pronto na interface, mas requer um provider de IA configurado no servidor. Até lá, não
              são apresentados resultados simulados.
            </p>
          </div>
          <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-white/15 bg-white/10 backdrop-blur sm:h-28 sm:w-28">
            <Sparkles size={40} className="text-white/80" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="p-5 xl:col-span-7">
          <SectionHeading title="Como ativar" hint="Configuração no lado do servidor" icon={KeyRound} />
          <ol className="mt-5 space-y-4">
            {[
              {
                title: "Defina o provider",
                text: "Escolha o fornecedor de IA suportado e configure as variáveis de ambiente no servidor.",
                code: "AI_PROVIDER=...\nAI_API_KEY=...",
              },
              {
                title: "Mantenha as chaves no servidor",
                text: "Nenhuma chave é exposta ao navegador. Todas as chamadas passam pela API do WORK+.",
                code: null,
              },
              {
                title: "Reveja o uso",
                text: "Cada pedido fica registado para auditoria, com os dados estritamente necessários.",
                code: null,
              },
            ].map((step, i) => (
              <li key={step.title} className="flex gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-brand-400/25 bg-brand-500/12 text-[11px] font-bold text-brand-200">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-white/85">{step.title}</div>
                  <p className="mt-1 text-[12px] leading-relaxed text-white/40">{step.text}</p>
                  {step.code && (
                    <pre className="mt-2.5 overflow-x-auto rounded-xl border border-white/[0.07] bg-ink-950/60 p-3 text-[11px] leading-relaxed text-mint-200/80">
                      {step.code}
                    </pre>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <div className="space-y-4 xl:col-span-5">
          <Card className="p-5">
            <SectionHeading title="Garantias" hint="Princípios do módulo" icon={ShieldCheck} />
            <ul className="mt-4 space-y-3">
              {[
                "Apenas dados autorizados do workspace.",
                "Ações sensíveis exigem confirmação humana.",
                "Nenhuma métrica ou resultado é inventado.",
                "Chamadas registadas para auditoria.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-white/55">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-mint-400" />
                  {item}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-white/80">
              <Database size={15} className="text-brand-300" /> Enquanto não estiver configurado
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-white/40">
              Pode continuar a usar projetos, tarefas, equipas e relatórios normalmente. A IA aparece desativada e sem
              resultados fictícios.
            </p>
            <Link to="/app/reports" className="btn-outline mt-4 w-full">
              Ver relatórios reais
            </Link>
          </Card>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/35">Capacidades previstas</h2>
          <span className="text-[10.5px] text-white/25">Requer configuração</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {capabilities.map(({ icon: Icon, title, text }) => (
            <Card key={title} className={cn("relative overflow-hidden p-5 opacity-80")}>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] text-white/35">
                <Icon size={18} />
              </span>
              <h3 className="mt-4 text-[13px] font-semibold text-white/75">{title}</h3>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/35">{text}</p>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[9.5px] uppercase tracking-wide text-white/25">
                <span className="h-1 w-1 rounded-full bg-amber-300/70" /> Indisponível
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

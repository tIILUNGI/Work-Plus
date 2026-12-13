import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Download,
  FolderKanban,
  ListChecks,
  TrendingUp,
} from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { useT } from "../i18n";
import {
  Badge,
  Bars,
  Card,
  Donut,
  EmptyState,
  PageHeader,
  Progress,
  SectionHeading,
  StatCard,
  cn,
} from "../components/ui";

type Project = {
  id: string;
  name: string;
  type: string;
  status: string;
  priority: string;
  dueDate: string | null;
};
type Task = {
  id: string;
  title: string;
  projectId: string;
  statusKey: string;
  priority: string;
  dueDate: string | null;
  isOverdue?: boolean;
  assignee?: { id: string; name: string } | null;
};

const statusLabels: Record<string, string> = {
  BACKLOG: "Backlog",
  TODO: "A fazer",
  IN_PROGRESS: "Em progresso",
  IN_REVIEW: "Em revisão",
  DONE: "Concluído",
};

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

export function ReportsPage() {
  const { t } = useT();
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ws) return;
    const workspaceId = ws.id;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const list = await api.get<Project[]>(`/api/v1/workspaces/${workspaceId}/projects`);
        const taskLists = await Promise.all(
          list.map((p) => api.get<Task[]>(`/api/v1/projects/${p.id}/tasks`).catch(() => [] as Task[])),
        );
        if (cancelled) return;
        setProjects(list);
        setTasks(taskLists.flat());
      } catch (e) {
        if (!cancelled) setError(e instanceof ApiRequestError ? e.message : "Falha ao carregar relatórios");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [ws?.id]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.statusKey === "DONE").length;
    const overdue = tasks.filter((t) => t.isOverdue).length;
    const byStatus = Object.keys(statusLabels).map((key) => ({
      label: statusLabels[key] ?? key,
      value: tasks.filter((t) => t.statusKey === key).length,
      tone: key === "DONE" ? ("green" as const) : key === "IN_PROGRESS" ? ("amber" as const) : ("blue" as const),
    }));
    return {
      total,
      completed,
      overdue,
      completionRate: total ? Math.round((completed / total) * 100) : 0,
      overdueRate: total ? Math.round((overdue / total) * 100) : 0,
      byStatus,
    };
  }, [tasks]);

  function exportCsv() {
    const header = ["Tarefa", "Projeto", "Estado", "Prioridade", "Prazo", "Responsavel", "Atrasada"];
    const rows = tasks.map((t) => [
      t.title,
      projects.find((p) => p.id === t.projectId)?.name ?? "",
      statusLabels[t.statusKey] ?? t.statusKey,
      t.priority,
      t.dueDate ?? "",
      t.assignee?.name ?? "",
      t.isOverdue ? "Sim" : "Nao",
    ]);
    const csv = [header, ...rows].map((row) => row.map((cell) => csvEscape(String(cell))).join(",")).join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `workplus-tarefas-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  const projectsWithProgress = useMemo(
    () =>
      projects.map((p) => {
        const projectTasks = tasks.filter((t) => t.projectId === p.id);
        const done = projectTasks.filter((t) => t.statusKey === "DONE").length;
        return {
          ...p,
          total: projectTasks.length,
          done,
          overdue: projectTasks.filter((t) => t.isOverdue).length,
          progress: projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0,
        };
      }),
    [projects, tasks],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Análise"
        title={t("reports.title")}
        subtitle="Indicadores operacionais calculados a partir de todas as tarefas e projetos do seu espaço de trabalho."
        actions={
          <button onClick={exportCsv} disabled={tasks.length === 0} className="btn-primary">
            <Download size={15} /> Exportar CSV
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
        <Badge tone="green" dot>Dados reais</Badge>
        <span className="text-[11.5px] text-white/40">
          Nenhuma métrica é fabricada. Os valores refletem as {stats.total} tarefas existentes neste workspace.
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/80">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ListChecks} label="Tarefas no workspace" value={stats.total} note={`${projects.length} projetos considerados`} />
        <StatCard icon={CheckCircle2} label="Tarefas concluídas" value={stats.completed} note={`${stats.completionRate}% de conclusão`} />
        <StatCard icon={CircleAlert} label="Tarefas atrasadas" value={stats.overdue} note={`${stats.overdueRate}% do total`} />
        <StatCard icon={TrendingUp} label="Projetos ativos" value={projects.filter((p) => p.status === "ACTIVE").length} note="Estado atual" />
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="p-5 xl:col-span-7">
          <SectionHeading
            title="Tarefas por estado"
            hint="Distribuição em todos os projetos"
            icon={BarChart3}
            action={<span className="text-[11px] text-white/30">{stats.total} tarefas</span>}
          />
          <div className="mt-8">
            {stats.total === 0 ? (
              <EmptyState icon={BarChart3} title="Sem dados para mostrar" description="Crie tarefas para ver a distribuição." />
            ) : (
              <>
                <Bars items={stats.byStatus} height={190} />
                <div className="mt-6 grid grid-cols-5 gap-2 border-t border-white/[0.06] pt-4">
                  {stats.byStatus.map((s) => (
                    <div key={s.label} className="text-center">
                      <div className="text-[14px] font-semibold text-white">{s.value}</div>
                      <div className="mt-0.5 truncate text-[9.5px] text-white/30">{s.label}</div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>

        <Card className="flex flex-col p-5 xl:col-span-5">
          <SectionHeading title="Taxa de conclusão" hint="Concluídas sobre o total" icon={CheckCircle2} />
          <div className="flex flex-1 flex-col items-center justify-center py-5">
            <Donut value={stats.completionRate} size={170} stroke={14} tone="green" sublabel={`${stats.completed} de ${stats.total}`} />
            <div className="mt-5 grid w-full grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-center">
                <div className="text-[15px] font-semibold text-white">{stats.completionRate}%</div>
                <div className="text-[10px] text-white/35">Concluídas</div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-center">
                <div className={cn("text-[15px] font-semibold", stats.overdue > 0 ? "text-rose-300" : "text-white")}>
                  {stats.overdueRate}%
                </div>
                <div className="text-[10px] text-white/35">Atrasadas</div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-white/[0.06] p-5">
          <SectionHeading title="Progresso por projeto" hint="Conclusão real de cada projeto" icon={FolderKanban} />
        </div>

        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-white/[0.03]" />
            ))}
          </div>
        ) : projectsWithProgress.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={FolderKanban}
              title="Sem projetos"
              description="Crie um projeto para começar a acompanhar indicadores."
              action={
                <Link to="/app/projects" className="btn-primary btn-sm">
                  Ir para projetos
                </Link>
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            <div className="hidden grid-cols-[1.6fr_0.7fr_0.7fr_1.4fr_0.8fr] gap-4 px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/30 md:grid">
              <span>Projeto</span>
              <span>Tarefas</span>
              <span>Atrasadas</span>
              <span>Progresso</span>
              <span className="text-right">Estado</span>
            </div>
            {projectsWithProgress.map((project) => (
              <div
                key={project.id}
                className="grid gap-3 px-5 py-4 transition hover:bg-white/[0.02] md:grid-cols-[1.6fr_0.7fr_0.7fr_1.4fr_0.8fr] md:items-center md:gap-4"
              >
                <Link to={`/app/projects/${project.id}`} className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 text-brand-300">
                    <FolderKanban size={14} />
                  </span>
                  <span className="truncate text-[12.5px] font-medium text-white/80">{project.name}</span>
                </Link>
                <span className="text-[12px] text-white/50">{project.total}</span>
                <span className={cn("text-[12px]", project.overdue > 0 ? "text-rose-300" : "text-white/50")}>
                  {project.overdue}
                </span>
                <div className="flex items-center gap-2.5">
                  <Progress value={project.progress} tone="green" className="h-1.5 flex-1" />
                  <span className="w-9 text-right text-[10.5px] text-white/40">{project.progress}%</span>
                </div>
                <div className="flex items-center justify-between gap-2 md:justify-end">
                  <Badge tone={project.type === "PERSONAL" ? "neutral" : "blue"}>
                    {project.type === "PERSONAL" ? "Pessoal" : "Partilhado"}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-[10.5px] text-white/30">
                    <CalendarDays size={11} />
                    {project.dueDate
                      ? new Date(project.dueDate).toLocaleDateString("pt-PT", { day: "2-digit", month: "short" })
                      : "—"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <p className="text-[11px] leading-relaxed text-white/25">
        Relatórios por equipa/departamento, exportação PDF e envio agendado são o próximo incremento. A exportação CSV
        acima é gerada a partir dos dados atuais do seu workspace.
      </p>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FolderKanban,
  ListChecks,
  Plus,
} from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { useT } from "../i18n";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  PriorityPill,
  Progress,
  StatusPill,
  cn,
} from "../components/ui";

type Task = {
  id: string;
  title: string;
  priority: string;
  statusKey: string;
  dueDate: string | null;
  projectId: string;
  isOverdue?: boolean;
};
type Project = { id: string; name: string };

const tabDefs = [
  { key: "ALL", labelKey: "tasks.all" },
  { key: "TODO", labelKey: "status.todo" },
  { key: "IN_PROGRESS", labelKey: "status.inProgress" },
  { key: "IN_REVIEW", labelKey: "status.inReview" },
  { key: "DONE", labelKey: "status.done" },
  { key: "OVERDUE", labelKey: "status.overdue" },
] as const;



export function MyTasksPage() {
  const { t, locale } = useT();
  const tabs = tabDefs.map((x) => ({ key: x.key, label: ({ "tasks.all": t("tasks.all"), "status.todo": t("dash.pending") === "Pending" ? "To do" : "A fazer", "status.inProgress": t("dash.doing"), "status.inReview": t("dash.doing") === "In progress" ? "In review" : "Em revisão", "status.done": t("dash.done"), "status.overdue": t("dash.overdue") } as Record<string,string>)[x.labelKey] }));
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  function formatDate(value: string | null) {
    if (!value) return t("tasks.noDue");
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
  }
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("ALL");

  useEffect(() => {
    if (!ws) return;
    setLoading(true);
    api
      .get<Task[]>(`/api/v1/workspaces/${ws.id}/my-tasks`)
      .then(setTasks)
      .catch((e) => setError(e instanceof ApiRequestError ? e.message : "Falha ao carregar tarefas"))
      .finally(() => setLoading(false));
    api.get<Project[]>(`/api/v1/workspaces/${ws.id}/projects`).then(setProjects).catch(() => setProjects([]));
  }, [ws?.id]);

  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? "Projeto";

  const counts = useMemo(
    () => ({
      ALL: tasks.length,
      TODO: tasks.filter((t) => t.statusKey === "TODO").length,
      IN_PROGRESS: tasks.filter((t) => t.statusKey === "IN_PROGRESS").length,
      IN_REVIEW: tasks.filter((t) => t.statusKey === "IN_REVIEW").length,
      DONE: tasks.filter((t) => t.statusKey === "DONE").length,
      OVERDUE: tasks.filter((t) => t.isOverdue).length,
    }),
    [tasks],
  );

  const visible = useMemo(() => {
    if (tab === "ALL") return tasks;
    if (tab === "OVERDUE") return tasks.filter((t) => t.isOverdue);
    return tasks.filter((t) => t.statusKey === tab);
  }, [tasks, tab]);

  const completed = counts.DONE;
  const rate = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("tasks.kicker")}
        title={t("tasks.title")}
        subtitle={t("tasks.subtitle")}
        actions={
          <Link to="/app/projects" className="btn-outline">
            <Plus size={15} /> Ir para projetos
          </Link>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/80">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Atribuídas a mim", value: counts.ALL, icon: ListChecks, tone: "text-brand-300" },
          { label: "Em progresso", value: counts.IN_PROGRESS, icon: Clock3, tone: "text-amber-300" },
          { label: "Concluídas", value: counts.DONE, icon: CheckCircle2, tone: "text-mint-300" },
          { label: "Atrasadas", value: counts.OVERDUE, icon: CircleAlert, tone: "text-rose-300" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="flex items-center gap-4 p-4">
            <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.05]", tone)}>
              <Icon size={18} />
            </span>
            <div>
              <div className="text-[11px] text-white/40">{label}</div>
              <div className="text-xl font-semibold text-white">{value}</div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[15px] font-semibold text-white">Ritmo pessoal</div>
            <div className="mt-0.5 text-[11.5px] text-white/40">
              {completed} de {tasks.length} tarefas concluídas
            </div>
          </div>
          <Badge tone="green">{rate}% conclusão</Badge>
        </div>
        <Progress value={rate} tone="green" className="mt-4" />
      </Card>

      <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-white/[0.07] bg-white/[0.025] p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "shrink-0 rounded-lg px-3.5 py-1.5 text-[12px] font-medium transition",
              tab === t.key ? "bg-white/[0.09] text-white shadow-soft" : "text-white/40 hover:text-white/70",
            )}
          >
            {t.label}
            <span className="ml-1.5 text-[10px] text-white/30">{counts[t.key as keyof typeof counts]}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl border border-white/[0.06] bg-white/[0.02]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          title={tasks.length === 0 ? "Ainda não tem tarefas atribuídas" : "Nada neste filtro"}
          description={
            tasks.length === 0
              ? "Quando um gestor lhe atribuir uma tarefa — ou quando se autoatribuir — ela aparece aqui."
              : "Experimente outro estado para ver as suas tarefas."
          }
          action={
            <Link to="/app/projects" className="btn-outline">
              <FolderKanban size={14} /> Ver projetos
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <div className="hidden md:block">
            <table className="w-full">
              <thead className="border-b border-white/[0.06] bg-white/[0.02]">
                <tr>
                  <th className="th">Tarefa</th>
                  <th className="th">Projeto</th>
                  <th className="th">Estado</th>
                  <th className="th">Prioridade</th>
                  <th className="th">Prazo</th>
                  <th className="th" />
                </tr>
              </thead>
              <tbody>
                {visible.map((task) => (
                  <tr key={task.id} className="group border-b border-white/[0.04] transition last:border-0 hover:bg-white/[0.02]">
                    <td className="td">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            task.statusKey === "DONE"
                              ? "bg-mint-400"
                              : task.isOverdue
                                ? "bg-rose-400"
                                : task.statusKey === "IN_PROGRESS"
                                  ? "bg-amber-400"
                                  : "bg-brand-400",
                          )}
                        />
                        <span className="font-medium text-white/85">{task.title}</span>
                        {task.isOverdue && <Badge tone="red">Atrasada</Badge>}
                      </div>
                    </td>
                    <td className="td text-white/45">{projectName(task.projectId)}</td>
                    <td className="td"><StatusPill status={task.statusKey} /></td>
                    <td className="td"><PriorityPill priority={task.priority} /></td>
                    <td className="td">
                      <span className={cn("inline-flex items-center gap-1.5 text-[12px]", task.isOverdue ? "text-rose-300" : "text-white/45")}>
                        <CalendarDays size={12} /> {formatDate(task.dueDate)}
                      </span>
                    </td>
                    <td className="td text-right">
                      <Link
                        to={`/app/projects/${task.projectId}`}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-300 opacity-0 transition group-hover:opacity-100"
                      >
                        Abrir <ArrowUpRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-white/[0.05] md:hidden">
            {visible.map((task) => (
              <Link key={task.id} to={`/app/projects/${task.projectId}`} className="block p-4 transition hover:bg-white/[0.02]">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[13px] font-medium text-white/85">{task.title}</span>
                  <StatusPill status={task.statusKey} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-white/35">{projectName(task.projectId)}</span>
                  <span className="text-white/15">·</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-white/35">
                    <CalendarDays size={11} /> {formatDate(task.dueDate)}
                  </span>
                  <PriorityPill priority={task.priority} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

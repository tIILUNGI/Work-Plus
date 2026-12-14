import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  CircleCheck,
  Clock3,
  FolderKanban,
  ListChecks,
  Plus,
  Target,
  TrendingUp,
} from "lucide-react";
import { useAuthStore } from "../stores/auth";
import { useT } from "../i18n";
import { api, ApiRequestError } from "../services/api";
import {
  Avatar,
  Badge,
  Card,
  Donut,
  EmptyState,
  PageHeader,
  PriorityPill,
  Progress,
  SectionHeading,
  StatCard,
  StatusPill,
  cn,
} from "../components/ui";

type Analytics = {
  totals: { projects: number; tasks: number; completed: number; pending: number; inProgress: number; overdue: number };
  personal: { assigned: number; completed: number; pending: number; overdue: number; inProgress: number };
  rates: { completionRate: number; overdueRate: number };
};
type Task = {
  id: string;
  title: string;
  priority: string;
  statusKey: string;
  dueDate: string | null;
  projectId: string;
  isOverdue?: boolean;
};
type Project = { id: string; name: string; description: string | null; type: string; status: string; priority: string; dueDate: string | null };

export function DashboardPage() {
  const { t, locale, lang } = useT();
  const isPt = lang === "pt";
  function formatDate(value: string | null) {
    if (!value) return t("dash.noDue");
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString(locale, { day: "2-digit", month: "short" });
  }
  const user = useAuthStore((s) => s.user);
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const [data, setData] = useState<Analytics | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ws) return;
    setLoading(true);
    api
      .get<Analytics>(`/api/v1/workspaces/${ws.id}/analytics`)
      .then(setData)
      .catch((e) => setError(e instanceof ApiRequestError ? e.message : "Falha ao carregar indicadores"))
      .finally(() => setLoading(false));
    api.get<Task[]>(`/api/v1/workspaces/${ws.id}/my-tasks`).then(setTasks).catch(() => setTasks([]));
    api.get<Project[]>(`/api/v1/workspaces/${ws.id}/projects`).then(setProjects).catch(() => setProjects([]));
  }, [ws?.id]);

  const firstName = user?.name.split(" ")[0] ?? "";
  const totals = data?.totals;
  const personal = data?.personal;
  const rates = data?.rates;

  const total = totals?.tasks ?? 0;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("dash.kicker")}
        title={
          <>
            {t("dash.greeting", { name: firstName })} <span className="text-white/30">{t("dash.welcome")}</span>
          </>
        }
        subtitle={t("dash.subtitle")}
        actions={
          <>
            <Link to="/app/projects" className="btn-primary">
              <Plus size={15} /> {t("dash.newProject")}
            </Link>
            <Link to="/app/reports" className="btn-outline">
              <BarChart3 size={15} /> {t("dash.viewReports")}
            </Link>
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.07] px-4 py-3 text-[12.5px] text-amber-200/80">
          {t("dash.error")} {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          accent
          icon={ListChecks}
          label={t("dash.assignedToMe")}
          value={personal?.assigned ?? (loading ? "—" : "0")}
          note={
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-mint-300" />
              {personal?.completed ?? 0} {t("dash.completed")} · {personal?.overdue ?? 0} {t("dash.overdue")}
            </span>
          }
        />
        <StatCard
          icon={CheckCircle2}
          label={t("dash.completedWs")}
          value={totals?.completed ?? (loading ? "—" : "0")}
          note={t("dash.completionRate", { n: rates?.completionRate ?? 0 })}
        />
        <StatCard
          icon={Clock3}
          label={t("dash.inProgress")}
          value={totals?.inProgress ?? (loading ? "—" : "0")}
          note={t("dash.pendingTasks", { n: totals?.pending ?? 0 })}
        />
        <StatCard
          icon={Target}
          label={t("dash.activeProjects")}
          value={totals?.projects ?? (loading ? "—" : "0")}
          note={totals && totals.overdue > 0 ? t("dash.overdueTasks", { n: totals.overdue }) : t("dash.noOverdue")}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        {/* Workspace summary */}
        <Card className="p-5 xl:col-span-8">
          <SectionHeading
            title={t("dash.summary")}
            hint={t("dash.summaryHint")}
            icon={TrendingUp}
            action={<Badge tone="green" dot>{t("dash.realData")}</Badge>}
          />

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { label: t("dash.done"), value: totals?.completed ?? 0, tone: "mint" as const, dot: "bg-mint-400" },
              { label: t("dash.doing"), value: totals?.inProgress ?? 0, tone: "amber" as const, dot: "bg-amber-400" },
              { label: t("dash.pending"), value: totals?.pending ?? 0, tone: "brand" as const, dot: "bg-brand-400" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] text-white/45">{item.label}</span>
                  <span className={cn("h-2 w-2 rounded-full", item.dot)} />
                </div>
                <div className="mt-2 flex items-end justify-between">
                  <span className="text-2xl font-semibold text-white">{item.value}</span>
                  <span className="text-[10.5px] text-white/30">{pct(item.value)}%</span>
                </div>
                <Progress value={pct(item.value)} tone={item.tone} className="mt-3 h-1.5" />
              </div>
            ))}
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-[11px] text-white/40">
              <span>{t("dash.totalDist")}</span>
              <span>{t("dash.tasks", { n: total })}</span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div className="bg-gradient-to-r from-mint-400 to-mint-600" style={{ width: `${pct(totals?.completed ?? 0)}%` }} />
              <div className="bg-gradient-to-r from-amber-300 to-orange-500" style={{ width: `${pct(totals?.inProgress ?? 0)}%` }} />
              <div className="bg-gradient-to-r from-brand-400 to-brand-600" style={{ width: `${pct(totals?.pending ?? 0)}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[10.5px] text-white/40">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-mint-400" /> {t("dash.done")}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" /> {t("dash.doing")}</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand-400" /> {t("dash.pending")}</span>
              <span className="ml-auto inline-flex items-center gap-1.5 text-rose-300/70">
                <span className="h-2 w-2 rounded-full bg-rose-400" /> {totals?.overdue ?? 0} {t("dash.overdue")}
              </span>
            </div>
          </div>

          <div className="mt-6 grid gap-3 border-t border-white/[0.06] pt-5 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl bg-white/[0.02] px-3.5 py-3">
              <span className="text-[12px] text-white/45">{t("dash.completionRateLabel")}</span>
              <span className="text-[13px] font-semibold text-mint-300">{rates?.completionRate ?? 0}%</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/[0.02] px-3.5 py-3">
              <span className="text-[12px] text-white/45">{t("dash.overdueRateLabel")}</span>
              <span className={cn("text-[13px] font-semibold", (rates?.overdueRate ?? 0) > 0 ? "text-rose-300" : "text-white/60")}>
                {rates?.overdueRate ?? 0}%
              </span>
            </div>
          </div>
        </Card>

        {/* Completion donut */}
        <Card className="flex flex-col p-5 xl:col-span-4">
          <SectionHeading title={t("dash.progressTitle")} hint={t("dash.progressHint")} icon={CircleCheck} />
          <div className="flex flex-1 flex-col items-center justify-center py-6">
            <Donut
              value={rates?.completionRate ?? 0}
              size={176}
              stroke={15}
              tone="green"
              sublabel={t("dash.tasksOf", { done: totals?.completed ?? 0, total })}
            />
            <div className="mt-5 grid w-full grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-center">
                <div className="text-[15px] font-semibold text-white">{personal?.pending ?? 0}</div>
                <div className="text-[10px] text-white/35">{t("dash.myPending")}</div>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-center">
                <div className={cn("text-[15px] font-semibold", (personal?.overdue ?? 0) > 0 ? "text-rose-300" : "text-white")}>
                  {personal?.overdue ?? 0}
                </div>
                <div className="text-[10px] text-white/35">{t("dash.myOverdue")}</div>
              </div>
            </div>
          </div>
          <Link to="/app/my-tasks" className="btn-soft w-full">
            {t("dash.seeMyTasks")} <ArrowRight size={14} />
          </Link>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        {/* My tasks */}
        <Card className="p-5 xl:col-span-5">
          <SectionHeading
            title={t("dash.myTasks")}
            hint={t("dash.myTasksHint")}
            icon={ListChecks}
            action={
              <Link to="/app/my-tasks" className="text-[11px] font-medium text-brand-300 hover:text-brand-200">
                {t("dash.seeAll")}
              </Link>
            }
          />
          <div className="mt-4 space-y-2">
            {tasks.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title={t("dash.noneAssigned")}
                description={t("dash.noneAssignedDesc")}
              />
            ) : (
              tasks.slice(0, 5).map((task) => (
                <div
                  key={task.id}
                  className="group flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5 transition hover:border-white/10 hover:bg-white/[0.04]"
                >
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
                  <Link to={`/app/projects/${task.projectId}`} className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-white/80 group-hover:text-white">{task.title}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-[10px] text-white/30">
                      <CalendarDays size={10} /> {formatDate(task.dueDate)}
                      {task.isOverdue && <span className="text-rose-300">· {t("dash.overdue")}</span>}
                    </div>
                  </Link>
                  <PriorityPill priority={task.priority} />
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Projects */}
        <Card className="p-5 xl:col-span-4">
          <SectionHeading
            title={t("dash.recentProjects")}
            hint={t("dash.recentProjectsHint")}
            icon={FolderKanban}
            action={
              <Link to="/app/projects" className="text-[11px] font-medium text-brand-300 hover:text-brand-200">
                {t("dash.manage")}
              </Link>
            }
          />
          <div className="mt-4 space-y-2">
            {projects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title={t("dash.noProjects")}
                description={t("dash.noProjectsDesc")}
                action={
                  <Link to="/app/projects" className="btn-primary btn-sm">
                    <Plus size={13} /> {t("dash.createProject")}
                  </Link>
                }
              />
            ) : (
              projects.slice(0, 4).map((project) => (
                <Link
                  key={project.id}
                  to={`/app/projects/${project.id}`}
                  className="group flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5 transition hover:border-brand-400/25 hover:bg-white/[0.04]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/12 text-brand-300">
                    <FolderKanban size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-white/80 group-hover:text-white">{project.name}</div>
                    <div className="text-[10px] text-white/30">
                      {project.type === "PERSONAL" ? "Pessoal" : "Partilhado"} · {formatDate(project.dueDate)}
                    </div>
                  </div>
                  <ArrowUpRight size={14} className="text-white/20 transition group-hover:text-brand-300" />
                </Link>
              ))
            )}
          </div>
        </Card>

        {/* Next steps */}
        <Card className="p-5 xl:col-span-3">
          <SectionHeading title={t("dash.nextSteps")} hint={t("dash.nextStepsHint")} icon={Target} />
          <ul className="mt-4 space-y-3">
            {[
              { text: t("dash.stepProject"), done: projects.length > 0 },
              { text: t("dash.stepTask"), done: total > 0 },
              { text: t("dash.stepInvite"), done: false },
              { text: t("dash.stepKanban"), done: (totals?.inProgress ?? 0) > 0 },
            ].map((item) => (
              <li key={item.text} className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                    item.done
                      ? "border-mint-400/30 bg-mint-500/15 text-mint-300"
                      : "border-white/12 bg-white/[0.03] text-white/20",
                  )}
                >
                  <CheckCircle2 size={12} />
                </span>
                <span className={cn("text-[12.5px]", item.done ? "text-white/40 line-through" : "text-white/65")}>
                  {item.text}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-5 rounded-xl border border-brand-400/15 bg-brand-500/[0.07] p-3.5">
            <div className="flex items-center gap-2">
              <Avatar name={user?.name ?? "WORK+"} size="xs" />
              <span className="text-[11.5px] font-medium text-white/80">{ws?.name}</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-white/40">
              {isPt ? "Tudo pronto para organizar o trabalho da sua equipa." : "Everything is ready to organize your team's work."}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

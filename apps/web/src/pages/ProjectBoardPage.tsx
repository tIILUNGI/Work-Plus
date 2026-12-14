import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  GripVertical,
  ListChecks,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useT } from "../i18n";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  Modal,
  PriorityPill,
  Progress,
  SectionHeading,
  StatusPill,
  cn,
} from "../components/ui";

type Status = { id: string; name: string; key: string; color: string; sortOrder: number; isFinal: boolean };
type Task = {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  statusKey: string;
  dueDate: string | null;
  assigneeUserId: string | null;
  assignee?: { id: string; name: string } | null;
  isOverdue?: boolean;
};
type Project = { id: string; name: string; description: string | null; type: string };

function formatDate(value: string | null, locale = "pt-PT") {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(locale, { day: "2-digit", month: "short" });
}

function TaskCard({ task, onSelect }: { task: Task; onSelect: (id: string) => void }) {
  const { t, locale } = useT();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { statusKey: task.statusKey },
  });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group cursor-grab rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-3.5 shadow-soft transition hover:border-white/15 active:cursor-grabbing",
        isDragging && "z-10 opacity-60 shadow-glow",
        task.isOverdue && "border-rose-400/25",
      )}
      onClick={() => onSelect(task.id)}
      {...listeners}
      {...attributes}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-[12.5px] font-medium leading-snug text-white/85 group-hover:text-white">{task.title}</div>
        <GripVertical size={13} className="mt-0.5 shrink-0 text-white/15 group-hover:text-white/30" />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <PriorityPill priority={task.priority} />
        {task.isOverdue && (
          <Badge tone="red">
            <CircleAlert size={10} /> Atrasada
          </Badge>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-2.5">
        <span className="inline-flex items-center gap-1 text-[10px] text-white/30">
          <CalendarDays size={10} /> {formatDate(task.dueDate, locale) ?? t("tasks.noDue")}
        </span>
        {task.assignee ? (
          <span className="flex items-center gap-1.5">
            <Avatar name={task.assignee.name} size="xs" />
            <span className="max-w-[84px] truncate text-[10px] text-white/40">{task.assignee.name.split(" ")[0]}</span>
          </span>
        ) : (
          <span className="text-[10px] text-white/20">{t("common.none")}</span>
        )}
      </div>
    </div>
  );
}

function Column({
  status,
  tasks,
  onSelect,
}: {
  status: Status;
  tasks: Task[];
  onSelect: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status.key });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[288px] shrink-0 flex-col rounded-2xl border p-3 transition",
        isOver ? "border-brand-400/40 bg-brand-500/[0.06]" : "border-white/[0.06] bg-white/[0.018]",
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: status.color }} />
          <h3 className="text-[12px] font-semibold text-white/80">{status.name}</h3>
        </div>
        <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-white/[0.06] px-1.5 text-[10px] font-medium text-white/40">
          {tasks.length}
        </span>
      </div>

      <div className="flex min-h-[140px] flex-1 flex-col gap-2">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onSelect={onSelect} />
        ))}
        {tasks.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/[0.07] px-4 py-8 text-center text-[11px] text-white/20">
            Arraste tarefas para aqui
          </div>
        )}
      </div>
    </div>
  );
}

export function ProjectBoardPage() {
  const { t, locale } = useT();
  const { projectId } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [statusKey, setStatusKey] = useState("TODO");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  async function load() {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const p = await api.get<{ project: Project; statuses: Status[] }>(`/api/v1/projects/${projectId}`);
      setProject(p.project);
      setStatuses([...p.statuses].sort((a, b) => a.sortOrder - b.sortOrder));
      setTasks(await api.get<Task[]>(`/api/v1/projects/${projectId}/tasks`));
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("board.errorLoad"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [projectId]);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId || !title.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await api.post(`/api/v1/projects/${projectId}/tasks`, {
        title: title.trim(),
        priority,
        statusKey,
        dueDate: dueDate || null,
        description: description.trim(),
      });
      setTitle("");
      setDescription("");
      setDueDate("");
      setPriority("MEDIUM");
      setStatusKey("TODO");
      setCreateOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("board.errorCreate"));
    } finally {
      setCreating(false);
    }
  }

  async function onDragEnd(event: DragEndEvent) {
    const taskId = String(event.active.id);
    const toStatusKey = event.over?.id ? String(event.over.id) : null;
    if (!toStatusKey) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.statusKey === toStatusKey) return;
    const previous = tasks;
    setTasks((ts) => ts.map((t) => (t.id === taskId ? { ...t, statusKey: toStatusKey } : t)));
    try {
      await api.post(`/api/v1/tasks/${taskId}/transition`, { statusKey: toStatusKey });
      setTasks(await api.get<Task[]>(`/api/v1/projects/${projectId}/tasks`));
    } catch (e) {
      setTasks(previous);
      setError(e instanceof ApiRequestError ? e.message : t("board.errorMove"));
    }
  }

  async function moveTask(taskId: string, nextStatus: string) {
    const previous = tasks;
    setTasks((ts) => ts.map((t) => (t.id === taskId ? { ...t, statusKey: nextStatus } : t)));
    try {
      await api.post(`/api/v1/tasks/${taskId}/transition`, { statusKey: nextStatus });
      setTasks(await api.get<Task[]>(`/api/v1/projects/${projectId}/tasks`));
    } catch (e) {
      setTasks(previous);
      setError(e instanceof ApiRequestError ? e.message : t("board.errorMove"));
    }
  }

  async function selfAssign(taskId: string) {
    try {
      await api.post(`/api/v1/tasks/${taskId}/self-assign`);
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("board.errorMove"));
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? tasks.filter((t) => t.title.toLowerCase().includes(q)) : tasks;
  }, [tasks, query]);

  const byStatus = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const s of statuses) map.set(s.key, []);
    for (const t of filtered) {
      if (!map.has(t.statusKey)) map.set(t.statusKey, []);
      map.get(t.statusKey)!.push(t);
    }
    return map;
  }, [statuses, filtered]);

  const selected = selectedId ? tasks.find((t) => t.id === selectedId) ?? null : null;
  const done = tasks.filter((t) => t.statusKey === "DONE").length;
  const overdue = tasks.filter((t) => t.isOverdue).length;
  const completion = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-white/[0.05]" />
        <div className="grid gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
          ))}
        </div>
        <div className="flex gap-4 overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-72 w-[288px] shrink-0 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !project) {
    return (
      <EmptyState
        title={t("board.errorLoad")}
        description={error}
        action={
          <Link to="/app/projects" className="btn-outline">
            <ArrowLeft size={14} /> Voltar aos projetos
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/app/projects"
          className="mb-4 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-white/35 transition hover:text-white/70"
        >
          <ArrowLeft size={13} /> Projetos
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{project?.name}</h1>
              <Badge tone={project?.type === "PERSONAL" ? "neutral" : "blue"}>
                {project?.type === "PERSONAL" ? "Pessoal" : "Partilhado"}
              </Badge>
            </div>
            <p className="mt-1.5 max-w-2xl text-[13px] text-white/45">
              {project?.description || "Arraste as tarefas entre colunas para atualizar o estado do projeto."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("projects.search")}
                className="input input-icon h-10 w-full py-2 sm:w-52"
              />
            </div>
            <button onClick={() => setCreateOpen(true)} className="btn-primary h-10">
              <Plus size={15} /> Nova tarefa
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/80">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total de tarefas", value: tasks.length, icon: ListChecks, tone: "text-brand-300" },
          { label: "Concluídas", value: done, icon: CheckCircle2, tone: "text-mint-300" },
          { label: "Em progresso", value: byStatus.get("IN_PROGRESS")?.length ?? 0, icon: Clock3, tone: "text-amber-300" },
          { label: "Atrasadas", value: overdue, icon: CircleAlert, tone: "text-rose-300" },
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
          <SectionHeading title="Progresso do projeto" hint={`${done} de ${tasks.length} tarefas concluídas`} />
          <span className="text-[13px] font-semibold text-mint-300">{completion}%</span>
        </div>
        <Progress value={completion} tone="green" className="mt-4" />
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10.5px] text-white/35">
          {statuses.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.name} <span className="text-white/20">{byStatus.get(s.key)?.length ?? 0}</span>
            </span>
          ))}
          <span className="ml-auto inline-flex items-center gap-1.5">
            <Users size={11} /> {new Set(tasks.map((t) => t.assigneeUserId).filter(Boolean)).size} responsáveis
          </span>
        </div>
      </Card>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
          {statuses.map((status) => (
            <Column key={status.id} status={status} tasks={byStatus.get(status.key) ?? []} onSelect={setSelectedId} />
          ))}
        </div>
      </DndContext>

      <p className="text-[11px] text-white/25">
        Dica: arraste um cartão para outra coluna. As alterações de estado são guardadas no seu espaço de trabalho.
      </p>

      {/* Task drawer */}
      {selected && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setSelectedId(null)} aria-hidden="true" />
          <div className="relative flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[var(--surface)] shadow-glow">
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] p-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <StatusPill status={selected.statusKey} />
                  <PriorityPill priority={selected.priority} />
                </div>
                <h2 className="mt-3 text-lg font-semibold leading-snug text-white">{selected.title}</h2>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/40 hover:bg-white/[0.06] hover:text-white"
                aria-label="Fechar"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              <div>
                <div className="kicker mb-2">{t("board.description")}</div>
                <p className="text-[13px] leading-relaxed text-white/55">
                  {selected.description || t("projects.noDesc")}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <span className="inline-flex items-center gap-2 text-[12px] text-white/40">
                    <CalendarDays size={14} /> Prazo
                  </span>
                  <span className="text-[12.5px] font-medium text-white/75">{formatDate(selected.dueDate) ?? t("tasks.noDue")}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <span className="inline-flex items-center gap-2 text-[12px] text-white/40">
                    <Users size={14} /> Responsável
                  </span>
                  {selected.assignee ? (
                    <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-white/75">
                      <Avatar name={selected.assignee.name} size="xs" /> {selected.assignee.name}
                    </span>
                  ) : (
                    <span className="text-[12.5px] text-white/35">Não atribuída</span>
                  )}
                </div>
                {selected.isOverdue && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-200/80">
                    <CircleAlert size={14} /> Esta tarefa está atrasada.
                  </div>
                )}
              </div>

              <div>
                <span className="label">Mover para</span>
                <select
                  className="select"
                  value={selected.statusKey}
                  onChange={(e) => {
                    const next = e.target.value;
                    void moveTask(selected.id, next);
                  }}
                >
                  {statuses.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-white/[0.06] p-5">
              <button onClick={() => void selfAssign(selected.id)} className="btn-outline w-full">
                <CheckCircle2 size={15} /> Atribuir a mim
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("board.newTask")}
        description={`Adicionar ao projeto “${project?.name ?? ""}”.`}
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-ghost">
              Cancelar
            </button>
            <button type="submit" form="task-form" disabled={creating} className="btn-primary">
              {creating ? "A adicionar..." : "Adicionar tarefa"}
            </button>
          </>
        }
      >
        <form id="task-form" onSubmit={createTask} className="space-y-4">
          <label className="block">
            <span className="label">{t("board.taskTitle")}</span>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("board.taskTitlePh")}
              required
              autoFocus
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("board.priority")}</span>
              <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="LOW">Baixa</option>
                <option value="MEDIUM">Média</option>
                <option value="HIGH">Alta</option>
                <option value="URGENT">Urgente</option>
              </select>
            </label>
            <label className="block">
              <span className="label">Estado inicial</span>
              <select className="select" value={statusKey} onChange={(e) => setStatusKey(e.target.value)}>
                {statuses.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="label">{t("board.due")} <span className="text-white/25">({t("common.optional")})</span></span>
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>

          <label className="block">
            <span className="label">{t("board.description")} <span className="text-white/25">({t("common.optional")})</span></span>
            <textarea
              className="input min-h-[80px] resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("projects.form.descPh")}
            />
          </label>
        </form>
      </Modal>
    </div>
  );
}

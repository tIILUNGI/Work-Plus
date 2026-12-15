import { useEffect, useMemo, useRef, useState } from "react";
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
  LayoutGrid,
  List,
  Plus,
  Search,
  Users,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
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
  statusLabel,
} from "../components/ui";
import type { Member } from "../types/company";

type Status = { id: string; name: string; key: string; color: string; sortOrder: number; isFinal: boolean };
type Evidence = { type: "link" | "file"; name: string; url: string };
type Task = {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  statusKey: string;
  startDate?: string | null;
  dueDate: string | null;
  assigneeUserId: string | null;
  responsibleUserId?: string | null;
  departmentId?: string | null;
  comment?: string | null;
  evidence?: Evidence[];
  assignee?: { id: string; name: string } | null;
  responsible?: { id: string; name: string } | null;
  department?: { id: string; name: string } | null;
  isOverdue?: boolean;
  isNearEnd?: boolean;
  completedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};
type Project = {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  type: string;
};

type QuickFilters = { mine: boolean; high: boolean; overdue: boolean };

const EMPTY_FILTERS: QuickFilters = { mine: false, high: false, overdue: false };

function formatDate(value: string | null, locale = "pt-PT") {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(locale, { day: "2-digit", month: "short" });
}

function relativeTime(value: string | undefined, lang: "pt" | "en") {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const mins = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (lang === "pt") {
    if (mins < 1) return "agora";
    if (mins < 60) return `há ${mins} min`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `há ${hours} h`;
    const days = Math.round(hours / 24);
    return `há ${days} d`;
  }
  if (mins < 1) return "now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function statusName(status: Status, lang: "pt" | "en") {
  const label = statusLabel(status.key, lang);
  return label === status.key ? status.name : label;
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
        "group cursor-grab rounded-xl border border-white/[0.07] bg-[var(--surface-2)] p-3.5 shadow-soft transition hover:border-brand-400/30 hover:bg-[var(--surface-3,var(--surface-2))] active:cursor-grabbing",
        isDragging && "z-10 opacity-60 shadow-glow",
        task.isOverdue && "border-rose-400/25",
      )}
      onClick={() => onSelect(task.id)}
      {...listeners}
      {...attributes}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="line-clamp-2 text-[12.5px] font-medium leading-snug text-white/85 group-hover:text-white">
          {task.title}
        </div>
        <GripVertical size={13} className="mt-0.5 shrink-0 text-white/15 group-hover:text-white/30" />
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-white/35">{task.description}</p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <PriorityPill priority={task.priority} />
        {task.isOverdue && (
          <Badge tone="red">
            <CircleAlert size={10} /> {t("board.overdueTag")}
          </Badge>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.05] pt-2.5">
        <span
          className={cn(
            "inline-flex items-center gap-1 text-[10px]",
            task.isOverdue ? "text-rose-300" : "text-white/30",
          )}
        >
          <CalendarDays size={10} /> {formatDate(task.dueDate, locale) ?? t("tasks.noDue")}
        </span>
        {task.assignee ? (
          <span className="flex min-w-0 items-center gap-1.5">
            <Avatar name={task.assignee.name} size="xs" />
            <span className="max-w-[84px] truncate text-[10px] text-white/40">{task.assignee.name.split(" ")[0]}</span>
          </span>
        ) : (
          <span className="text-[10px] text-white/20">{t("board.notAssigned")}</span>
        )}
      </div>
    </div>
  );
}

function Column({
  status,
  tasks,
  onSelect,
  onAdd,
}: {
  status: Status;
  tasks: Task[];
  onSelect: (id: string) => void;
  onAdd: (statusKey: string) => void;
}) {
  const { t, lang } = useT();
  const { setNodeRef, isOver } = useDroppable({ id: status.key });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-[276px] shrink-0 flex-col rounded-2xl border p-3 transition sm:w-[288px]",
        isOver ? "border-brand-400/40 bg-brand-500/[0.06]" : "border-white/[0.06] bg-white/[0.018]",
      )}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: status.color }} />
          <h3 className="truncate text-[12px] font-semibold text-white/80">{statusName(status, lang)}</h3>
          <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-white/[0.06] px-1.5 text-[10px] font-medium text-white/40">
            {tasks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onAdd(status.key)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white/35 transition hover:bg-white/[0.06] hover:text-white"
          aria-label={`${t("board.addTask")} · ${statusName(status, lang)}`}
          title={t("board.addTask")}
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="flex min-h-[140px] flex-1 flex-col gap-2">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onSelect={onSelect} />
        ))}
        {tasks.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/[0.07] px-4 py-8 text-center text-[11px] text-white/20">
            {t("board.dragHere")}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onAdd(status.key)}
        className="mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/[0.08] py-2 text-[11px] text-white/30 transition hover:border-white/20 hover:text-white/60"
      >
        <Plus size={12} /> {t("board.addTask")}
      </button>
    </div>
  );
}

function TaskList({
  tasks,
  statuses,
  onSelect,
}: {
  tasks: Task[];
  statuses: Status[];
  onSelect: (id: string) => void;
}) {
  const { t, lang, locale } = useT();
  const statusOf = (key: string) => statuses.find((s) => s.key === key);

  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-white/[0.06] text-[10px] uppercase tracking-[0.14em] text-white/30">
              <th className="px-5 py-3 font-semibold">{t("board.task")}</th>
              <th className="px-3 py-3 font-semibold">{t("board.status")}</th>
              <th className="px-3 py-3 font-semibold">{t("board.priority")}</th>
              <th className="px-3 py-3 font-semibold">{t("board.due")}</th>
              <th className="px-5 py-3 font-semibold">{t("board.assignee")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {tasks.map((task) => (
              <tr
                key={task.id}
                onClick={() => onSelect(task.id)}
                className="cursor-pointer transition hover:bg-white/[0.03]"
              >
                <td className="px-5 py-3.5">
                  <div className="font-medium text-white/85">{task.title}</div>
                  {task.description && (
                    <div className="mt-0.5 line-clamp-1 max-w-[340px] text-[11px] text-white/35">{task.description}</div>
                  )}
                </td>
                <td className="px-3 py-3.5">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] text-white/55">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: statusOf(task.statusKey)?.color ?? "#64748b" }}
                    />
                    {statusOf(task.statusKey) ? statusName(statusOf(task.statusKey)!, lang) : task.statusKey}
                  </span>
                </td>
                <td className="px-3 py-3.5">
                  <PriorityPill priority={task.priority} />
                </td>
                <td className="px-3 py-3.5">
                  <span className={cn("text-[11.5px]", task.isOverdue ? "text-rose-300" : "text-white/45")}>
                    {formatDate(task.dueDate, locale) ?? t("tasks.noDue")}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  {task.assignee ? (
                    <span className="inline-flex items-center gap-2 text-[11.5px] text-white/60">
                      <Avatar name={task.assignee.name} size="xs" /> {task.assignee.name}
                    </span>
                  ) : (
                    <span className="text-[11.5px] text-white/25">{t("board.notAssigned")}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tasks.length === 0 && <div className="px-5 py-10 text-center text-[12px] text-white/30">{t("board.noTasks")}</div>}
    </Card>
  );
}

export function ProjectBoardPage() {
  const { t, lang, locale } = useT();
  const { projectId } = useParams();
  const currentUserId = useAuthStore((s) => s.user?.id ?? null);
  const [project, setProject] = useState<Project | null>(null);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"board" | "list">("board");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [quick, setQuick] = useState<QuickFilters>(EMPTY_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [statusKey, setStatusKey] = useState("TODO");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeUserId, setAssigneeUserId] = useState("");
  const [responsibleUserId, setResponsibleUserId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [comment, setComment] = useState("");
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [evName, setEvName] = useState("");
  const [evUrl, setEvUrl] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const boardScrollRef = useRef<HTMLDivElement | null>(null);
  function scrollBoard(dir: -1 | 1) {
    boardScrollRef.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  }

  async function load() {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const p = await api.get<{ project: Project; statuses: Status[] }>(`/api/v1/projects/${projectId}`);
      setProject(p.project);
      setStatuses([...p.statuses].sort((a, b) => a.sortOrder - b.sortOrder));
      setTasks(await api.get<Task[]>(`/api/v1/projects/${projectId}/tasks`));
      if (p.project.workspaceId) {
        try {
          setMembers(await api.get<Member[]>(`/api/v1/workspaces/${p.project.workspaceId}/members`));
        } catch {
          setMembers([]);
        }
      }
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("board.errorLoad"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [projectId]);

  function resetTaskForm() {
    setTitle(""); setDescription(""); setStartDate(""); setDueDate(""); setPriority("MEDIUM");
    setStatusKey(statuses.find((s) => !s.isFinal)?.key ?? "TODO"); setAssigneeUserId(""); setResponsibleUserId(""); setDepartmentId(""); setComment(""); setEvidence([]); setEvName(""); setEvUrl("");
  }

  function addEvidenceLink() {
    const url = evUrl.trim();
    if (!url) return;
    setEvidence((prev) => [...prev, { type: "link", name: evName.trim() || url, url }]);
    setEvName(""); setEvUrl("");
  }

  async function addEvidenceFile(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || "");
      setEvidence((prev) => [...prev, { type: "file", name: file.name, url }]);
    };
    reader.readAsDataURL(file);
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId || !title.trim()) return;
    if (!startDate || !dueDate) { setError("Defina a data de início e a data final da tarefa."); return; }
    if (dueDate < startDate) { setError("A data final deve ser igual ou posterior à data de início."); return; }
    setCreating(true);
    setError(null);
    try {
      await api.post(`/api/v1/projects/${projectId}/tasks`, {
        title: title.trim(),
        priority,
        statusKey,
        startDate: startDate || null,
        dueDate: dueDate || null,
        description: description.trim(),
        assigneeUserId: assigneeUserId || null,
        responsibleUserId: responsibleUserId || assigneeUserId || null,
        departmentId: departmentId || null,
        comment: comment.trim(),
        evidence,
      });
      resetTaskForm();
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
    const task = tasks.find((item) => item.id === taskId);
    if (!task || task.statusKey === toStatusKey) return;
    const previous = tasks;
    setTasks((items) => items.map((item) => (item.id === taskId ? { ...item, statusKey: toStatusKey } : item)));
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
    setTasks((items) => items.map((item) => (item.id === taskId ? { ...item, statusKey: nextStatus } : item)));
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

  async function patchTask(taskId: string, patch: Partial<Task>) {
    try {
      await api.patch(`/api/v1/tasks/${taskId}`, patch);
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("board.errorMove"));
    }
  }

  function openCreate(status?: string) {
    if (status) setStatusKey(status);
    else if (!statusKey) setStatusKey(statuses.find((s) => !s.isFinal)?.key ?? "TODO");
    setCreateOpen(true);
  }

  function clearFilters() {
    setQuery("");
    setAssigneeFilter("all");
    setPriorityFilter("all");
    setQuick(EMPTY_FILTERS);
  }

  const assignees = useMemo(() => {
    const map = new Map<string, string>();
    for (const task of tasks) if (task.assignee) map.set(task.assignee.id, task.assignee.name);
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((task) => {
      if (q && !`${task.title} ${task.description ?? ""}`.toLowerCase().includes(q)) return false;
      if (assigneeFilter !== "all" && task.assigneeUserId !== assigneeFilter) return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
      if (quick.mine && task.assigneeUserId !== currentUserId) return false;
      if (quick.high && !["HIGH", "URGENT"].includes(task.priority)) return false;
      if (quick.overdue && !task.isOverdue) return false;
      return true;
    });
  }, [tasks, query, assigneeFilter, priorityFilter, quick, currentUserId]);

  const byStatus = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const status of statuses) map.set(status.key, []);
    for (const task of filtered) {
      if (!map.has(task.statusKey)) map.set(task.statusKey, []);
      map.get(task.statusKey)!.push(task);
    }
    return map;
  }, [statuses, filtered]);

  const selected = selectedId ? tasks.find((task) => task.id === selectedId) ?? null : null;
  const done = tasks.filter((task) => task.statusKey === "DONE" || task.completedAt).length;
  const overdue = tasks.filter((task) => task.isOverdue).length;
  const inProgress = tasks.filter((task) => task.statusKey === "IN_PROGRESS").length;
  const completion = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const hasFilters =
    query.trim().length > 0 || assigneeFilter !== "all" || priorityFilter !== "all" || quick.mine || quick.high || quick.overdue;

  const activity = useMemo(
    () =>
      [...tasks]
        .filter((task) => task.updatedAt)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
        .slice(0, 6),
    [tasks],
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-white/[0.05]" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex gap-3 overflow-hidden">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-80 w-[288px] shrink-0 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
            ))}
          </div>
          <div className="hidden h-80 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02] xl:block" />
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
            <ArrowLeft size={14} /> {t("nav.projects")}
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/app/projects"
          className="mb-4 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-white/35 transition hover:text-white/70"
        >
          <ArrowLeft size={13} /> {t("nav.projects")}
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{project?.name}</h1>
              <Badge tone={project?.type === "PERSONAL" ? "neutral" : "blue"}>
                {project?.type === "PERSONAL" ? t("board.personal") : t("board.shared")}
              </Badge>
            </div>
            <p className="mt-1.5 max-w-2xl text-[13px] text-white/45">
              {project?.description || t("board.boardHint")}
            </p>
          </div>
          <button onClick={() => openCreate()} className="btn-primary h-10 shrink-0">
            <Plus size={15} /> {t("board.newTask")}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/80">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
            {(
              [
                { key: "board" as const, label: t("board.board"), icon: LayoutGrid },
                { key: "list" as const, label: t("board.list"), icon: List },
              ]
            ).map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setView(key)}
                aria-pressed={view === key}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11.5px] font-medium transition",
                  view === key ? "bg-brand-500/15 text-brand-200" : "text-white/40 hover:text-white/70",
                )}
              >
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("board.searchPh")}
              className="input input-icon h-9 w-full py-1.5 sm:w-56"
            />
          </div>

          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="select h-9 w-auto py-1.5 text-[12px]"
            aria-label={t("board.assignee")}
          >
            <option value="all">{t("board.allAssignees")}</option>
            {assignees.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="select h-9 w-auto py-1.5 text-[12px]"
            aria-label={t("board.priority")}
          >
            <option value="all">{t("board.allPriorities")}</option>
            <option value="LOW">{lang === "pt" ? "Baixa" : "Low"}</option>
            <option value="MEDIUM">{lang === "pt" ? "Média" : "Medium"}</option>
            <option value="HIGH">{lang === "pt" ? "Alta" : "High"}</option>
            <option value="URGENT">{lang === "pt" ? "Urgente" : "Urgent"}</option>
          </select>

          {hasFilters && (
            <button type="button" onClick={clearFilters} className="btn-ghost h-9 px-2.5 text-[11.5px]">
              <X size={13} /> {t("board.clearFilters")}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {view === "board" && (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => scrollBoard(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-white/45 transition hover:bg-white/[0.06] hover:text-white" aria-label="Scroll left">
                <ChevronLeft size={15} />
              </button>
              <button type="button" onClick={() => scrollBoard(1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-white/45 transition hover:bg-white/[0.06] hover:text-white" aria-label="Scroll right">
                <ChevronRight size={15} />
              </button>
            </div>
          )}
          <span className="text-[11px] text-white/30">
            {hasFilters ? t("board.filteredCount", { n: filtered.length, total: tasks.length }) : t("board.tasksCount", { n: tasks.length })}
          </span>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 overflow-hidden">
          {view === "board" ? (
            <DndContext sensors={sensors} onDragEnd={onDragEnd}>
              <div ref={boardScrollRef} className="-mx-1 flex gap-3 overflow-x-auto scroll-smooth px-1 pb-3">
                {statuses.map((status) => (
                  <Column
                    key={status.id}
                    status={status}
                    tasks={byStatus.get(status.key) ?? []}
                    onSelect={setSelectedId}
                    onAdd={openCreate}
                  />
                ))}
              </div>
            </DndContext>
          ) : (
            <TaskList tasks={filtered} statuses={statuses} onSelect={setSelectedId} />
          )}
        </div>

        <aside className="min-w-0 space-y-4 2xl:sticky 2xl:top-20 2xl:self-start">
          <Card className="p-5">
            <SectionHeading title={t("board.overview")} hint={t("board.overviewHint")} />
            <div className="mt-4 flex items-end justify-between">
              <span className="text-[11px] text-white/40">{t("board.totalTasks")}</span>
              <span className="text-2xl font-semibold text-white">{tasks.length}</span>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-white/40">{t("board.completion")}</span>
                <span className="font-semibold text-mint-300">{completion}%</span>
              </div>
              <Progress value={completion} tone="green" className="mt-2" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { label: t("board.inProgress"), value: inProgress, tone: "text-amber-300", icon: Clock3 },
                { label: t("board.done"), value: done, tone: "text-mint-300", icon: CheckCircle2 },
                { label: t("board.overdue"), value: overdue, tone: "text-rose-300", icon: CircleAlert },
                { label: t("board.assignees"), value: assignees.length, tone: "text-brand-300", icon: Users },
              ].map(({ label, value, tone, icon: Icon }) => (
                <div key={label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                  <span className={cn("flex items-center gap-1.5 text-[10px] text-white/35", tone)}>
                    <Icon size={11} /> {label}
                  </span>
                  <div className="mt-1 text-lg font-semibold text-white/85">{value}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeading title={t("board.quickFilters")} />
            <div className="mt-3 space-y-1.5">
              {(
                [
                  { key: "mine" as const, label: t("board.myTasks") },
                  { key: "high" as const, label: t("board.highPriority") },
                  { key: "overdue" as const, label: t("board.overdue") },
                ]
              ).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={quick[key]}
                  onClick={() => setQuick((prev) => ({ ...prev, [key]: !prev[key] }))}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[12px] transition",
                    quick[key]
                      ? "bg-brand-500/15 text-brand-100"
                      : "text-white/50 hover:bg-white/[0.04] hover:text-white/80",
                  )}
                >
                  <span>{label}</span>
                  <span
                    className={cn(
                      "flex h-4 w-7 items-center rounded-full p-0.5 transition",
                      quick[key] ? "bg-brand-400" : "bg-white/10",
                    )}
                  >
                    <span
                      className={cn(
                        "h-3 w-3 rounded-full bg-white transition",
                        quick[key] ? "translate-x-3" : "translate-x-0",
                      )}
                    />
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeading title={t("board.teamActivity")} />
            <div className="mt-3 space-y-3">
              {activity.length === 0 && <p className="text-[11.5px] text-white/30">{t("board.noActivity")}</p>}
              {activity.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedId(task.id)}
                  className="flex w-full items-start gap-2.5 text-left"
                >
                  <Avatar name={task.assignee?.name ?? "?"} size="xs" className="mt-0.5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11.5px] text-white/60">
                      {task.assignee?.name ?? t("board.notAssigned")}
                    </span>
                    <span className="block truncate text-[11px] text-white/35">{task.title}</span>
                    <span className="mt-0.5 block text-[10px] text-white/25">{relativeTime(task.updatedAt, lang)}</span>
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </aside>
      </div>

      <p className="text-[11px] text-white/25">{t("board.dragHint")}</p>

      {/* Task drawer */}
      {selected && (
        <div className="fixed inset-0 z-[70] flex justify-end">
          <div className="absolute inset-0 bg-ink-950/70 backdrop-blur-sm" onClick={() => setSelectedId(null)} aria-hidden="true" />
          <div className="relative flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[var(--surface)] shadow-glow">
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill status={selected.statusKey} />
                  <PriorityPill priority={selected.priority} />
                </div>
                <h2 className="mt-3 text-lg font-semibold leading-snug text-white">{selected.title}</h2>
              </div>
              <button
                onClick={() => setSelectedId(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/40 hover:bg-white/[0.06] hover:text-white"
                aria-label={t("common.close")}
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
                  <span className="inline-flex items-center gap-2 text-[12px] text-white/40"><CalendarDays size={14} /> {t("board.startDate")}</span>
                  <span className="text-[12.5px] font-medium text-white/75">{formatDate(selected.startDate || null, locale) ?? "—"}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <span className="inline-flex items-center gap-2 text-[12px] text-white/40"><CalendarDays size={14} /> {t("board.endDate")}</span>
                  <span className={cn("text-[12.5px] font-medium", selected.isOverdue ? "text-rose-300" : "text-white/75")}>{formatDate(selected.dueDate, locale) ?? t("tasks.noDue")}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <span className="inline-flex items-center gap-2 text-[12px] text-white/40"><Users size={14} /> {t("board.responsible")}</span>
                  <span className="text-[12.5px] font-medium text-white/75">{selected.responsible?.name || selected.assignee?.name || t("board.notAssigned")}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <span className="inline-flex items-center gap-2 text-[12px] text-white/40"><Users size={14} /> {t("board.department")}</span>
                  <span className="text-[12.5px] font-medium text-white/75">{selected.department?.name || "—"}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <span className="inline-flex items-center gap-2 text-[12px] text-white/40"><Users size={14} /> {t("board.assignee")}</span>
                  {selected.assignee ? (
                    <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-white/75">
                      <Avatar name={selected.assignee.name} size="xs" /> {selected.assignee.name}
                    </span>
                  ) : (
                    <span className="text-[12.5px] text-white/35">{t("board.notAssigned")}</span>
                  )}
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
                  <div className="text-[12px] text-white/40">{t("board.dueState")}</div>
                  <div className={cn("mt-1 text-[12.5px] font-medium", selected.isOverdue ? "text-rose-300" : selected.isNearEnd ? "text-amber-300" : "text-mint-300")}>
                    {selected.isOverdue ? t("board.dueLate") : selected.isNearEnd ? t("board.dueSoon") : t("board.dueOk")}
                  </div>
                </div>
                {selected.isOverdue && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-200/80">
                    <CircleAlert size={14} /> {t("board.overdueNotice")}
                  </div>
                )}
              </div>

              {selected.comment && (
                <div>
                  <div className="kicker mb-2">{t("board.comment")}</div>
                  <p className="text-[13px] leading-relaxed text-white/55 whitespace-pre-wrap">{selected.comment}</p>
                </div>
              )}

              <div>
                <div className="kicker mb-2">{t("board.evidence")}</div>
                {(selected.evidence || []).length === 0 ? (
                  <p className="text-[12px] text-white/35">{t("board.evidenceHint")}</p>
                ) : (
                  <div className="space-y-2">
                    {(selected.evidence || []).map((ev, i) => (
                      <a key={i} href={ev.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11.5px] hover:border-brand-400/30">
                        <span className="truncate text-white/75">{ev.name}</span>
                        <span className="shrink-0 text-[10px] text-white/30">{ev.type === "file" ? "Ficheiro" : "Link"}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <span className="label">{t("board.moveTo")}</span>
                <select
                  className="select"
                  value={selected.statusKey}
                  onChange={(e) => { void moveTask(selected.id, e.target.value); }}
                >
                  {statuses.map((status) => (
                    <option key={status.key} value={status.key}>{statusName(status, lang)}</option>
                  ))}
                </select>
              </div>
            </div>

            {currentUserId && (
              <div className="border-t border-white/[0.06] p-5 space-y-2">
                <button onClick={() => void selfAssign(selected.id)} className="btn-outline w-full">
                  <CheckCircle2 size={15} /> {t("board.assignToMe")}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => void moveTask(selected.id, "DONE")} className="btn-soft w-full">{t("board.markDone")}</button>
                  <button onClick={() => void moveTask(selected.id, "ARCHIVED")} className="btn-ghost w-full">{t("board.markArchived")}</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("board.newTask")}
        description={t("board.newTaskDesc", { project: project?.name ?? "" })}
        footer={
          <>
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-ghost">
              {t("common.cancel")}
            </button>
            <button type="submit" form="task-form" disabled={creating} className="btn-primary">
              {creating ? t("board.creating") : t("board.addTask")}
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
                <option value="LOW">{lang === "pt" ? "Baixa" : "Low"}</option>
                <option value="MEDIUM">{lang === "pt" ? "Média" : "Medium"}</option>
                <option value="HIGH">{lang === "pt" ? "Alta" : "High"}</option>
                <option value="URGENT">{lang === "pt" ? "Urgente" : "Urgent"}</option>
              </select>
            </label>
            <label className="block">
              <span className="label">{t("board.status")}</span>
              <select className="select" value={statusKey} onChange={(e) => setStatusKey(e.target.value)}>
                {statuses.map((status) => (
                  <option key={status.key} value={status.key}>
                    {statusName(status, lang)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("board.startDate")}</span>
              <input className="input" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
            </label>
            <label className="block">
              <span className="label">{t("board.endDate")}</span>
              <input className="input" type="date" min={startDate || undefined} value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("board.department")}</span>
              <select className="select" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                <option value="">{t("projects.dept.none")}</option>
                {(project as any)?.workspaceId && []}
                {Array.from(new Map(members.filter(m=>m.departmentId && m.departmentName).map(m => [m.departmentId, m.departmentName])).entries()).map(([id, name]) => (
                  <option key={String(id)} value={String(id)}>{String(name)}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">{t("board.responsible")}</span>
              <select className="select" value={responsibleUserId} onChange={(e) => setResponsibleUserId(e.target.value)}>
                <option value="">{t("projects.resp.none")}</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>{member.name}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="label">{t("board.assignee")}</span>
            <select className="select" value={assigneeUserId} onChange={(e) => setAssigneeUserId(e.target.value)}>
              <option value="">{t("board.notAssigned")}</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="label">
              {t("board.description")} <span className="text-white/25">({t("common.optional")})</span>
            </span>
            <textarea
              className="input min-h-[80px] resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("projects.form.descPh")}
            />
          </label>

          <label className="block">
            <span className="label">{t("board.comment")} <span className="text-white/25">({t("common.optional")})</span></span>
            <textarea className="input min-h-[70px] resize-none" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("projects.form.commentPh")} />
          </label>

          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[12.5px] font-medium text-white/80">{t("board.evidence")}</div>
                <div className="mt-0.5 text-[11px] text-white/35">{t("board.evidenceHint")}</div>
              </div>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <input className="input" value={evName} onChange={(e)=>setEvName(e.target.value)} placeholder={t("board.evidenceName")} />
              <input className="input" value={evUrl} onChange={(e)=>setEvUrl(e.target.value)} placeholder={t("board.evidenceUrl")} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={addEvidenceLink} className="btn-soft btn-sm">{t("board.addEvidenceLink")}</button>
              <label className="btn-outline btn-sm cursor-pointer">
                {t("board.addEvidenceFile")}
                <input type="file" className="hidden" onChange={(e)=>{ const f=e.target.files?.[0]||null; void addEvidenceFile(f); e.currentTarget.value=''; }} />
              </label>
            </div>
            {evidence.length > 0 && (
              <div className="mt-3 space-y-2">
                {evidence.map((ev, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11.5px]">
                    <div className="min-w-0">
                      <div className="truncate text-white/75">{ev.name}</div>
                      <div className="truncate text-[10px] text-white/30">{ev.type === 'file' ? 'Ficheiro' : ev.url}</div>
                    </div>
                    <button type="button" onClick={()=>setEvidence(prev=>prev.filter((_,idx)=>idx!==i))} className="text-[10px] text-rose-300 hover:text-rose-200">{t("board.remove")}</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
}

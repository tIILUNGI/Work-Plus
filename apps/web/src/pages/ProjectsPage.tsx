import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  Filter,
  FolderKanban,
  Lock,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { getAccess } from "../lib/access";
import { useT } from "../i18n";
import {
  Badge,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  PriorityPill,
  cn,
} from "../components/ui";

type Project = {
  id: string;
  name: string;
  description: string | null;
  type: string;
  status: string;
  priority: string;
  dueDate: string | null;
};

const filters = [
  { key: "ALL", label: "Todos" },
  { key: "SHARED", label: "Partilhados" },
  { key: "PERSONAL", label: "Pessoais" },
];

function formatDate(value: string | null) {
  if (!value) return "Sem prazo";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("pt-PT", { day: "2-digit", month: "short", year: "numeric" });
}

export function ProjectsPage() {
  const { t } = useT();
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const access = getAccess(ws);
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [name, setName] = useState("");
  const [type, setType] = useState<"PERSONAL" | "SHARED">("SHARED");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [dueDate, setDueDate] = useState("");

  async function load() {
    if (!ws) return;
    setLoading(true);
    setError(null);
    try {
      setProjects(await api.get<Project[]>(`/api/v1/workspaces/${ws.id}/projects`));
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("projects.errorLoad"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [ws?.id]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!ws || !name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const project = await api.post<Project>(`/api/v1/workspaces/${ws.id}/projects`, {
        name: name.trim(),
        type,
        description: description.trim(),
        priority,
        dueDate: dueDate || null,
      });
      setName("");
      setDescription("");
      setDueDate("");
      setPriority("MEDIUM");
      setType("SHARED");
      setModalOpen(false);
      await load();
      if (project?.id) navigate(`/app/projects/${project.id}`);
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("projects.errorCreate"));
    } finally {
      setCreating(false);
    }
  }

  const visible = useMemo(
    () =>
      projects.filter((p) => {
        const matchType = filter === "ALL" || p.type === filter;
        const matchQuery = !query.trim() || p.name.toLowerCase().includes(query.trim().toLowerCase());
        return matchType && matchQuery;
      }),
    [projects, filter, query],
  );

  const counts = {
    ALL: projects.length,
    SHARED: projects.filter((p) => p.type === "SHARED").length,
    PERSONAL: projects.filter((p) => p.type === "PERSONAL").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Portefólio"
        title={t("projects.title")}
        subtitle="Crie e gerencie projetos pessoais ou partilhados. Cada projeto tem o seu próprio quadro, estados e tarefas."
        actions={
          <button onClick={() => setModalOpen(true)} className="btn-primary">
            <Plus size={15} /> {t("projects.new")}
          </button>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/80">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-white/[0.07] bg-white/[0.025] p-1">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-lg px-3.5 py-1.5 text-[12px] font-medium transition",
                filter === f.key
                  ? "bg-white/[0.09] text-white shadow-soft"
                  : "text-white/40 hover:text-white/70",
              )}
            >
              {f.label}
              <span className="ml-1.5 text-[10px] text-white/30">{counts[f.key as keyof typeof counts]}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("projects.search")}
            className="input input-icon py-2"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          title={projects.length === 0 ? t("projects.emptyTitle") : t("projects.emptyFound")}
          description={
            projects.length === 0
              ? "Crie o primeiro projeto para organizar tarefas, prazos e responsáveis."
              : "Experimente outro filtro ou limpe a pesquisa."
          }
          action={
            projects.length === 0 ? (
              <button onClick={() => setModalOpen(true)} className="btn-primary">
                <Plus size={15} /> {t("projects.create")}
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((project) => (
            <Link
              key={project.id}
              to={`/app/projects/${project.id}`}
              className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-[var(--surface)] p-5 shadow-card transition duration-300 hover:-translate-y-0.5 hover:border-brand-400/25 hover:shadow-glow"
            >
              <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-brand-500/10 blur-2xl opacity-0 transition group-hover:opacity-100" />
              <div className="relative flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500/20 to-brand-700/10 text-brand-300 ring-1 ring-inset ring-white/[0.06]">
                  <FolderKanban size={19} />
                </span>
                <div className="flex items-center gap-2">
                  <Badge tone={project.type === "PERSONAL" ? "neutral" : "blue"}>
                    {project.type === "PERSONAL" ? <Lock size={10} /> : <Users size={10} />}
                    {project.type === "PERSONAL" ? t("projects.filter.personal") : t("projects.filter.shared")}
                  </Badge>
                  <ArrowUpRight size={16} className="text-white/20 transition group-hover:text-brand-300" />
                </div>
              </div>

              <h2 className="relative mt-4 truncate text-[15px] font-semibold text-white">{project.name}</h2>
              <p className="relative mt-1.5 line-clamp-2 min-h-[36px] text-[12.5px] leading-relaxed text-white/40">
                {project.description || "Sem descrição. Abra o projeto para adicionar contexto e tarefas."}
              </p>

              <div className="relative mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-white/45">
                  <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />
                  {project.status === "ACTIVE" ? t("projects.filter.active") : project.status}
                </span>
                <PriorityPill priority={project.priority} />
                <span className="ml-auto inline-flex items-center gap-1.5 text-[10.5px] text-white/30">
                  <CalendarDays size={11} /> {formatDate(project.dueDate)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 text-[11px] text-white/25">
        <Filter size={12} />
        {visible.length} de {projects.length} projetos visíveis
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t("projects.new")}
        description="Defina o essencial. Pode ajustar tudo mais tarde."
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost">
              Cancelar
            </button>
            <button type="submit" form="project-form" disabled={creating} className="btn-primary">
              {creating ? t("projects.creating") : "Criar projeto"}
            </button>
          </>
        }
      >
        <form id="project-form" onSubmit={onCreate} className="space-y-4">
          <label className="block">
            <span className="label">{t("projects.form.name")}</span>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex.: Redesenho do site"
              required
              autoFocus
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("projects.form.type")}</span>
              <select className="select" value={type} onChange={(e) => setType(e.target.value as "PERSONAL" | "SHARED")}>
                <option value="SHARED">{t("projects.form.typeShared")}</option>
                <option value="PERSONAL">{t("projects.form.typePersonal")}</option>
              </select>
            </label>
            <label className="block">
              <span className="label">{t("projects.form.priority")}</span>
              <select className="select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="LOW">Baixa</option>
                <option value="MEDIUM">Média</option>
                <option value="HIGH">Alta</option>
                <option value="URGENT">Urgente</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="label">Prazo <span className="text-white/25">(opcional)</span></span>
            <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>

          <label className="block">
            <span className="label">Descrição <span className="text-white/25">(opcional)</span></span>
            <textarea
              className="input min-h-[90px] resize-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Objetivo, âmbito ou contexto do projeto..."
            />
          </label>
        </form>
      </Modal>
    </div>
  );
}

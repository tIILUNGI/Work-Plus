import { useT } from "../i18n";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, BellRing, CheckCheck, CircleAlert, Clock3, Inbox, MailCheck, Sparkles } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { Badge, Card, EmptyState, PageHeader, cn } from "../components/ui";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  readAt: string | null;
  createdAt: string;
};

function iconFor(type: string) {
  if (type.includes("task")) return BellRing;
  if (type.includes("project")) return Sparkles;
  if (type.includes("invite")) return MailCheck;
  return Bell;
}

function relativeTime(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const diff = Date.now() - d.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "agora mesmo";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  return d.toLocaleDateString("pt-PT", { day: "2-digit", month: "short" });
}

export function NotificationsPage() {
  const { t } = useT();
  const [items, setItems] = useState<Notification[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setItems(await api.get<Notification[]>("/api/v1/notifications"));
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : "Falha ao carregar notificações");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function markRead(id: string) {
    try {
      await api.patch(`/api/v1/notifications/${id}/read`);
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : "Falha ao marcar como lida");
    }
  }

  async function markAll() {
    setBusy(true);
    try {
      await Promise.all(items.filter((n) => !n.readAt).map((n) => api.patch(`/api/v1/notifications/${n.id}/read`)));
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : "Falha ao marcar notificações");
    } finally {
      setBusy(false);
    }
  }

  const unread = items.filter((n) => !n.readAt).length;
  const visible = useMemo(() => (onlyUnread ? items.filter((n) => !n.readAt) : items), [items, onlyUnread]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Atividade"
        title={t("notif.title")}
        subtitle="Atualizações sobre tarefas, atribuições e colaboração no seu espaço de trabalho."
        actions={
          <>
            <button
              onClick={() => setOnlyUnread((v) => !v)}
              className={cn("btn-outline", onlyUnread && "border-brand-400/40 bg-brand-500/10 text-brand-200")}
            >
              <Inbox size={15} /> {onlyUnread ? "A mostrar não lidas" : "Só não lidas"}
            </button>
            <button onClick={() => void markAll()} disabled={unread === 0 || busy} className="btn-primary">
              <CheckCheck size={15} /> {busy ? "A marcar..." : "Marcar todas"}
            </button>
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/80">
          {error}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total", value: items.length, icon: Bell, tone: "text-brand-300" },
          { label: "Não lidas", value: unread, icon: CircleAlert, tone: "text-amber-300" },
          { label: "Lidas", value: items.length - unread, icon: CheckCheck, tone: "text-mint-300" },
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

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={items.length === 0 ? "Sem notificações" : "Tudo em dia"}
          description={
            items.length === 0
              ? "Quando houver novidades sobre tarefas ou colaboração, aparecem aqui."
              : "Não tem notificações por ler. Bom trabalho."
          }
        />
      ) : (
        <div className="space-y-2">
          {visible.map((n) => {
            const Icon = iconFor(n.type);
            return (
              <div
                key={n.id}
                className={cn(
                  "flex items-start gap-4 rounded-2xl border p-4 transition sm:p-5",
                  n.readAt
                    ? "border-white/[0.06] bg-white/[0.015]"
                    : "border-brand-400/15 bg-brand-500/[0.045]",
                )}
              >
                <span
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                    n.readAt ? "bg-white/[0.04] text-white/30" : "bg-brand-500/15 text-brand-300",
                  )}
                >
                  <Icon size={17} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className={cn("text-[13.5px] font-semibold", n.readAt ? "text-white/60" : "text-white")}>
                      {n.title}
                    </h3>
                    {!n.readAt && <Badge tone="blue" dot>Nova</Badge>}
                  </div>
                  {n.body && <p className="mt-1 text-[12.5px] leading-relaxed text-white/40">{n.body}</p>}
                  <div className="mt-2 inline-flex items-center gap-1.5 text-[10.5px] text-white/25">
                    <Clock3 size={11} /> {relativeTime(n.createdAt)}
                  </div>
                </div>

                {!n.readAt ? (
                  <button onClick={() => void markRead(n.id)} className="btn-soft btn-sm shrink-0">
                    Marcar lida
                  </button>
                ) : (
                  <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-[10.5px] text-white/25">
                    <CheckCheck size={12} /> Lida
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-white/25">
        As notificações são geradas pelas ações reais no workspace.{" "}
        <Link to="/app/settings" className="text-brand-300/80 hover:text-brand-200">
          Gerir preferências
        </Link>
      </p>
    </div>
  );
}

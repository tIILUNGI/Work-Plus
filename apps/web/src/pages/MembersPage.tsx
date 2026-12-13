import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Building2, Copy, Mail, Plus, ShieldCheck, UserPlus, Users } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { useT } from "../i18n";
import { Avatar, Badge, Card, EmptyState, Modal, PageHeader, SectionHeading, cn, type Tone } from "../components/ui";

type Member = { id: string; name: string; email: string; role: string; status: string };
type Invite = { id: string; email: string; role: string; status: string };

const roleMeta: Record<string, { label: string; tone: Tone }> = {
  OWNER: { label: "Owner", tone: "blue" },
  ADMIN: { label: "Administrador", tone: "violet" },
  MANAGER: { label: "Gestor", tone: "cyan" },
  MEMBER: { label: "Membro", tone: "neutral" },
  GUEST: { label: "Convidado", tone: "amber" },
};

export function MembersPage() {
  const { t } = useT();
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  const isOrg = ws?.type === "ORGANIZATION";

  async function load() {
    if (!ws) return;
    setLoading(true);
    setError(null);
    try {
      setMembers(await api.get<Member[]>(`/api/v1/workspaces/${ws.id}/members`));
      if (ws.type === "ORGANIZATION") {
        try {
          setInvites(await api.get<Invite[]>(`/api/v1/workspaces/${ws.id}/invitations`));
        } catch {
          /* sem permissão para listar convites */
        }
      }
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : "Falha ao carregar membros");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [ws?.id]);

  async function onInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!ws) return;
    setError(null);
    setNotice(null);
    setSending(true);
    try {
      const result = await api.post<{ devToken?: string }>(`/api/v1/workspaces/${ws.id}/invitations`, { email, role });
      setNotice(result.devToken ? `Convite criado. Token de desenvolvimento: ${result.devToken}` : "Convite criado com sucesso.");
      setEmail("");
      setInviteOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : "Falha ao enviar o convite");
    } finally {
      setSending(false);
    }
  }

  async function copyToken() {
    if (!notice) return;
    const token = notice.split("Token de desenvolvimento: ")[1];
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard indisponível */
    }
  }

  const activeCount = useMemo(() => members.filter((m) => m.status === "ACTIVE").length, [members]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Pessoas"
        title={t("members.title")}
        subtitle="As pessoas que colaboram neste espaço de trabalho, as suas funções e os convites pendentes."
        actions={
          isOrg ? (
            <button onClick={() => setInviteOpen(true)} className="btn-primary">
              <UserPlus size={15} /> Convidar membro
            </button>
          ) : (
            <Badge tone="neutral">
              <Building2 size={11} /> Espaço pessoal
            </Badge>
          )
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/80">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-mint-400/20 bg-mint-500/[0.07] px-4 py-3 text-[12.5px] text-mint-200/85">
          <div className="flex items-start justify-between gap-3">
            <p className="break-all">{notice}</p>
            {notice.includes("Token") && (
              <button onClick={() => void copyToken()} className="btn-soft btn-sm shrink-0">
                <Copy size={12} /> {copied ? "Copiado" : "Copiar"}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Membros ativos", value: activeCount, icon: Users, tone: "text-brand-300" },
          { label: "Convites pendentes", value: invites.filter((i) => i.status === "PENDING").length, icon: Mail, tone: "text-amber-300" },
          { label: "Espaço de trabalho", value: ws?.type === "ORGANIZATION" ? "Organização" : "Pessoal", icon: Building2, tone: "text-mint-300", text: true },
        ].map(({ label, value, icon: Icon, tone, text }) => (
          <Card key={label} className="flex items-center gap-4 p-4">
            <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.05]", tone)}>
              <Icon size={18} />
            </span>
            <div>
              <div className="text-[11px] text-white/40">{label}</div>
              <div className={cn("font-semibold text-white", text ? "text-[15px]" : "text-xl")}>{value}</div>
            </div>
          </Card>
        ))}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/35">Equipa</h2>
          <span className="text-[11px] text-white/25">{members.length} pessoas</span>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
            ))}
          </div>
        ) : members.length === 0 ? (
          <EmptyState icon={Users} title="Sem membros" description="Convide a primeira pessoa para colaborar." />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {members.map((member) => {
              const meta = roleMeta[member.role] ?? { label: member.role, tone: "neutral" as Tone };
              return (
                <Card key={member.id} className="group relative overflow-hidden p-5 transition hover:border-white/15">
                  <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-brand-500/10 blur-2xl opacity-0 transition group-hover:opacity-100" />
                  <div className="relative flex items-start justify-between">
                    <Avatar name={member.name} size="lg" />
                    <div className="flex flex-col items-end gap-1.5">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="inline-flex items-center gap-1 text-[10px] text-white/30">
                        <BadgeCheck size={10} className={member.status === "ACTIVE" ? "text-mint-400" : "text-white/25"} />
                        {member.status === "ACTIVE" ? "Ativo" : member.status}
                      </span>
                    </div>
                  </div>
                  <div className="relative mt-4 truncate text-[14px] font-semibold text-white">{member.name}</div>
                  <div className="relative mt-0.5 truncate text-[12px] text-white/40">{member.email}</div>
                  <div className="relative mt-4 flex items-center gap-1.5 border-t border-white/[0.06] pt-3 text-[10.5px] text-white/30">
                    <ShieldCheck size={12} className="text-brand-300/70" />
                    {member.role === "OWNER" ? "Acesso total ao workspace" : "Acesso conforme a função"}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {invites.length > 0 && (
        <Card className="overflow-hidden">
          <div className="border-b border-white/[0.06] p-5">
            <SectionHeading title="Convites" hint="Pendentes e aceites" icon={Mail} />
          </div>
          <div className="divide-y divide-white/[0.05]">
            {invites.map((invite) => {
              const meta = roleMeta[invite.role] ?? { label: invite.role, tone: "neutral" as Tone };
              return (
                <div key={invite.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] text-white/40">
                    <Mail size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[12.5px] font-medium text-white/80">{invite.email}</div>
                    <div className="text-[10.5px] text-white/30">Convite por email</div>
                  </div>
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                  <Badge tone={invite.status === "PENDING" ? "amber" : "green"} dot>
                    {invite.status === "PENDING" ? "Pendente" : invite.status}
                  </Badge>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Convidar membro"
        description="Envie um convite para juntar alguém a este espaço de trabalho."
        footer={
          <>
            <button type="button" onClick={() => setInviteOpen(false)} className="btn-ghost">
              Cancelar
            </button>
            <button type="submit" form="invite-form" disabled={sending} className="btn-primary">
              {sending ? "A enviar..." : "Enviar convite"}
            </button>
          </>
        }
      >
        <form id="invite-form" onSubmit={onInvite} className="space-y-4">
          <label className="block">
            <span className="label">Email</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="pessoa@empresa.com"
              required
              autoFocus
            />
          </label>
          <label className="block">
            <span className="label">Função</span>
            <select className="select" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="MEMBER">Membro</option>
              <option value="MANAGER">Gestor</option>
              <option value="ADMIN">Administrador</option>
              <option value="GUEST">Convidado</option>
            </select>
          </label>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] leading-relaxed text-white/35">
            <span className="font-medium text-white/60">Permissões:</span> gestores e administradores podem criar
            projetos partilhados e atribuir tarefas. Membros podem autoatribuir-se e mover as suas tarefas.
          </div>
        </form>
      </Modal>
    </div>
  );
}

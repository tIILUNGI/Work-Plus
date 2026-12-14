import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { useT } from "../i18n";
import { Avatar, Badge, Card, EmptyState, Modal, PageHeader, SectionHeading, cn, type Tone } from "../components/ui";
import { EMPLOYMENT_OPTIONS, ROLE_OPTIONS, type Department, type Invite, type Member } from "../types/company";

const roleTone: Record<string, Tone> = {
  OWNER: "blue",
  ADMIN: "violet",
  MANAGER: "cyan",
  MEMBER: "neutral",
  GUEST: "amber",
};

const statusTone: Record<string, Tone> = {
  ACTIVE: "green",
  INVITED: "amber",
  SUSPENDED: "red",
};

function roleLabel(t: (key: string) => string, role: string) {
  return t(`team.role.${role.toLowerCase()}`);
}

function employmentLabel(t: (key: string) => string, value: string) {
  const map: Record<string, string> = {
    FULL_TIME: "fullTime",
    PART_TIME: "partTime",
    CONTRACT: "contract",
    INTERN: "intern",
  };
  return t(`team.employment.${map[value] ?? "fullTime"}`);
}

function statusLabel(t: (key: string) => string, status: string) {
  const map: Record<string, string> = { ACTIVE: "active", INVITED: "invited", SUSPENDED: "suspended" };
  return t(`team.status.${map[status] ?? "invited"}`);
}

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  jobTitle: "",
  departmentId: "",
  role: "MEMBER",
  managerUserId: "",
  startDate: "",
  employmentType: "FULL_TIME",
  location: "",
  notes: "",
  invite: true,
};

type MemberForm = typeof emptyForm;

export function MembersPage() {
  const { t, locale } = useT();
  const currentUser = useAuthStore((s) => s.user);
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const [members, setMembers] = useState<Member[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [query, setQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const isOrg = ws?.type === "ORGANIZATION";
  const canManage = ["OWNER", "ADMIN", "MANAGER"].includes(ws?.role ?? "");

  async function load() {
    if (!ws) return;
    setLoading(true);
    setError(null);
    try {
      const [team, deps] = await Promise.all([
        api.get<Member[]>(`/api/v1/workspaces/${ws.id}/members`),
        api.get<Department[]>(`/api/v1/workspaces/${ws.id}/departments`).catch(() => []),
      ]);
      setMembers(team);
      setDepartments(deps);
      if (ws.type === "ORGANIZATION") {
        try {
          setInvites(await api.get<Invite[]>(`/api/v1/workspaces/${ws.id}/invitations`));
        } catch {
          setInvites([]);
        }
      }
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("team.errorLoad"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [ws?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((member) => {
      if (departmentFilter && member.departmentId !== departmentFilter) return false;
      if (roleFilter && member.role !== roleFilter) return false;
      if (!q) return true;
      return [member.name, member.email, member.jobTitle, member.departmentName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q));
    });
  }, [members, query, departmentFilter, roleFilter]);

  const pendingInvites = invites.filter((invite) => invite.status === "PENDING");
  const activeCount = members.filter((m) => m.status === "ACTIVE").length;

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(member: Member) {
    setEditing(member);
    setModalOpen(true);
  }

  async function removeMember(member: Member) {
    if (!ws) return;
    if (!window.confirm(t("team.removeConfirm", { name: member.name }))) return;
    setError(null);
    setNotice(null);
    try {
      await api.delete(`/api/v1/workspaces/${ws.id}/members/${member.id}`);
      setNotice(t("team.removed"));
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("team.errorRemove"));
    }
  }

  async function resendInvite(invite: Invite) {
    if (!ws) return;
    setError(null);
    try {
      await api.post(`/api/v1/workspaces/${ws.id}/invitations`, {
        email: invite.email,
        role: invite.role,
        name: invite.name ?? "",
        departmentId: invite.departmentId ?? null,
        jobTitle: invite.jobTitle ?? "",
      });
      setNotice(t("team.inviteSent"));
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("team.errorInvite"));
    }
  }

  function formatDate(value: string | null) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
  }

  if (!ws) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("members.kicker")}
        title={t("team.title")}
        subtitle={t("team.subtitle")}
        actions={
          isOrg ? (
            <>
              <Link to="/app/company" className="btn-outline">
                <Building2 size={14} /> {t("company.title")}
              </Link>
              {canManage && (
                <button type="button" onClick={openCreate} className="btn-primary">
                  <UserPlus size={15} /> {t("team.add")}
                </button>
              )}
            </>
          ) : (
            <Badge tone="neutral">
              <Building2 size={11} /> {t("common.personal")}
            </Badge>
          )
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/85">{error}</div>
      )}
      {notice && (
        <div className="rounded-xl border border-mint-400/20 bg-mint-500/[0.07] px-4 py-3 text-[12.5px] text-mint-200/90">{notice}</div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: t("team.stats.total"), value: members.length, icon: Users, tone: "text-brand-300" },
          { label: t("team.stats.active"), value: activeCount, icon: ShieldCheck, tone: "text-mint-300" },
          { label: t("team.stats.pending"), value: pendingInvites.length, icon: Mail, tone: "text-amber-300" },
          { label: t("team.stats.departments"), value: departments.length, icon: Building2, tone: "text-cyan-300" },
        ].map(({ label, value, icon: Icon, tone }) => (
          <Card key={label} className="flex items-center gap-4 p-4">
            <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.05]", tone)}>
              <Icon size={18} />
            </span>
            <div className="min-w-0">
              <div className="truncate text-[11px] text-white/40">{label}</div>
              <div className="text-xl font-semibold text-white">{value}</div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px]">
          <label className="relative block">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
            <input
              className="input pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("team.search")}
            />
          </label>
          <select className="select" value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} aria-label={t("team.form.department")}>
            <option value="">{t("team.allDepartments")}</option>
            {departments.map((dep) => (
              <option key={dep.id} value={dep.id}>{dep.name}</option>
            ))}
          </select>
          <select className="select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} aria-label={t("team.form.role")}>
            <option value="">{t("team.allRoles")}</option>
            {ROLE_OPTIONS.map((role) => (
              <option key={role.value} value={role.value}>{roleLabel(t, role.value)}</option>
            ))}
          </select>
        </div>
      </Card>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <SectionHeading title={t("team.section")} hint={t("team.subtitle")} />
          <span className="text-[11px] text-white/25">{filtered.length} {filtered.length === 1 ? t("common.person") : t("team.people")}</span>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title={members.length === 0 ? t("team.empty") : t("team.emptyFilter")}
            description={members.length === 0 ? t("team.emptyDesc") : t("team.emptyFilterDesc")}
            action={canManage && members.length === 0 ? (
              <button type="button" onClick={openCreate} className="btn-primary">
                <Plus size={14} /> {t("team.add")}
              </button>
            ) : undefined}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((member) => {
              const isSelf = member.id === currentUser?.id;
              const editable = canManage && (member.role !== "OWNER" || isSelf);
              return (
                <Card key={member.id} className="group relative overflow-hidden p-5 transition hover:border-white/15">
                  <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-brand-500/10 opacity-0 blur-2xl transition group-hover:opacity-100" />
                  <div className="relative flex items-start justify-between gap-2">
                    <Avatar name={member.name} size="lg" />
                    <div className="flex flex-col items-end gap-1.5">
                      <Badge tone={roleTone[member.role] ?? "neutral"}>{roleLabel(t, member.role)}</Badge>
                      <Badge tone={statusTone[member.status] ?? "neutral"} dot>
                        {statusLabel(t, member.status)}
                      </Badge>
                    </div>
                  </div>

                  <div className="relative mt-4 flex items-center gap-1.5">
                    <span className="truncate text-[14.5px] font-semibold text-white">{member.name}</span>
                    {isSelf && <Badge tone="blue">{t("members.you")}</Badge>}
                  </div>
                  <div className="relative mt-0.5 truncate text-[12px] text-white/40">{member.jobTitle || roleLabel(t, member.role)}</div>

                  <div className="relative mt-3 flex flex-wrap items-center gap-1.5">
                    {member.departmentName ? (
                      <span
                        className="rounded-full px-2 py-0.5 text-[9.5px] font-medium"
                        style={{
                          backgroundColor: `${member.departmentColor ?? "#2f6bff"}22`,
                          color: member.departmentColor ?? "#7aa5ff",
                        }}
                      >
                        {member.departmentName}
                      </span>
                    ) : (
                      <span className="text-[9.5px] text-white/25">{t("team.noDepartment")}</span>
                    )}
                    <span className="text-[9.5px] text-white/25">{employmentLabel(t, member.employmentType)}</span>
                  </div>

                  <div className="relative mt-4 space-y-1.5 border-t border-white/[0.06] pt-3 text-[10.5px] text-white/35">
                    <div className="flex items-center gap-1.5">
                      <Mail size={11} className="shrink-0 text-white/25" />
                      <span className="truncate">{member.email}</span>
                    </div>
                    {member.phone && (
                      <div className="flex items-center gap-1.5">
                        <Phone size={11} className="shrink-0 text-white/25" />
                        <span className="truncate">{member.phone}</span>
                      </div>
                    )}
                    {member.location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin size={11} className="shrink-0 text-white/25" />
                        <span className="truncate">{member.location}</span>
                      </div>
                    )}
                    {member.startDate && (
                      <div className="flex items-center gap-1.5">
                        <CalendarDays size={11} className="shrink-0 text-white/25" />
                        <span className="truncate">{t("team.startDate", { date: formatDate(member.startDate) })}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-1.5">
                      <Users size={11} className="shrink-0 text-white/25" />
                      <span className="truncate">
                        {member.managerName ? t("team.manager", { name: member.managerName }) : t("team.noManager")}
                      </span>
                    </div>
                  </div>

                  {editable && (
                    <div className="relative mt-3 flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(member)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-white/45 transition hover:bg-white/[0.06] hover:text-white"
                      >
                        <Pencil size={11} /> {t("team.editBtn")}
                      </button>
                      {!isSelf && member.role !== "OWNER" && (
                        <button
                          type="button"
                          onClick={() => void removeMember(member)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-medium text-white/45 transition hover:bg-rose-500/10 hover:text-rose-300"
                        >
                          <Trash2 size={11} /> {t("team.remove")}
                        </button>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {pendingInvites.length > 0 && (
        <Card className="overflow-hidden">
          <div className="border-b border-white/[0.06] p-5">
            <SectionHeading title={t("team.invites")} hint={t("team.invitesHint")} />
          </div>
          <div className="divide-y divide-white/[0.05]">
            {pendingInvites.map((invite) => (
              <div key={invite.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.04] text-white/40">
                  <Mail size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-medium text-white/80">{invite.name || invite.email}</div>
                  <div className="truncate text-[10.5px] text-white/30">
                    {invite.email}
                    {invite.jobTitle ? ` · ${invite.jobTitle}` : ""}
                  </div>
                </div>
                <Badge tone={roleTone[invite.role] ?? "neutral"}>{roleLabel(t, invite.role)}</Badge>
                <Badge tone="amber" dot>{statusLabel(t, invite.status)}</Badge>
                {canManage && (
                  <button type="button" onClick={() => void resendInvite(invite)} className="btn-soft btn-sm">
                    <Send size={13} /> {t("team.resend")}
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <MemberModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        workspaceId={ws.id}
        initial={editing}
        members={members}
        departments={departments}
        onSaved={async (created) => {
          setModalOpen(false);
          setNotice(created ? t("team.created") : t("team.updated"));
          await load();
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Member form modal                                                   */
/* ------------------------------------------------------------------ */

function MemberModal({
  open,
  onClose,
  workspaceId,
  initial,
  members,
  departments,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  initial: Member | null;
  members: Member[];
  departments: Department[];
  onSaved: (created: boolean) => Promise<void>;
}) {
  const { t } = useT();
  const [form, setForm] = useState<MemberForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setForm({
        name: initial.name,
        email: initial.email,
        phone: initial.phone ?? "",
        jobTitle: initial.jobTitle ?? "",
        departmentId: initial.departmentId ?? "",
        role: initial.role,
        managerUserId: initial.managerUserId ?? "",
        startDate: initial.startDate ?? "",
        employmentType: initial.employmentType ?? "FULL_TIME",
        location: initial.location ?? "",
        notes: initial.notes ?? "",
        invite: false,
      });
    } else {
      setForm(emptyForm);
    }
  }, [open, initial]);

  function set<K extends keyof MemberForm>(key: K, value: MemberForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        jobTitle: form.jobTitle.trim(),
        departmentId: form.departmentId || null,
        role: form.role,
        managerUserId: form.managerUserId || null,
        startDate: form.startDate || null,
        employmentType: form.employmentType,
        location: form.location.trim(),
        notes: form.notes.trim(),
      };
      if (initial) {
        await api.patch(`/api/v1/workspaces/${workspaceId}/members/${initial.id}`, payload);
      } else {
        await api.post(`/api/v1/workspaces/${workspaceId}/members`, { ...payload, invite: form.invite });
      }
      await onSaved(!initial);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("team.errorSave"));
    } finally {
      setSaving(false);
    }
  }

  const managerOptions = members.filter((member) => member.id !== initial?.id);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t("team.edit") : t("team.add")}
      description={t("team.subtitle")}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost">{t("common.cancel")}</button>
          <button type="submit" form="member-form" disabled={saving} className="btn-primary">
            {saving ? t("team.form.saving") : t("team.form.save")}
          </button>
        </>
      }
    >
      <form id="member-form" onSubmit={save} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12px] text-rose-200/90">{error}</div>
        )}

        <section className="space-y-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/35">{t("team.form.personal")}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("team.form.name")} *</span>
              <input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={t("team.form.namePh")} required />
            </label>
            <label className="block">
              <span className="label">{t("team.form.email")} *</span>
              <input className="input" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder={t("team.form.emailPh")} required />
            </label>
            <label className="block">
              <span className="label">{t("team.form.phone")}</span>
              <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder={t("team.form.phonePh")} />
            </label>
            <label className="block">
              <span className="label">{t("team.form.location")}</span>
              <input className="input" value={form.location} onChange={(e) => set("location", e.target.value)} placeholder={t("team.form.locationPh")} />
            </label>
          </div>
        </section>

        <section className="space-y-3 border-t border-white/[0.06] pt-4">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/35">{t("team.form.job")}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">{t("team.form.jobTitle")}</span>
              <input className="input" value={form.jobTitle} onChange={(e) => set("jobTitle", e.target.value)} placeholder={t("team.form.jobTitlePh")} />
            </label>
            <label className="block">
              <span className="label">{t("team.form.department")}</span>
              <select className="select" value={form.departmentId} onChange={(e) => set("departmentId", e.target.value)}>
                <option value="">{t("team.noDepartment")}</option>
                {departments.map((dep) => (
                  <option key={dep.id} value={dep.id}>{dep.name}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">{t("team.form.manager")}</span>
              <select className="select" value={form.managerUserId} onChange={(e) => set("managerUserId", e.target.value)}>
                <option value="">{t("team.form.managerNone")}</option>
                {managerOptions.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}{member.jobTitle ? ` · ${member.jobTitle}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">{t("team.form.startDate")}</span>
              <input className="input" type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
            </label>
            <label className="block">
              <span className="label">{t("team.form.contract")}</span>
              <select className="select" value={form.employmentType} onChange={(e) => set("employmentType", e.target.value)}>
                {EMPLOYMENT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{employmentLabel(t, option.value)}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">{t("team.form.role")}</span>
              <select className="select" value={form.role} onChange={(e) => set("role", e.target.value)}>
                {ROLE_OPTIONS.map((role) => (
                  <option key={role.value} value={role.value}>{roleLabel(t, role.value)}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[11px] leading-relaxed text-white/35">
            {t("team.form.roleHint")}
          </p>
        </section>

        <section className="space-y-3 border-t border-white/[0.06] pt-4">
          <label className="block">
            <span className="label">{t("team.form.notes")}</span>
            <textarea
              className="input min-h-[72px] resize-none"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder={t("team.form.notesPh")}
            />
          </label>
          {!initial && (
            <label className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
              <input
                type="checkbox"
                checked={form.invite}
                onChange={(e) => set("invite", e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/[0.04]"
              />
              <span>
                <span className="block text-[12px] font-medium text-white/70">{t("team.form.invite")}</span>
                <span className="mt-0.5 block text-[10.5px] text-white/35">{t("team.form.inviteHint")}</span>
              </span>
            </label>
          )}
        </section>
      </form>
    </Modal>
  );
}

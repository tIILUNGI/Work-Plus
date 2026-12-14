import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Circle,
  ExternalLink,
  Globe,
  Layers,
  Mail,
  MapPin,
  Megaphone,
  Pencil,
  Phone,
  Plus,
  Settings2,
  Trash2,
  Users,
} from "lucide-react";
import { useAuthStore } from "../stores/auth";
import { getAccess } from "../lib/access";
import { useT } from "../i18n";
import { api, ApiRequestError } from "../services/api";
import { Avatar, Badge, Card, EmptyState, Modal, PageHeader, Progress, SectionHeading, cn } from "../components/ui";
import { DEPT_COLORS, type Announcement, type CompanyProfile, type Department, type Member } from "../types/company";
import { COUNTRIES, getCountryByCode, getCountryByName } from "../lib/countries";

type Tab = "overview" | "departments";

const EMPTY_PROFILE: CompanyProfile = {
  workspaceId: "",
  legalName: "",
  taxId: "",
  sector: "",
  size: "",
  website: "",
  phone: "",
  address: "",
  city: "",
  country: "",
  description: "",
  configured: false,
};

const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"];

export function CompanyPage() {
  const { t, locale } = useT();
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const access = getAccess(ws);
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "departments" ? "departments" : "overview";
  const [company, setCompany] = useState<CompanyProfile>(EMPTY_PROFILE);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [companyOpen, setCompanyOpen] = useState(false);
  const [deptOpen, setDeptOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  const isOrg = ws?.type === "ORGANIZATION";
  const canEditCompany = ["OWNER", "ADMIN"].includes(ws?.role ?? "");
  const canManageDepartments = access.canManageDepartments;
  const canConfigureCompany = access.canConfigureCompany;

  async function load() {
    if (!ws) return;
    setLoading(true);
    setError(null);
    try {
      const [profile, deps, team] = await Promise.all([
        api.get<CompanyProfile>(`/api/v1/workspaces/${ws.id}/company`),
        api.get<Department[]>(`/api/v1/workspaces/${ws.id}/departments`),
        api.get<Member[]>(`/api/v1/workspaces/${ws.id}/members`),
      ]);
      setCompany(profile);
      setDepartments(deps);
      setMembers(team);
      try {
        setAnnouncements(await api.get<Announcement[]>(`/api/v1/workspaces/${ws.id}/announcements`));
      } catch {
        setAnnouncements([]);
      }
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("company.errorLoad"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [ws?.id]);

  const checklist = useMemo(() => {
    const profileDone = Boolean(company.legalName && company.sector && company.phone);
    return [
      { key: "profile", done: profileDone, label: t("company.check.profile") },
      { key: "departments", done: departments.length > 0, label: t("company.check.departments") },
      { key: "heads", done: departments.length > 0 && departments.every((d) => Boolean(d.headUserId)), label: t("company.check.heads") },
      { key: "team", done: members.length > 1, label: t("company.check.team") },
      { key: "comms", done: announcements.length > 0, label: t("company.check.communication") },
    ];
  }, [company, departments, members, announcements, t]);

  const completion = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);
  const showSetup = !company.configured;

  function setTab(next: Tab) {
    const updated = new URLSearchParams(params);
    if (next === "overview") updated.delete("tab");
    else updated.set("tab", next);
    setParams(updated, { replace: true });
  }

  function openNewDepartment() {
    setEditingDept(null);
    setDeptOpen(true);
  }

  function openEditDepartment(dep: Department) {
    setEditingDept(dep);
    setDeptOpen(true);
  }

  async function deleteDepartment(dep: Department) {
    if (!ws) return;
    if (!window.confirm(t("dept.deleteConfirm", { name: dep.name }))) return;
    setError(null);
    setNotice(null);
    try {
      await api.delete(`/api/v1/workspaces/${ws.id}/departments/${dep.id}`);
      setNotice(t("dept.removed"));
      await load();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("dept.errorDelete"));
    }
  }

  if (!ws) return null;

  if (!isOrg) {
    return (
      <div className="space-y-6">
        <PageHeader kicker={t("company.kicker")} title={t("company.title")} subtitle={t("company.subtitle")} />
        <EmptyState title={t("company.setupNeeded")} description={t("company.setupNeededBody")} />
      </div>
    );
  }

  const recentAnnouncements = announcements.slice(0, 3);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={t("company.kicker")}
        title={company.legalName || ws.name}
        subtitle={t("company.subtitle")}
        actions={
          <>
            {canEditCompany && (
              <button type="button" onClick={() => setCompanyOpen(true)} className="btn-outline">
                <Pencil size={14} /> {t("company.edit")}
              </button>
            )}
            {showSetup && canConfigureCompany && (
              <Link to="/app/company/setup" className="btn-primary">
                <Settings2 size={15} /> {company.configured ? t("company.continueSetup") : t("company.startSetup")}
              </Link>
            )}
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/85">{error}</div>
      )}
      {notice && (
        <div className="rounded-xl border border-mint-400/20 bg-mint-500/[0.07] px-4 py-3 text-[12.5px] text-mint-200/90">{notice}</div>
      )}

      {showSetup && canConfigureCompany && (
        <Card className="overflow-hidden border-brand-400/20 bg-gradient-to-r from-brand-500/[0.12] to-transparent p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-white">
                <Settings2 size={16} className="text-brand-300" /> {t("setup.bannerTitle")}
              </div>
              <p className="mt-1 text-[12.5px] text-white/45">{t("setup.bannerBody")}</p>
              <div className="mt-3 flex items-center gap-3">
                <Progress value={completion} className="h-1.5 max-w-xs" />
                <span className="text-[11px] font-medium text-brand-200">{t("company.completion", { n: completion })}</span>
              </div>
            </div>
            <Link to="/app/company/setup" className="btn-primary shrink-0">
              {t("setup.resume")} <ArrowRight size={14} />
            </Link>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.06] pb-2">
        {(
          [
            { value: "overview" as Tab, label: t("company.tab.overview"), icon: Building2 },
            { value: "departments" as Tab, label: t("company.tab.departments"), icon: Layers },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setTab(item.value)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[12.5px] font-medium transition",
                active ? "bg-white/[0.07] text-white" : "text-white/45 hover:bg-white/[0.04] hover:text-white/80",
              )}
            >
              <Icon size={14} /> {item.label}
              {item.value === "departments" && (
                <span className="rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[10px] text-white/55">{departments.length}</span>
              )}
            </button>
          );
        })}
      </div>

      {tab === "overview" ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <div className="space-y-4 xl:col-span-8">
            <Card className="overflow-hidden">
              <div className="relative border-b border-white/[0.06] p-5">
                <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-brand-500/15 blur-3xl" />
                <div className="relative flex flex-wrap items-start gap-4">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-xl font-bold text-white shadow-[0_18px_36px_-18px_rgba(47,107,255,0.9)]">
                    {(company.legalName || ws.name).slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[19px] font-semibold text-white">{company.legalName || ws.name}</h2>
                      <Badge tone={company.configured ? "green" : "amber"} dot>
                        {company.configured ? t("company.profile") : t("company.setupNeeded")}
                      </Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-white/40">
                      {company.sector && <span>{company.sector}</span>}
                      {company.sector && company.size && <span className="text-white/15">·</span>}
                      {company.size && <span>{company.size} {t("team.people")}</span>}
                      {company.city && <span className="text-white/15">·</span>}
                      {company.city && <span>{company.city}{company.country ? `, ${company.country}` : ""}</span>}
                    </div>
                    <p className="mt-3 max-w-2xl text-[12.5px] leading-relaxed text-white/50">
                      {company.description || t("company.noDescription")}
                    </p>
                  </div>
                </div>

                <div className="relative mt-5 grid gap-2 sm:grid-cols-2">
                  {[
                    { icon: Globe, label: t("company.field.website"), value: company.website, href: company.website, external: true },
                    { icon: Phone, label: t("company.field.phone"), value: company.phone, href: company.phone ? `tel:${company.phone}` : "" },
                    { icon: Mail, label: t("company.field.taxId"), value: company.taxId },
                    { icon: MapPin, label: t("company.field.address"), value: [company.address, company.city, company.country].filter(Boolean).join(", ") },
                  ].map(({ icon: Icon, label, value, href, external }) => (
                    <div key={label} className="flex items-start gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5">
                      <Icon size={14} className="mt-0.5 shrink-0 text-brand-300/80" />
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wide text-white/30">{label}</div>
                        {value ? (
                          href ? (
                            <a
                              href={href}
                              target={external ? "_blank" : undefined}
                              rel={external ? "noreferrer" : undefined}
                              className="inline-flex items-center gap-1 truncate text-[12px] font-medium text-white/75 hover:text-brand-200"
                            >
                              {value} {external && <ExternalLink size={10} />}
                            </a>
                          ) : (
                            <div className="truncate text-[12px] font-medium text-white/75">{value}</div>
                          )
                        ) : (
                          <div className="text-[12px] text-white/25">{t("company.notSet")}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5">
                <SectionHeading
                  title={t("company.departmentsTitle")}
                  hint={t("company.departmentsHint")}
                  action={
                    <button type="button" onClick={() => setTab("departments")} className="text-[11px] font-medium text-brand-300 hover:text-brand-200">
                      {t("company.manageDepartments")}
                    </button>
                  }
                />
                {departments.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-[12px] text-white/35">
                    {t("company.noDepartments")}
                  </div>
                ) : (
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {departments.slice(0, 6).map((dep) => (
                      <div key={dep.id} className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5">
                        <span className="h-8 w-1 rounded-full" style={{ backgroundColor: dep.color }} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-medium text-white/80">{dep.name}</div>
                          <div className="truncate text-[10.5px] text-white/35">
                            {dep.headName || t("company.noHead")} · {(dep.memberCount ?? 0) === 1 ? t("dept.memberCountOne") : t("dept.memberCount", { n: dep.memberCount ?? 0 })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-5 border-t border-white/[0.06] pt-4">
                  <SectionHeading
                    title={t("company.communicationTitle")}
                    hint={t("company.communicationHint")}
                    action={
                      <Link to="/app/communication" className="text-[11px] font-medium text-brand-300 hover:text-brand-200">
                        {t("company.openCommunication")}
                      </Link>
                    }
                  />
                  {recentAnnouncements.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-6 text-center text-[12px] text-white/35">
                      {t("comms.emptyDesc")}
                    </div>
                  ) : (
                    <div className="mt-4 space-y-2">
                      {recentAnnouncements.map((item) => (
                        <Link
                          key={item.id}
                          to="/app/communication"
                          className="flex items-start gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2.5 transition hover:border-brand-400/25 hover:bg-white/[0.04]"
                        >
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-500/12 text-brand-300">
                            <Megaphone size={13} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[12.5px] font-medium text-white/80">{item.title}</div>
                            <div className="mt-0.5 truncate text-[10.5px] text-white/35">
                              {t("comms.by", { name: item.authorName ?? "WORK+" })} ·{" "}
                              {new Date(item.createdAt).toLocaleDateString(locale, { day: "2-digit", month: "short" })}
                            </div>
                          </div>
                          {item.pinned && <Badge tone="amber">{t("comms.pinned")}</Badge>}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-4 xl:col-span-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: t("company.stats.members"), value: members.length, icon: Users, tone: "text-brand-300" },
                { label: t("company.stats.departments"), value: departments.length, icon: Layers, tone: "text-cyan-300" },
                { label: t("company.stats.heads"), value: departments.filter((d) => d.headUserId).length, icon: Building2, tone: "text-violet-300" },
                { label: t("company.stats.announcements"), value: announcements.length, icon: Megaphone, tone: "text-amber-300" },
              ].map(({ label, value, icon: Icon, tone }) => (
                <Card key={label} className="p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] text-white/35">{label}</span>
                    <Icon size={14} className={tone} />
                  </div>
                  <div className="mt-2 text-[24px] font-semibold leading-none text-white">{value}</div>
                </Card>
              ))}
            </div>

            <Card className="p-5">
              <SectionHeading title={t("company.checklist")} hint={t("company.completion", { n: completion })} />
              <Progress value={completion} className="mt-4 h-1.5" />
              <ul className="mt-4 space-y-2.5">
                {checklist.map((item) => (
                  <li key={item.key} className="flex items-center gap-2.5">
                    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", item.done ? "border-mint-400/30 bg-mint-500/15 text-mint-300" : "border-white/12 bg-white/[0.03] text-white/25")}>
                      {item.done ? <CheckCircle2 size={11} /> : <Circle size={10} />}
                    </span>
                    <span className={cn("text-[12px]", item.done ? "text-white/40 line-through" : "text-white/65")}>{item.label}</span>
                  </li>
                ))}
              </ul>
              <Link to="/app/company/setup" className="btn-soft mt-4 w-full">
                <Settings2 size={14} /> {completion >= 100 ? t("company.reviewSetup") : t("company.continueSetup")}
              </Link>
            </Card>

            <Card className="p-5">
              <SectionHeading
                title={t("company.teamTitle")}
                hint={t("company.teamHint")}
                action={
                  <Link to="/app/members" className="text-[11px] font-medium text-brand-300 hover:text-brand-200">
                    {t("company.manageTeam")}
                  </Link>
                }
              />
              <div className="mt-4 space-y-2">
                {members.slice(0, 5).map((member) => (
                  <div key={member.id} className="flex items-center gap-2.5 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3 py-2">
                    <Avatar name={member.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-medium text-white/80">{member.name}</div>
                      <div className="truncate text-[10px] text-white/35">{member.jobTitle || member.role}</div>
                    </div>
                    {member.departmentColor ? (
                      <span className="rounded-full px-2 py-0.5 text-[9.5px] font-medium" style={{ backgroundColor: `${member.departmentColor}22`, color: member.departmentColor }}>
                        {member.departmentName}
                      </span>
                    ) : (
                      <span className="text-[9.5px] text-white/25">{t("team.noDepartment")}</span>
                    )}
                  </div>
                ))}
                {members.length === 0 && <div className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-[11.5px] text-white/30">{t("company.noMembers")}</div>}
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionHeading title={t("dept.title")} hint={t("dept.hint")} />
            {canManageDepartments && (
              <button type="button" onClick={openNewDepartment} className="btn-primary">
                <Plus size={15} /> {t("dept.add")}
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => <div key={i} className="h-44 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />)}
            </div>
          ) : departments.length === 0 ? (
            <EmptyState title={t("dept.empty")} description={t("dept.emptyDesc")} action={canManageDepartments ? (
              <button type="button" onClick={openNewDepartment} className="btn-primary"><Plus size={14} /> {t("dept.add")}</button>
            ) : undefined} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {departments.map((dep) => (
                <Card key={dep.id} className="group relative overflow-hidden p-5">
                  <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: dep.color }} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-[14.5px] font-semibold text-white">{dep.name}</div>
                      <div className="mt-0.5 text-[11px] text-white/35">{(dep.memberCount ?? 0) === 1 ? t("dept.memberCountOne") : t("dept.memberCount", { n: dep.memberCount ?? 0 })}</div>
                    </div>
                    {canManageDepartments && (
                      <div className="flex items-center gap-1 opacity-70 transition group-hover:opacity-100">
                        <button type="button" onClick={() => openEditDepartment(dep)} className="flex h-7 w-7 items-center justify-center rounded-lg text-white/40 hover:bg-white/[0.06] hover:text-white" aria-label={t("dept.edit")}>
                          <Pencil size={13} />
                        </button>
                        <button type="button" onClick={() => void deleteDepartment(dep)} className="flex h-7 w-7 items-center justify-center rounded-lg text-white/40 hover:bg-rose-500/10 hover:text-rose-300" aria-label={t("common.delete")}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="mt-3 line-clamp-2 min-h-[32px] text-[11.5px] leading-relaxed text-white/40">{dep.description || "—"}</p>
                  <div className="mt-4 flex items-center gap-2.5 border-t border-white/[0.06] pt-3">
                    {dep.headName ? (
                      <>
                        <Avatar name={dep.headName} size="xs" />
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-medium text-white/75">{dep.headName}</div>
                          <div className="truncate text-[9.5px] text-white/30">{t("company.head")}</div>
                        </div>
                      </>
                    ) : (
                      <span className="text-[10.5px] text-white/25">{t("company.noHead")}</span>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <CompanyModal
        open={companyOpen}
        onClose={() => setCompanyOpen(false)}
        initial={company}
        workspaceId={ws.id}
        onSaved={async () => {
          setCompanyOpen(false);
          setNotice(t("company.saved"));
          await load();
          void useAuthStore.getState().fetchMe();
        }}
      />

      <DepartmentModal
        open={deptOpen}
        onClose={() => setDeptOpen(false)}
        workspaceId={ws.id}
        initial={editingDept}
        members={members}
        onSaved={async (created) => {
          setDeptOpen(false);
          setNotice(created ? t("dept.created") : t("dept.updated"));
          await load();
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Company profile modal                                               */
/* ------------------------------------------------------------------ */

function CompanyModal({
  open,
  onClose,
  initial,
  workspaceId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initial: CompanyProfile;
  workspaceId: string;
  onSaved: () => Promise<void>;
}) {
  const { t } = useT();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(initial);
      setError(null);
    }
  }, [open, initial]);

  function set(key: keyof CompanyProfile, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/api/v1/workspaces/${workspaceId}/company`, { ...form, configured: true });
      await onSaved();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("company.errorSave"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("company.editTitle")}
      description={t("company.editDescription")}
      wide
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost">{t("common.cancel")}</button>
          <button type="submit" form="company-form" disabled={saving} className="btn-primary">
            {saving ? t("company.saving") : t("company.save")}
          </button>
        </>
      }
    >
      <form id="company-form" onSubmit={save} className="space-y-4">
        {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12px] text-rose-200/90">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="label">{t("company.field.legalName")} *</span>
            <input className="input" value={form.legalName} onChange={(e) => set("legalName", e.target.value)} required />
          </label>
          <label className="block">
            <span className="label">{t("company.field.taxId")}</span>
            <input className="input" value={form.taxId} onChange={(e) => set("taxId", e.target.value)} placeholder={t("company.field.taxIdPh")} />
          </label>
          <label className="block">
            <span className="label">{t("company.field.sector")}</span>
            <input className="input" value={form.sector} onChange={(e) => set("sector", e.target.value)} placeholder={t("company.field.sectorPh")} />
          </label>
          <label className="block">
            <span className="label">{t("company.field.size")}</span>
            <select className="select" value={form.size} onChange={(e) => set("size", e.target.value)}>
              <option value="">{t("company.notSet")}</option>
              {COMPANY_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">{t("company.field.website")}</span>
            <input className="input" value={form.website} onChange={(e) => set("website", e.target.value)} placeholder={t("company.field.websitePh")} />
          </label>
          <label className="block">
            <span className="label">{t("company.field.phone")}</span>
            <input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder={(getCountryByCode((form as any).countryCode)?.dial ?? "+351") + " 210 000 000"} />
          </label>
          <label className="block">
            <span className="label">{t("company.field.address")}</span>
            <input className="input" value={form.address} onChange={(e) => set("address", e.target.value)} placeholder={t("company.field.addressPh")} />
          </label>
          <label className="block">
            <span className="label">{t("company.field.city")}</span>
            <input className="input" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder={t("company.field.cityPh")} />
          </label>
          <label className="block">
            <span className="label">{t("company.field.country")}</span>
            <input className="input" value={form.country} onChange={(e) => set("country", e.target.value)} placeholder={t("company.field.countryPh")} />
          </label>
          <label className="block sm:col-span-2">
            <span className="label">{t("company.field.description")}</span>
            <textarea className="input min-h-[90px] resize-none" value={form.description} onChange={(e) => set("description", e.target.value)} placeholder={t("company.field.descriptionPh")} />
          </label>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Department modal                                                    */
/* ------------------------------------------------------------------ */

function DepartmentModal({
  open,
  onClose,
  workspaceId,
  initial,
  members,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  initial: Department | null;
  members: Member[];
  onSaved: (created: boolean) => Promise<void>;
}) {
  const { t } = useT();
  const [form, setForm] = useState({ name: "", description: "", headUserId: "", color: DEPT_COLORS[0] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initial) {
      setForm({ name: initial.name, description: initial.description ?? "", headUserId: initial.headUserId ?? "", color: initial.color || DEPT_COLORS[0] });
    } else {
      setForm({ name: "", description: "", headUserId: "", color: DEPT_COLORS[0] });
    }
  }, [open, initial]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (initial) {
        await api.patch(`/api/v1/workspaces/${workspaceId}/departments/${initial.id}`, form);
      } else {
        await api.post(`/api/v1/workspaces/${workspaceId}/departments`, form);
      }
      await onSaved(!initial);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("dept.errorSave"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? t("dept.edit") : t("dept.add")}
      description={t("dept.hint")}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost">{t("common.cancel")}</button>
          <button type="submit" form="dept-form" disabled={saving} className="btn-primary">
            {saving ? t("dept.saving") : t("dept.save")}
          </button>
        </>
      }
    >
      <form id="dept-form" onSubmit={save} className="space-y-4">
        {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12px] text-rose-200/90">{error}</div>}
        <label className="block">
          <span className="label">{t("dept.name")} *</span>
          <input className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder={t("dept.namePh")} required autoFocus />
        </label>
        <label className="block">
          <span className="label">{t("dept.description")}</span>
          <textarea className="input min-h-[76px] resize-none" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder={t("dept.descriptionPh")} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("dept.head")}</span>
            <select className="select" value={form.headUserId} onChange={(e) => setForm((f) => ({ ...f, headUserId: e.target.value }))}>
              <option value="">{t("dept.headNone")}</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}{m.jobTitle ? ` · ${m.jobTitle}` : ""}</option>)}
            </select>
          </label>
          <div>
            <span className="label">{t("dept.color")}</span>
            <div className="flex flex-wrap gap-2 pt-1.5">
              {DEPT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, color }))}
                  className={cn("h-8 w-8 rounded-lg border-2 transition", form.color === color ? "border-white scale-105" : "border-transparent hover:scale-105")}
                  style={{ backgroundColor: color }}
                  aria-label={color}
                />
              ))}
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}

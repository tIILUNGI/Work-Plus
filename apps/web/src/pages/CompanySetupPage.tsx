import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Megaphone,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { useAuthStore } from "../stores/auth";
import { useT } from "../i18n";
import { usePrefs } from "../stores/prefs";
import { api, ApiRequestError } from "../services/api";
import { Badge, Card, Progress, cn } from "../components/ui";
import {
  DEPT_COLORS,
  EMPLOYMENT_OPTIONS,
  ROLE_OPTIONS,
  type CompanyProfile,
  type Department,
  type Member,
} from "../types/company";
import { COUNTRIES, getCountryByCode, getCountryByName } from "../lib/countries";

type Step = 0 | 1 | 2 | 3;

type DraftDepartment = {
  key: string;
  id: string | null;
  name: string;
  description: string;
  headUserId: string;
  color: string;
};

type DraftEmployee = {
  key: string;
  name: string;
  email: string;
  jobTitle: string;
  departmentKey: string;
  role: string;
  phone: string;
  employmentType: string;
};

const COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"];

const EMPTY_PROFILE = {
  legalName: "",
  taxId: "",
  sector: "",
  size: "",
  website: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "",
  countryCode: "",
  language: "pt",
  description: "",
};

let draftSeq = 0;
const nextKey = () => `draft-${++draftSeq}`;

export function CompanySetupPage() {
  const { t } = useT();
  const navigate = useNavigate();
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const [step, setStep] = useState<Step>(0);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [departments, setDepartments] = useState<DraftDepartment[]>([]);
  const [employees, setEmployees] = useState<DraftEmployee[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [announcement, setAnnouncement] = useState({ title: "", body: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const steps = [
    { label: t("setup.step.company") },
    { label: t("setup.step.departments") },
    { label: t("setup.step.team") },
    { label: t("setup.step.communication") },
  ];

  useEffect(() => {
    if (!ws) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [company, deps, team] = await Promise.all([
          api.get<CompanyProfile>(`/api/v1/workspaces/${ws.id}/company`),
          api.get<Department[]>(`/api/v1/workspaces/${ws.id}/departments`),
          api.get<Member[]>(`/api/v1/workspaces/${ws.id}/members`),
        ]);
        if (!active) return;
        setProfile({
          legalName: company.legalName ?? "",
          taxId: company.taxId ?? "",
          sector: company.sector ?? "",
          size: company.size ?? "",
          website: company.website ?? "",
          phone: company.phone ?? "",
          address: company.address ?? "",
          city: company.city ?? "",
          country: company.country ?? "",
          countryCode: (company as any).countryCode ?? getCountryByName(company.country)?.code ?? "",
          state: (company as any).state ?? "",
          language: (company as any).language ?? getCountryByName(company.country)?.language ?? "pt",
          description: company.description ?? "",
        });
        setDepartments(
          deps.map((dep) => ({
            key: nextKey(),
            id: dep.id,
            name: dep.name,
            description: dep.description ?? "",
            headUserId: dep.headUserId ?? "",
            color: dep.color || DEPT_COLORS[0] || "#2f6bff",
          })),
        );
        setMembers(team);
      } catch (e) {
        if (active) setError(e instanceof ApiRequestError ? e.message : t("setup.error"));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [ws?.id]);

  const canAddEmployees = departments.length > 0;

  function addDepartment() {
    setDepartments((prev) => [
      ...prev,
      { key: nextKey(), id: null, name: "", description: "", headUserId: "", color: DEPT_COLORS[prev.length % DEPT_COLORS.length] ?? "#2f6bff" },
    ]);
  }

  function updateDepartment(key: string, patch: Partial<DraftDepartment>) {
    setDepartments((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  }

  function removeDepartment(key: string) {
    setDepartments((prev) => prev.filter((d) => d.key !== key));
    setEmployees((prev) => prev.map((e) => (e.departmentKey === key ? { ...e, departmentKey: "" } : e)));
  }

  function addEmployee() {
    setEmployees((prev) => [
      ...prev,
      {
        key: nextKey(),
        name: "",
        email: "",
        jobTitle: "",
        departmentKey: departments[0]?.key ?? "",
        role: "MEMBER",
        phone: "",
        employmentType: "FULL_TIME",
      },
    ]);
  }

  function updateEmployee(key: string, patch: Partial<DraftEmployee>) {
    setEmployees((prev) => prev.map((e) => (e.key === key ? { ...e, ...patch } : e)));
  }

  function removeEmployee(key: string) {
    setEmployees((prev) => prev.filter((e) => e.key !== key));
  }

  function validate(current: Step): string | null {
    if (current === 0 && !profile.legalName.trim()) return t("setup.validation.company");
    if (current === 1 && departments.some((d) => !d.name.trim())) return t("setup.validation.department");
    if (current === 2 && employees.some((e) => !e.name.trim() || !e.email.trim())) return t("setup.validation.employee");
    return null;
  }

  function goNext() {
    const problem = validate(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep((prev) => Math.min(3, prev + 1) as Step);
  }

  function goBack() {
    setError(null);
    setStep((prev) => Math.max(0, prev - 1) as Step);
  }

  async function finish() {
    if (!ws) return;
    const problem = validate(step);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.patch(`/api/v1/workspaces/${ws.id}/company`, { ...profile, configured: true });

      const keyToId: Record<string, string> = {};
      for (const dep of departments) {
        if (dep.id) {
          keyToId[dep.key] = dep.id;
          await api.patch(`/api/v1/workspaces/${ws.id}/departments/${dep.id}`, {
            name: dep.name.trim(),
            description: dep.description,
            headUserId: dep.headUserId || "",
            color: dep.color,
          });
        } else {
          const created = await api.post<Department>(`/api/v1/workspaces/${ws.id}/departments`, {
            name: dep.name.trim(),
            description: dep.description,
            headUserId: dep.headUserId || "",
            color: dep.color,
          });
          keyToId[dep.key] = created.id;
        }
      }

      for (const employee of employees) {
        await api.post(`/api/v1/workspaces/${ws.id}/members`, {
          name: employee.name.trim(),
          email: employee.email.trim(),
          jobTitle: employee.jobTitle.trim(),
          departmentId: employee.departmentKey ? keyToId[employee.departmentKey] ?? null : null,
          role: employee.role,
          phone: employee.phone.trim(),
          employmentType: employee.employmentType,
          invite: true,
        });
      }

      if (announcement.title.trim() && announcement.body.trim()) {
        await api.post(`/api/v1/workspaces/${ws.id}/announcements`, {
          title: announcement.title.trim(),
          body: announcement.body.trim(),
          audience: "ALL",
          pinned: true,
        });
      }

      navigate("/app/company", { replace: true });
      void useAuthStore.getState().fetchMe();
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : t("setup.error"));
      setSaving(false);
    }
  }

  const completion = Math.round(((step + (step === 3 ? 0 : 0)) / 4) * 100);
  const departmentOptions = useMemo(() => departments.filter((d) => d.name.trim()), [departments]);

  if (!ws) return null;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-xl bg-white/[0.04]" />
        <div className="h-72 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.02]" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="kicker">{t("setup.kicker")}</div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{t("setup.title")}</h1>
          <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-white/50">{t("setup.subtitle")}</p>
        </div>
        <Link to="/app/company" className="btn-ghost shrink-0">
          <ArrowLeft size={15} /> {t("setup.skip")}
        </Link>
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between text-[11px] text-white/40">
          <span>{t("setup.stepOf", { n: step + 1, total: 4 })}</span>
          <span>{t("company.completion", { n: Math.round(((step + 1) / 4) * 100) })}</span>
        </div>
        <Progress value={((step + 1) / 4) * 100} className="mt-2 h-1.5" />
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {steps.map((item, index) => {
            const done = index < step;
            const active = index === step;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (index <= step) setStep(index as Step);
                }}
                disabled={index > step}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition",
                  active
                    ? "border-brand-400/30 bg-brand-500/[0.10] text-white"
                    : done
                      ? "border-mint-400/20 bg-mint-500/[0.07] text-white/70"
                      : "border-white/[0.06] bg-white/[0.02] text-white/35",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                    done ? "bg-mint-500/20 text-mint-300" : active ? "bg-brand-500 text-white" : "bg-white/[0.05] text-white/35",
                  )}
                >
                  {done ? <Check size={12} /> : index + 1}
                </span>
                <span className="truncate text-[11.5px] font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {error && (
        <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.07] px-4 py-3 text-[12.5px] text-rose-200/85">{error}</div>
      )}

      <Card className="p-5 sm:p-6">
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[16px] font-semibold text-white">{t("setup.companyTitle")}</h2>
              <p className="mt-1 text-[12.5px] text-white/45">{t("setup.companyBody")}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="label">{t("company.field.legalName")} *</span>
                <input
                  className="input"
                  value={profile.legalName}
                  onChange={(e) => setProfile((p) => ({ ...p, legalName: e.target.value }))}
                  placeholder="WORK+ Studio, Lda."
                  required
                />
              </label>
              <label className="block">
                <span className="label">{t("company.field.taxId")}</span>
                <input className="input" value={profile.taxId} onChange={(e) => setProfile((p) => ({ ...p, taxId: e.target.value }))} placeholder={t("company.field.taxIdPh")} />
              </label>
              <label className="block">
                <span className="label">{t("company.field.sector")}</span>
                <input className="input" value={profile.sector} onChange={(e) => setProfile((p) => ({ ...p, sector: e.target.value }))} placeholder={t("company.field.sectorPh")} />
              </label>
              <label className="block">
                <span className="label">{t("company.field.size")}</span>
                <select className="select" value={profile.size} onChange={(e) => setProfile((p) => ({ ...p, size: e.target.value }))}>
                  <option value="">{t("company.notSet")}</option>
                  {COMPANY_SIZES.map((size) => (
                    <option key={size} value={size}>{size} {t("team.people")}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label">{t("company.field.website")}</span>
                <input className="input" value={profile.website} onChange={(e) => setProfile((p) => ({ ...p, website: e.target.value }))} placeholder={t("company.field.websitePh")} />
              </label>
              <label className="block">
                <span className="label">{t("company.field.phone")}</span>
                <input className="input" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} placeholder={(getCountryByCode((profile as any).countryCode)?.dial ?? "+351") + " 210 000 000"} />
              </label>
              <label className="block">
                <span className="label">{t("company.field.city")}</span>
                <input className="input" value={profile.city} onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))} placeholder={t("company.field.cityPh")} />
              </label>
              <label className="block sm:col-span-2">
                <span className="label">{t("company.field.address")}</span>
                <input className="input" value={profile.address} onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))} placeholder={t("company.field.addressPh")} />
              </label>
              <label className="block">
                <span className="label">{t("company.field.country")}</span>
                <select
                  className="select"
                  value={(profile as any).countryCode ?? ""}
                  onChange={(e) => {
                    const c = getCountryByCode(e.target.value);
                    setProfile((p: any) => {
                      const prevDial = getCountryByCode(p.countryCode)?.dial ?? "";
                      const nextDial = c?.dial ?? "";
                      const curPhone = String(p.phone || "").trim();
                      const shouldReplace = !curPhone || curPhone === prevDial || curPhone === prevDial + " ";
                      const lang = (c?.language === "pt" ? "pt" : "en") as "pt" | "en";
                      usePrefs.getState().setLang(lang);
                      return { ...p, countryCode: c?.code ?? "", country: c?.name ?? "", phone: shouldReplace ? (nextDial ? nextDial + " " : "") : p.phone, language: c?.language ?? p.language ?? "pt", state: "" };
                    });
                  }}
                >
                  <option value="">{t("company.field.countryPh")}</option>
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.name} ({c.dial})</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label">{t("company.field.state")}</span>
                {((getCountryByCode((profile as any).countryCode)?.states?.length ?? 0) > 0) ? (
                  <select className="select" value={(profile as any).state ?? ""} onChange={(e) => setProfile((p: any) => ({ ...p, state: e.target.value }))}>
                    <option value="">{t("company.field.statePh")}</option>
                    {(getCountryByCode((profile as any).countryCode)?.states ?? []).map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                ) : (
                  <input className="input" value={(profile as any).state ?? ""} onChange={(e) => setProfile((p: any) => ({ ...p, state: e.target.value }))} placeholder={t("company.field.statePh")} />
                )}
              </label>
              <label className="block">
                <span className="label">{t("company.field.language")}</span>
                <select className="select" value={(profile as any).language ?? "pt"} onChange={(e) => setProfile((p: any) => ({ ...p, language: e.target.value }))}>
                  <option value="pt">Português</option>
                  <option value="en">English</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="label">{t("company.field.description")}</span>
                <textarea
                  className="input min-h-[90px] resize-none"
                  value={profile.description}
                  onChange={(e) => setProfile((p) => ({ ...p, description: e.target.value }))}
                  placeholder={t("company.field.descriptionPh")}
                />
              </label>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-white">{t("setup.departmentsTitle")}</h2>
                <p className="mt-1 text-[12.5px] text-white/45">{t("setup.departmentsBody")}</p>
              </div>
              <button type="button" onClick={addDepartment} className="btn-primary btn-sm shrink-0">
                <Plus size={14} /> {t("setup.addDepartment")}
              </button>
            </div>

            {departments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 px-4 py-10 text-center text-[12px] text-white/35">
                {t("setup.emptyDepartments")}
              </div>
            ) : (
              <div className="space-y-3">
                {departments.map((dep) => (
                  <div key={dep.key} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block sm:col-span-2">
                        <span className="label">{t("setup.departmentName")} *</span>
                        <div className="flex items-center gap-2">
                          <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: dep.color }} />
                          <input
                            className="input"
                            value={dep.name}
                            onChange={(e) => updateDepartment(dep.key, { name: e.target.value })}
                            placeholder={t("dept.namePh")}
                          />
                        </div>
                      </label>
                      <label className="block">
                        <span className="label">{t("setup.departmentHead")}</span>
                        <select
                          className="select"
                          value={dep.headUserId}
                          onChange={(e) => updateDepartment(dep.key, { headUserId: e.target.value })}
                        >
                          <option value="">{t("dept.headNone")}</option>
                          {members.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}{m.jobTitle ? ` · ${m.jobTitle}` : ""}</option>
                          ))}
                        </select>
                      </label>
                      <div>
                        <span className="label">{t("dept.color")}</span>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {DEPT_COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => updateDepartment(dep.key, { color })}
                              className={cn("h-7 w-7 rounded-lg border-2 transition", dep.color === color ? "scale-105 border-white" : "border-transparent hover:scale-105")}
                              style={{ backgroundColor: color }}
                              aria-label={color}
                            />
                          ))}
                        </div>
                      </div>
                      <label className="block sm:col-span-2">
                        <span className="label">{t("dept.description")}</span>
                        <input
                          className="input"
                          value={dep.description}
                          onChange={(e) => updateDepartment(dep.key, { description: e.target.value })}
                          placeholder={t("dept.descriptionPh")}
                        />
                      </label>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <button type="button" onClick={() => removeDepartment(dep.key)} className="btn-ghost btn-sm text-rose-200/80 hover:text-rose-200">
                        <Trash2 size={12} /> {t("setup.remove")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-semibold text-white">{t("setup.teamTitle")}</h2>
                <p className="mt-1 text-[12.5px] text-white/45">{t("setup.teamBody")}</p>
              </div>
              <button type="button" onClick={addEmployee} disabled={!canAddEmployees} className="btn-primary btn-sm shrink-0">
                <Plus size={14} /> {t("setup.addEmployee")}
              </button>
            </div>

            {!canAddEmployees && (
              <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.06] px-4 py-3 text-[12px] text-amber-200/80">
                {t("comms.noDepartments")}
              </div>
            )}

            {employees.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 px-4 py-10 text-center text-[12px] text-white/35">
                {t("setup.emptyTeam")}
              </div>
            ) : (
              <div className="space-y-3">
                {employees.map((employee) => (
                  <div key={employee.key} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="label">{t("setup.employeeName")} *</span>
                        <input className="input" value={employee.name} onChange={(e) => updateEmployee(employee.key, { name: e.target.value })} placeholder={t("team.form.namePh")} />
                      </label>
                      <label className="block">
                        <span className="label">{t("setup.employeeEmail")} *</span>
                        <input className="input" type="email" value={employee.email} onChange={(e) => updateEmployee(employee.key, { email: e.target.value })} placeholder={t("team.form.emailPh")} />
                      </label>
                      <label className="block">
                        <span className="label">{t("setup.employeeJob")}</span>
                        <input className="input" value={employee.jobTitle} onChange={(e) => updateEmployee(employee.key, { jobTitle: e.target.value })} placeholder={t("team.form.jobTitlePh")} />
                      </label>
                      <label className="block">
                        <span className="label">{t("setup.employeeDepartment")}</span>
                        <select className="select" value={employee.departmentKey} onChange={(e) => updateEmployee(employee.key, { departmentKey: e.target.value })}>
                          <option value="">{t("team.noDepartment")}</option>
                          {departmentOptions.map((dep) => (
                            <option key={dep.key} value={dep.key}>{dep.name}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="label">{t("setup.employeeRole")}</span>
                        <select className="select" value={employee.role} onChange={(e) => updateEmployee(employee.key, { role: e.target.value })}>
                          {ROLE_OPTIONS.map((role) => (
                            <option key={role.value} value={role.value}>{t(`team.role.${role.value.toLowerCase()}`)}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className="label">{t("setup.employeePhone")}</span>
                        <input className="input" value={employee.phone} onChange={(e) => updateEmployee(employee.key, { phone: e.target.value })} placeholder={t("team.form.phonePh")} />
                      </label>
                      <label className="block">
                        <span className="label">{t("team.form.contract")}</span>
                        <select className="select" value={employee.employmentType} onChange={(e) => updateEmployee(employee.key, { employmentType: e.target.value })}>
                          {EMPLOYMENT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {t(`team.employment.${option.value === "FULL_TIME" ? "fullTime" : option.value === "PART_TIME" ? "partTime" : option.value.toLowerCase()}`)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] text-white/30">
                        <Users size={11} /> {t("team.invitePending")}
                      </span>
                      <button type="button" onClick={() => removeEmployee(employee.key)} className="btn-ghost btn-sm text-rose-200/80 hover:text-rose-200">
                        <Trash2 size={12} /> {t("setup.remove")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-[16px] font-semibold text-white">{t("setup.commTitle")}</h2>
              <p className="mt-1 text-[12.5px] text-white/45">{t("setup.commBody")}</p>
            </div>
            <label className="block">
              <span className="label">{t("comms.form.title")}</span>
              <input
                className="input"
                value={announcement.title}
                onChange={(e) => setAnnouncement((a) => ({ ...a, title: e.target.value }))}
                placeholder={t("setup.commPlaceholderTitle")}
              />
            </label>
            <label className="block">
              <span className="label">{t("comms.form.body")}</span>
              <textarea
                className="input min-h-[120px] resize-none"
                value={announcement.body}
                onChange={(e) => setAnnouncement((a) => ({ ...a, body: e.target.value }))}
                placeholder={t("setup.commPlaceholderBody")}
              />
            </label>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-white/80">
                <CheckCircle2 size={15} className="text-mint-300" /> {t("setup.summaryTitle")}
              </div>
              <p className="mt-1 text-[11.5px] text-white/40">{t("setup.summaryBody")}</p>
              <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                {[
                  { label: t("setup.summaryCompany"), value: profile.legalName || "—" },
                  { label: t("setup.summaryDepartments"), value: String(departments.length) },
                  { label: t("setup.summaryTeam"), value: String(employees.length) },
                  { label: t("setup.summaryCommunication"), value: announcement.title || "—" },
                ].map((row) => (
                  <div key={row.label} className="rounded-lg border border-white/[0.05] bg-white/[0.02] px-3 py-2">
                    <dt className="text-[9.5px] uppercase tracking-wide text-white/30">{row.label}</dt>
                    <dd className="mt-0.5 truncate text-[12px] font-medium text-white/75">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
          {step === 0 ? (
            <Link to="/app/company" className="btn-ghost">{t("common.cancel")}</Link>
          ) : (
            <button type="button" onClick={goBack} className="btn-outline">
              <ArrowLeft size={14} /> {t("setup.back")}
            </button>
          )}
          <div className="flex items-center gap-2">
            {step === 3 ? (
              <button type="button" onClick={() => void finish()} disabled={saving} className="btn-primary">
                <Check size={15} /> {saving ? t("setup.finishing") : t("setup.finish")}
              </button>
            ) : (
              <button type="button" onClick={goNext} className="btn-primary">
                {t("setup.next")} <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-white/25">
        <Badge tone="neutral"><Megaphone size={10} /> {t("company.communicationTitle")}</Badge>
        <span>·</span>
        <span>{t("company.subtitle")}</span>
      </div>
    </div>
  );
}

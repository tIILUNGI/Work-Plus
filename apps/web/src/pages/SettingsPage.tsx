import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BadgeCheck,
  Building2,
  Globe,
  KeyRound,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
} from "lucide-react";
import { useAuthStore } from "../stores/auth";
import { usePrefs } from "../stores/prefs";
import { useT } from "../i18n";
import { Avatar, Badge, Card, PageHeader, SectionHeading, cn } from "../components/ui";

export function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const workspaces = useAuthStore((s) => s.workspaces);
  const logout = useAuthStore((s) => s.logout);
  const lang = usePrefs((s) => s.lang);
  const setLang = usePrefs((s) => s.setLang);
  const theme = usePrefs((s) => s.theme);
  const setTheme = usePrefs((s) => s.setTheme);
  const { t } = useT();
  const navigate = useNavigate();
  const [resetting, setResetting] = useState(false);

  function resetDemo() {
    if (!window.confirm(t("settings.resetConfirm"))) return;
    setResetting(true);
    localStorage.removeItem("workplus_demo_v1");
    window.location.reload();
  }

  const isPt = lang === "pt";

  return (
    <div className="space-y-6">
      <PageHeader
        kicker={isPt ? "Configuração" : "Configuration"}
        title={t("settings.title")}
        subtitle={t("settings.subtitle")}
        actions={
          <Link to="/forgot-password" className="btn-outline">
            <KeyRound size={15} /> {isPt ? "Alterar palavra-passe" : "Change password"}
          </Link>
        }
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="relative overflow-hidden p-6 xl:col-span-4">
          <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="relative flex flex-col items-center text-center">
            <Avatar name={user?.name ?? "WORK+"} size="xl" className="ring-4 ring-white/[0.04]" />
            <h2 className="mt-4 text-[17px] font-semibold text-white">{user?.name}</h2>
            <p className="mt-0.5 text-[12.5px] text-white/40">{user?.email}</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <Badge tone={user?.emailVerifiedAt ? "green" : "amber"} dot>
                {user?.emailVerifiedAt ? (isPt ? "Email verificado" : "Email verified") : (isPt ? "Verificação pendente" : "Verification pending")}
              </Badge>
              <Badge tone="neutral">
                <BadgeCheck size={10} /> {isPt ? "Conta WORK+" : "WORK+ account"}
              </Badge>
            </div>
            <div className="mt-5 flex w-full items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-left">
              <span className="inline-flex items-center gap-2 text-[11.5px] text-white/40">
                <ShieldCheck size={14} className="text-mint-400/80" /> {isPt ? "Sessão protegida" : "Protected session"}
              </span>
              <span className="text-[10px] text-white/30">Cookie HttpOnly</span>
            </div>
          </div>
        </Card>

        <div className="space-y-4 xl:col-span-8">
          <Card className="p-5">
            <SectionHeading title={t("settings.account")} hint={t("settings.accountHint")} icon={UserRound} />
            <div className="mt-4 divide-y divide-white/[0.05]">
              {[
                { label: isPt ? "Nome completo" : "Full name", value: user?.name ?? "—" },
                { label: "Email", value: user?.email ?? "—" },
                { label: isPt ? "Estado da conta" : "Account status", value: user?.emailVerifiedAt ? (isPt ? "Verificada" : "Verified") : (isPt ? "Pendente de verificação" : "Pending verification") },
                { label: isPt ? "ID da conta" : "Account ID", value: user?.id ?? "—", mono: true },
              ].map((row) => (
                <div key={row.label} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <span className="text-[12px] text-white/40">{row.label}</span>
                  <span className={cn("max-w-[60%] truncate text-[12.5px] font-medium text-white/80", row.mono && "font-mono text-[10.5px] text-white/40")}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeading title={t("settings.workspaces")} hint={t("settings.workspacesHint")} icon={Building2} />
            <div className="mt-4 space-y-2">
              {workspaces.map((w) => (
                <div
                  key={w.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/12 text-brand-300">
                    <Building2 size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[12.5px] font-semibold text-white/85">{w.name}</span>
                      {w.isDefault && <Badge tone="blue">{isPt ? "Padrão" : "Default"}</Badge>}
                    </div>
                    <div className="text-[10.5px] text-white/30">
                      {w.type === "ORGANIZATION" ? t("common.organization") : t("common.personal")} · {isPt ? "função" : "role"} {w.role}
                    </div>
                  </div>
                  <Badge tone="neutral">{w.role}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <SectionHeading title={t("settings.language")} hint={t("settings.languageHint")} icon={Globe} />
          <div className="mt-4 grid grid-cols-2 gap-2">
            {([
              { value: "pt" as const, label: t("settings.pt") },
              { value: "en" as const, label: t("settings.en") },
            ]).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLang(opt.value)}
                className={cn(
                  "rounded-xl border px-4 py-3 text-[13px] font-medium transition",
                  lang === opt.value
                    ? "border-brand-400/40 bg-brand-500/15 text-white"
                    : "border-white/[0.08] bg-white/[0.02] text-white/55 hover:bg-white/[0.05] hover:text-white",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeading title={t("settings.theme")} hint={t("settings.themeHint")} icon={theme === "dark" ? Moon : Sun} />
          <div className="mt-4 grid grid-cols-2 gap-2">
            {([
              { value: "dark" as const, label: t("settings.dark"), icon: Moon },
              { value: "light" as const, label: t("settings.light"), icon: Sun },
            ]).map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-[13px] font-medium transition",
                    theme === opt.value
                      ? "border-brand-400/40 bg-brand-500/15 text-white"
                      : "border-white/[0.08] bg-white/[0.02] text-white/55 hover:bg-white/[0.05] hover:text-white",
                  )}
                >
                  <Icon size={15} /> {opt.label}
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-white/35">
            {isPt ? "A preferência é guardada neste navegador." : "Your preference is saved in this browser."}
          </p>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-5">
          <SectionHeading title={t("settings.security")} hint={t("settings.securityHint")} icon={ShieldCheck} />
          <ul className="mt-4 space-y-3">
            {(isPt
              ? [
                  "Palavras-passe guardadas com bcrypt — nunca em texto simples.",
                  "Sessões com token hasheado e cookie HttpOnly.",
                  "Permissões verificadas no servidor em cada operação.",
                  "Dados isolados por espaço de trabalho.",
                ]
              : [
                  "Passwords stored with bcrypt — never in plain text.",
                  "Sessions use a hashed token and HttpOnly cookie.",
                  "Permissions checked on the server for every operation.",
                  "Data isolated per workspace.",
                ]
            ).map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-white/55">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mint-500/15 text-mint-300">
                  <ShieldCheck size={11} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <SectionHeading title={t("settings.demo")} hint={t("settings.demoHint")} icon={RefreshCw} />
          <p className="mt-4 text-[12.5px] leading-relaxed text-white/50">
            {isPt
              ? "Está a usar o modo demo: a autenticação e os dados são simulados no navegador através de localStorage. Para persistência real, configure DATABASE_URL e execute as migrações."
              : "You are using demo mode: authentication and data are simulated in the browser via localStorage. For real persistence, configure DATABASE_URL and run migrations."}
          </p>

          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button onClick={resetDemo} disabled={resetting} className="btn-soft flex-1">
              <Trash2 size={14} /> {t("settings.resetDemo")}
            </button>
            <button
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
              className="btn-outline flex-1 text-rose-200/80 hover:border-rose-400/30 hover:bg-rose-500/10"
            >
              <LogOut size={14} /> {t("settings.logout")}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

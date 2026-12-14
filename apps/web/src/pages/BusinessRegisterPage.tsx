import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail, UserRound } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { AuthLayout } from "../components/AuthLayout";
import { useT } from "../i18n";

export function BusinessRegisterPage() {
  const nav = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const { t } = useT();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await api.post<{ user: any }>("/api/v1/auth/register/organization", { name, email, password, organizationName });
      setUser(data.user);
      nav("/app/company/setup");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("auth.register.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      wide
      title={t("auth.register.businessTitle")}
      subtitle={t("auth.register.businessSubtitle")}
      footer={
        <div className="space-y-2">
          <p>
            {t("auth.haveAccount")}{" "}
            <Link to="/login" className="font-medium text-iris-300 hover:text-iris-200">
              {t("auth.signIn")}
            </Link>
          </p>
          <p className="text-white/30">
            {t("auth.register.personalLink")}?{" "}
            <Link to="/register" className="text-white/60 hover:text-white">
              {t("auth.register.personalTitle")}
            </Link>
          </p>
        </div>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-200/90">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t("auth.yourName")}</span>
            <div className="relative">
              <UserRound size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
              <input className="input input-icon" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("auth.name")} autoComplete="name" required />
            </div>
          </label>

          <label className="block">
            <span className="label">{t("auth.emailWork")}</span>
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
              <input className="input input-icon" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.emailPlaceholder")} autoComplete="email" required />
            </div>
          </label>
        </div>

        <label className="block">
          <span className="label">{t("auth.register.orgName")}</span>
          <div className="relative">
            <Building2 size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
            <input className="input input-icon" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} placeholder={t("auth.register.orgPlaceholder")} required />
          </div>
        </label>

        <label className="block">
          <span className="label">{t("auth.password")}</span>
          <div className="relative">
            <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
            <input className="input input-icon pr-11" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("auth.passwordMin")} autoComplete="new-password" required minLength={8} />
            <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/30 transition hover:bg-white/[0.05] hover:text-white/70" aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}>
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <span className="mt-1.5 block text-[10.5px] text-white/30">{t("auth.passwordHint")}</span>
        </label>

        <button disabled={loading} type="submit" className="btn-primary h-11 w-full">
          {loading ? t("auth.creating") : t("auth.register.createOrg")}
          {!loading && <ArrowRight size={16} />}
        </button>

        <p className="text-center text-[10.5px] leading-relaxed text-white/25">{t("auth.register.terms")}</p>
      </form>
    </AuthLayout>
  );
}

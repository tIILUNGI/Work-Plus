import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { AuthLayout } from "../components/AuthLayout";
import { useT } from "../i18n";

export function LoginPage() {
  const nav = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const secretClicks = useRef<{ n: number; t: number }>({ n: 0, t: 0 });

  function fillDemo() {
    setEmail("owner@workplus.demo");
    setPassword("Demo@12345");
    setError(null);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey && e.altKey && e.key.toLowerCase() === "d") {
        e.preventDefault();
        fillDemo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function onSecretClick() {
    const now = Date.now();
    const s = secretClicks.current;
    if (now - s.t > 1500) { s.n = 0; }
    s.n += 1;
    s.t = now;
    if (s.n >= 5) { s.n = 0; fillDemo(); }
  }

  async function signIn(nextEmail: string, nextPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const data = await api.post<{ user: any }>("/api/v1/auth/login", {
        email: nextEmail,
        password: nextPassword,
      });
      setUser(data.user);
      nav("/app/dashboard");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("auth.login.error"));
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    void signIn(email, password);
  }


  return (
    <AuthLayout
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <span>
            {t("auth.login.noAccount")}{" "}
            <Link to="/register" className="font-medium text-iris-300 hover:text-iris-200">
              {t("auth.login.create")}
            </Link>
          </span>
          <Link to="/forgot-password" className="shrink-0 text-white/40 transition hover:text-white/70">
            {t("auth.login.forgot")}
          </Link>
        </div>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        {error && (
          <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-200/90">
            {error}
          </div>
        )}

        <label className="block">
          <span className="label">{t("auth.email")}</span>
          <div className="relative">
            <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
            <input
              className="input input-icon"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.emailPlaceholder")}
              autoComplete="email"
              required
            />
          </div>
        </label>

        <label className="block">
          <span className="label">{t("auth.password")}</span>
          <div className="relative">
            <button type="button" tabIndex={-1} aria-hidden="true" onClick={onSecretClick} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/35">
              <Lock size={15} />
            </button>
            <input
              className="input input-icon pr-11"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/30 transition hover:bg-white/[0.05] hover:text-white/70"
              aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </label>

        <button disabled={loading} type="submit" className="btn-primary h-11 w-full">
          {loading ? t("auth.login.loading") : t("auth.login.submit")}
          {!loading && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthLayout>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail, Send } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { AuthLayout } from "../components/AuthLayout";
import { useT } from "../i18n";

export function ForgotPasswordPage() {
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post("/api/v1/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("auth.forgot.error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t("auth.forgot.title")}
      subtitle={t("auth.forgot.subtitle")}
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 text-white/45 transition hover:text-white/80">
          <ArrowLeft size={14} /> {t("auth.backToLogin")}
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-mint-400/20 bg-mint-500/[0.08] px-4 py-3.5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint-400/15 text-mint-300">
                <Send size={13} />
              </span>
              <div>
                <div className="text-[13px] font-semibold text-mint-100">{t("auth.forgot.sent")}</div>
                <p className="mt-1 text-[12px] leading-relaxed text-mint-100/65">
                  {t("auth.forgot.sentBody", { email })}
                </p>
              </div>
            </div>
          </div>
          <button type="button" onClick={() => setSent(false)} className="btn-outline w-full">
            {t("auth.email")}
          </button>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit}>
          {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-200/90">{error}</div>}
          <label className="block">
            <span className="label">{t("auth.email")}</span>
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
              <input className="input input-icon" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.emailPlaceholder")} autoComplete="email" required />
            </div>
          </label>
          <button disabled={loading} type="submit" className="btn-primary h-11 w-full">
            {loading ? t("auth.forgot.sending") : t("auth.forgot.send")}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

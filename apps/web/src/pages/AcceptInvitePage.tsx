import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { AuthLayout } from "../components/AuthLayout";
import { useT } from "../i18n";

export function AcceptInvitePage() {
  const { t } = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function accept() {
    setLoading(true);
    setError(null);
    try {
      await api.post("/api/v1/auth/invitations/accept", { token });
      nav("/app/dashboard");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t("auth.accept.invalid"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={t("auth.accept.title")}
      subtitle={t("auth.accept.subtitle")}
      footer={
        <Link to="/login" className="text-white/45 transition hover:text-white/80">
          {t("auth.accept.goLogin")}
        </Link>
      }
    >
      <div className="space-y-4">
        {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-200/90">{error}</div>}
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[12.5px] text-white/55">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={15} className="text-mint-400" />
            {t("auth.accept.subtitle")}
          </div>
        </div>
        <button disabled={loading || !token} onClick={() => void accept()} className="btn-primary h-11 w-full">
          {loading ? t("auth.accept.accepting") : t("auth.accept.accept")}
          {!loading && <ArrowRight size={16} />}
        </button>
      </div>
    </AuthLayout>
  );
}

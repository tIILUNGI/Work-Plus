import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { AuthLayout } from "../components/AuthLayout";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post("/api/v1/auth/forgot-password", { email });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Falha no pedido. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Recuperar palavra-passe"
      subtitle="Indique o email da sua conta. Se existir, será gerado um pedido de reposição."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-brand-300 hover:text-brand-200">
          <ArrowLeft size={14} /> Voltar ao login
        </Link>
      }
    >
      {done ? (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-mint-400/20 bg-mint-500/[0.07] px-4 py-3.5">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-mint-300" />
            <div>
              <div className="text-[13px] font-semibold text-mint-100">Pedido registado</div>
              <p className="mt-1 text-[12px] leading-relaxed text-mint-100/60">
                Se existir uma conta com <span className="font-medium text-mint-100/90">{email}</span>, foi gerado um
                token de reposição. Em desenvolvimento, o token é registado no log do servidor API.
              </p>
            </div>
          </div>
          <Link to="/login" className="btn-primary h-11 w-full">
            Voltar ao login <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit}>
          {error && (
            <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-200/90">
              {error}
            </div>
          )}
          <label className="block">
            <span className="label">Email</span>
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
              <input
                className="input input-icon"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@empresa.com"
                autoComplete="email"
                required
              />
            </div>
          </label>
          <button disabled={loading} type="submit" className="btn-primary h-11 w-full">
            {loading ? "A enviar..." : "Enviar pedido"}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

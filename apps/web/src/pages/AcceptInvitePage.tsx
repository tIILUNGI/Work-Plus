import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, KeyRound, Mail, UserRound } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { AuthLayout } from "../components/AuthLayout";

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await api.post<any>("/api/v1/auth/invitations/accept", {
        token,
        name: name || undefined,
        password: password || undefined,
      });
      setUser(result.user);
      nav("/app/dashboard");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Falha ao aceitar o convite.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Aceitar convite"
      subtitle="Junte-se ao espaço de trabalho da organização e comece a colaborar."
      footer={
        <span className="text-white/30">
          Já tem conta? Apenas inicie sessão com o email convidado.
        </span>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        {error && (
          <div className="rounded-xl border border-rose-400/20 bg-rose-500/[0.08] px-3.5 py-2.5 text-[12.5px] text-rose-200/90">
            {error}
          </div>
        )}

        {!token && (
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.07] px-3.5 py-2.5 text-[12px] text-amber-200/80">
            Token de convite em falta. Abra o link completo do convite, com <code className="text-amber-100">?token=...</code>
          </div>
        )}

        <div className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
          <Mail size={14} className="text-brand-300/70" />
          <span className="truncate font-mono text-[11px] text-white/40">{token || "sem token"}</span>
        </div>

        <label className="block">
          <span className="label">Nome <span className="text-white/25">(novas contas)</span></span>
          <div className="relative">
            <UserRound size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
            <input
              className="input input-icon"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="O seu nome"
              autoComplete="name"
            />
          </div>
        </label>

        <label className="block">
          <span className="label">Palavra-passe <span className="text-white/25">(novas contas)</span></span>
          <div className="relative">
            <KeyRound size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
            <input
              className="input input-icon"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="new-password"
            />
          </div>
        </label>

        <button disabled={loading || !token} type="submit" className="btn-primary h-11 w-full">
          {loading ? "A aceitar..." : "Aceitar convite"}
          {!loading && <ArrowRight size={16} />}
        </button>
      </form>
    </AuthLayout>
  );
}

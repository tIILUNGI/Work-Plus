import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Building2, Eye, EyeOff, Lock, Mail, UserRound } from "lucide-react";
import { api, ApiRequestError } from "../services/api";
import { useAuthStore } from "../stores/auth";
import { AuthLayout } from "../components/AuthLayout";

export function PersonalRegisterPage() {
  const nav = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await api.post<{ user: any }>("/api/v1/auth/register/personal", { name, email, password });
      setUser(data.user);
      nav("/app/dashboard");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Falha no registo. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Criar conta pessoal"
      subtitle="Comece com um espaço de trabalho pessoal. Pode criar uma organização mais tarde."
      footer={
        <div className="space-y-2">
          <p>
            Precisa de uma organização?{" "}
            <Link to="/register/business" className="font-medium text-brand-300 hover:text-brand-200">
              Registo empresarial
            </Link>
          </p>
          <p className="text-white/30">
            Já tem conta?{" "}
            <Link to="/login" className="text-white/60 hover:text-white">
              Entrar
            </Link>
          </p>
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
          <span className="label">Nome completo</span>
          <div className="relative">
            <UserRound size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
            <input
              className="input input-icon"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="O seu nome"
              autoComplete="name"
              required
            />
          </div>
        </label>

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

        <label className="block">
          <span className="label">Palavra-passe</span>
          <div className="relative">
            <Lock size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/25" />
            <input
              className="input input-icon pr-11"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mín. 8 caracteres"
              autoComplete="new-password"
              required
              minLength={8}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/30 transition hover:bg-white/[0.05] hover:text-white/70"
              aria-label={showPassword ? "Ocultar palavra-passe" : "Mostrar palavra-passe"}
            >
              {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <span className="mt-1.5 block text-[10.5px] text-white/30">Mínimo 8 caracteres, com letra e número.</span>
        </label>

        <button disabled={loading} type="submit" className="btn-primary h-11 w-full">
          {loading ? "A criar conta..." : "Criar conta"}
          {!loading && <ArrowRight size={16} />}
        </button>

        <p className="text-center text-[10.5px] leading-relaxed text-white/25">
          Ao criar conta, aceita os termos de utilização e a política de privacidade do WORK+.
        </p>
      </form>

      <div className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[11px] text-white/35">
        <Building2 size={13} className="text-brand-300/70" />
        Quer trazer a equipa? Crie uma organização e convide membros.
      </div>
    </AuthLayout>
  );
}

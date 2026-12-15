import { Link } from "react-router-dom";
import { ArrowLeft, Home, Compass } from "lucide-react";

export function NotFoundPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#060b16] text-white flex items-center justify-center px-6 py-16">
      <style>{`
        @keyframes float404 { 0%,100%{ transform: translateY(0px) } 50%{ transform: translateY(-14px) } }
        @keyframes drift404 { 0%{ transform: translate(0,0) scale(1)} 50%{ transform: translate(18px,-10px) scale(1.05)} 100%{ transform: translate(0,0) scale(1)} }
        @keyframes pulseGlow { 0%,100%{ opacity:.35; filter: blur(40px)} 50%{ opacity:.7; filter: blur(56px)} }
        @keyframes scan { 0%{ transform: translateY(-100%) } 100%{ transform: translateY(100%) } }
      `}</style>

      {/* background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-brand-500/20" style={{ animation: "pulseGlow 6s ease-in-out infinite" }} />
        <div className="absolute top-1/3 -right-16 h-96 w-96 rounded-full bg-cyan-400/10" style={{ animation: "pulseGlow 7s ease-in-out infinite 1s" }} />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-indigo-500/10" style={{ animation: "pulseGlow 8s ease-in-out infinite 2s" }} />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.12) 1px, transparent 1px)", backgroundSize: "42px 42px" }} />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-10 lg:grid-cols-2">
        <div className="text-center lg:text-left">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium tracking-wide text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
            Erro 404
          </div>
          <h1 className="mt-5 text-4xl sm:text-5xl font-semibold tracking-tight leading-tight">
            Esta página <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-300 to-cyan-300">saiu do mapa</span>.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/55 mx-auto lg:mx-0">
            O endereço que tentou abrir não existe, foi movido ou já não está disponível. Mas o seu trabalho continua no lugar certo.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
            <Link to="/" className="btn-primary min-w-[170px] justify-center">
              <Home size={15} /> Ir para o início
            </Link>
            <button onClick={() => window.history.back()} className="btn-outline min-w-[170px] justify-center">
              <ArrowLeft size={15} /> Voltar
            </button>
          </div>

          <div className="mt-8 flex items-center justify-center lg:justify-start gap-2 text-[12px] text-white/35">
            <Compass size={14} className="text-brand-300/70" />
            <span>Dica: verifique o URL ou volte ao painel.</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute inset-0 rounded-[32px] bg-gradient-to-br from-brand-500/20 via-transparent to-cyan-400/10 blur-2xl" style={{ animation: "drift404 8s ease-in-out infinite" }} />
          <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.03] backdrop-blur-sm p-8 sm:p-10 shadow-2xl">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[0.06] to-transparent" />
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute inset-x-0 h-20 bg-gradient-to-b from-transparent via-brand-400/10 to-transparent" style={{ animation: "scan 5s linear infinite" }} />
            </div>

            <div className="relative text-center">
              <div className="relative inline-block" style={{ animation: "float404 5s ease-in-out infinite" }}>
                <div className="text-[108px] sm:text-[140px] font-black leading-none tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-white/20 select-none">
                  404
                </div>
                <div className="absolute -right-3 top-4 sm:top-6 h-5 w-5 rounded-full bg-brand-400 shadow-[0_0_30px_rgba(79,124,255,0.9)] animate-ping" />
                <div className="absolute -right-3 top-4 sm:top-6 h-5 w-5 rounded-full bg-brand-400 shadow-[0_0_30px_rgba(79,124,255,0.9)]" />
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3 text-left">
                {[
                  { label: "Estado", value: "Não encontrada" },
                  { label: "Código", value: "404" },
                  { label: "Ação", value: "Voltar ao início" },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-3">
                    <div className="text-[10px] uppercase tracking-wide text-white/35">{item.label}</div>
                    <div className="mt-1 text-[11px] sm:text-[12px] font-medium text-white/80">{item.value}</div>
                  </div>
                ))}
              </div>

              <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-brand-400 to-cyan-300" style={{ animation: "drift404 2.8s ease-in-out infinite" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

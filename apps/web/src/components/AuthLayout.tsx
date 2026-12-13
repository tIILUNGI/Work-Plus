import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { WorkPlusLogo } from "./Logo";
import { cn } from "./ui";
import { usePrefs } from "../stores/prefs";
import { useT } from "../i18n";

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const { t } = useT();
  const lang = usePrefs((s) => s.lang);
  const setLang = usePrefs((s) => s.setLang);
  return (
    <div className="relative min-h-screen overflow-hidden bg-night-800 text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.3]" />
      <div className="pointer-events-none absolute -left-32 top-[-12%] h-[520px] w-[520px] rounded-full bg-iris-600/20 blur-[140px]" />
      <div className="pointer-events-none absolute -right-24 bottom-[-18%] h-[460px] w-[460px] rounded-full bg-aqua-500/12 blur-[130px]" />

      <div className="relative mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[1.04fr_0.96fr]">
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between p-10 lg:flex xl:p-14">
          <div className="relative">
            <Link to="/" className="inline-flex" aria-label="WORK+ início">
              <WorkPlusLogo size="md" />
            </Link>
          </div>

          <div className="relative max-w-[520px]">
            <h2 className="text-[38px] font-bold leading-[1.03] tracking-[-0.04em] text-white xl:text-[44px]">
              O trabalho da sua equipa,
              <br />
              <span className="bg-gradient-to-r from-aqua-300 via-[#6f8bff] to-iris-400 bg-clip-text text-transparent">
                finalmente em sintonia.
              </span>
            </h2>
            <p className="mt-5 max-w-[380px] text-[13.5px] leading-[1.85] text-white/40">
              Projetos, tarefas e indicadores num só espaço de trabalho — para equipas que querem ver o progresso real.
            </p>
          </div>

          <div className="relative text-[10px] font-semibold uppercase tracking-[0.3em] text-white/20">
            WORK+ · Plataforma de trabalho
          </div>
        </div>

        {/* Form panel */}
        <div className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-8 lg:border-l lg:border-white/[0.07]">
          <div className={cn("w-full", wide ? "max-w-xl" : "max-w-md")}>
            <div className="mb-5 flex items-center justify-between lg:justify-end">
              <Link to="/" className="lg:hidden" aria-label="WORK+ início">
                <WorkPlusLogo size="md" />
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLang(lang === "pt" ? "en" : "pt")}
                  className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-white/40 transition hover:border-white/20 hover:text-white/80"
                >
                  {lang === "pt" ? "EN" : "PT"}
                </button>
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-white/40 transition hover:border-white/20 hover:text-white/80"
                >
                  <ArrowLeft size={12} /> {t("common.backToSite")}
                </Link>
              </div>
            </div>

            <div
              className={cn(
                "auth-card rounded-[28px] border border-white/10 bg-white/[0.035] p-6 shadow-card backdrop-blur-xl sm:p-8",
                wide && "sm:max-w-xl",
              )}
            >
              <h1 className="text-[26px] font-bold tracking-[-0.02em] text-white">{title}</h1>
              {subtitle && <p className="mt-2 text-[13px] leading-relaxed text-white/45">{subtitle}</p>}
              <div className="mt-7">{children}</div>
              {footer && <div className="mt-6 text-[12.5px] text-white/45">{footer}</div>}
            </div>

            <p className="mt-6 text-center text-[11px] text-white/20">
              © {new Date().getFullYear()} WORK+ · Planeie. Colabore. Alcance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

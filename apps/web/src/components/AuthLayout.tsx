import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { WorkPlusLogo } from "./Logo";
import { cn } from "./ui";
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
  return (
    <div className="auth-shell relative min-h-screen overflow-hidden bg-night-800 text-white">
      <div className="pointer-events-none absolute -left-32 top-[-12%] h-[520px] w-[520px] rounded-full bg-iris-600/20 blur-[140px]" />
      <div className="pointer-events-none absolute -right-24 bottom-[-18%] h-[460px] w-[460px] rounded-full bg-aqua-500/12 blur-[130px]" />

      <div className="relative grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
        {/* Brand panel */}
        <div className="relative hidden min-h-screen overflow-hidden lg:flex">
          <video
            src="/media/workplus-login.mp4"
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-night-900/25 via-night-900/10 to-night-800/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-night-900/85 via-night-900/10 to-night-900/35" />

          <div className="relative z-10 flex w-full flex-col justify-between p-10 xl:p-14">
            <Link to="/" className="inline-flex w-fit" aria-label="WORK+ início">
              <WorkPlusLogo size="md" />
            </Link>

            <div className="max-w-[520px]">
              <h2 className="text-[38px] font-bold leading-[1.03] tracking-[-0.04em] text-white drop-shadow-[0_8px_24px_rgba(0,0,0,0.35)] xl:text-[48px]">
                {t("auth.brand.title1")}
                <br />
                <span className="bg-gradient-to-r from-aqua-300 via-[#6f8bff] to-iris-400 bg-clip-text text-transparent">
                  {t("auth.brand.title2")}
                </span>
              </h2>
              <p className="mt-5 max-w-[400px] text-[14px] leading-[1.85] text-white/72">
                {t("auth.brand.body")}
              </p>
            </div>

            <div className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white/35">
              {t("auth.brand.footer")}
            </div>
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
              © {new Date().getFullYear()} WORK+ · {t("auth.copyright")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

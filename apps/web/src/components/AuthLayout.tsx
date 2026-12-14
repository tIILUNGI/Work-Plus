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
    <div className="auth-shell min-h-screen bg-night-800 text-white">
      <div className="grid min-h-screen lg:grid-cols-[0.95fr_1.05fr]">
        {/* Brand panel */}
        <div className="relative hidden min-h-screen flex-col justify-between border-r border-white/[0.06] bg-[#0c1024] px-10 py-10 lg:flex xl:px-14 xl:py-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_20%_10%,rgba(99,102,241,0.16),transparent_60%)]" />
          <Link to="/" className="relative inline-flex w-fit" aria-label="WORK+ início">
            <WorkPlusLogo size="md" tone="onDark" />
          </Link>

          <div className="relative max-w-[500px]">
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/28">
              {t("auth.brand.footer")}
            </p>
            <h2 className="text-[34px] font-bold leading-[1.08] tracking-[-0.04em] text-white xl:text-[42px]">
              {t("auth.brand.title1")}{" "}
              <span className="bg-gradient-to-r from-aqua-300 via-[#6f8bff] to-iris-400 bg-clip-text text-transparent">
                {t("auth.brand.title2")}
              </span>
            </h2>
            <p className="mt-4 max-w-[360px] text-[13px] leading-[1.85] text-white/42">
              {t("auth.brand.body")}
            </p>

            <div className="mt-10 overflow-hidden rounded-[24px] border border-white/[0.08] bg-white/[0.02] shadow-[0_24px_60px_-30px_rgba(0,0,0,0.7)]">
              <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
                <span className="h-2 w-2 rounded-full bg-white/15" />
                <span className="h-2 w-2 rounded-full bg-white/15" />
                <span className="h-2 w-2 rounded-full bg-white/15" />
                <span className="ml-2 text-[10px] font-medium tracking-wide text-white/25">WORK+</span>
              </div>
              <video
                src="/media/workplus-login.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="block max-h-[360px] w-full object-cover opacity-[0.88]"
              />
            </div>
          </div>

          <div className="relative text-[11px] text-white/22">
            © {new Date().getFullYear()} WORK+
          </div>
        </div>

        {/* Form panel */}
        <div className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
          <div className={cn("w-full", wide ? "max-w-[560px]" : "max-w-[440px]")}>
            <div className="mb-8 flex items-center justify-between">
              <Link to="/" className="lg:hidden" aria-label="WORK+ início">
                <WorkPlusLogo size="sm" tone="onDark" />
              </Link>
              <Link
                to="/"
                className="ml-auto inline-flex items-center gap-1.5 text-[12px] font-medium text-white/38 transition hover:text-white/75"
              >
                <ArrowLeft size={13} /> {t("common.backToSite")}
              </Link>
            </div>

            <div className={cn("auth-card", wide && "sm:max-w-[560px]")}>
              <h1 className="text-[30px] font-bold tracking-[-0.03em] text-white">{title}</h1>
              {subtitle && <p className="mt-2.5 max-w-[380px] text-[14px] leading-relaxed text-white/45">{subtitle}</p>}
              <div className="mt-8">{children}</div>
              {footer && <div className="mt-7 text-[13px] text-white/45">{footer}</div>}
            </div>

            <p className="mt-8 text-[11px] text-white/20">
              © {new Date().getFullYear()} WORK+ · {t("auth.copyright")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

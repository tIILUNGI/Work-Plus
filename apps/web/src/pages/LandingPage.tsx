import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Menu,
  MessageSquare,
  MoreVertical,
  Paperclip,
  ShieldCheck,
  X,
} from "lucide-react";
import { WorkPlusLogo } from "../components/Logo";
import { useReveal } from "../hooks/useReveal";
import { cn } from "../components/ui";
import { useT } from "../i18n";
import { usePrefs } from "../stores/prefs";

const NAV = [
  { key: "landing.nav.product", href: "#produto" },
  { key: "landing.nav.features", href: "#funcionalidades" },
  { key: "landing.nav.calendar", href: "#calendario" },
  { key: "landing.nav.testimonials", href: "#opinioes" },
] as const;

const AVATAR_TONES = [
  "from-[#ffb08a] to-[#e0662f]",
  "from-[#b9adff] to-[#5d47ea]",
  "from-[#7de3f4] to-[#1f8fb0]",
  "from-[#f7a8c4] to-[#c2497a]",
];

function MiniAvatar({ name, index = 0, size = 18 }: { name: string; index?: number; size?: number }) {
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-bold text-white ring-2 ring-white",
        AVATAR_TONES[index % AVATAR_TONES.length],
      )}
      style={{ width: size, height: size, fontSize: Math.max(6, size * 0.38) }}
      title={name}
    >
      {name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Hero visual                                                       */
/* ------------------------------------------------------------------ */

function Person3D({
  skin,
  skinShade,
  hair,
  shirt,
  size = 120,
  longHair = false,
  glasses = false,
  className,
}: {
  skin: string;
  skinShade: string;
  hair: string;
  shirt: string;
  size?: number;
  longHair?: boolean;
  glasses?: boolean;
  className?: string;
}) {
  const headW = size * 0.66;
  const headH = size * 0.74;

  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size * 1.16 }}>
      {/* hair volume */}
      <div
        className="absolute left-1/2 top-[4%] -translate-x-1/2 rounded-full"
        style={{ width: size * 0.8, height: size * 0.84, background: hair, filter: "brightness(0.8)" }}
      />
      {longHair && (
        <div
          className="absolute left-1/2 top-[18%] -translate-x-1/2 rounded-b-[40%]"
          style={{ width: size * 0.86, height: size * 0.72, background: hair }}
        />
      )}

      {/* body */}
      <div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-[48%]"
        style={{
          width: size * 0.98,
          height: size * 0.54,
          background: `linear-gradient(160deg, ${shirt} 0%, ${shirt} 55%, rgba(0,0,0,0.45) 100%)`,
          boxShadow: "inset 0 8px 18px rgba(255,255,255,0.18)",
        }}
      />

      {/* neck */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-b-[8px]"
        style={{ bottom: size * 0.4, width: size * 0.22, height: size * 0.2, background: skinShade }}
      />

      {/* head */}
      <div
        className="absolute left-1/2 top-[13%] -translate-x-1/2 overflow-hidden rounded-[46%]"
        style={{
          width: headW,
          height: headH,
          background: `radial-gradient(120% 110% at 32% 22%, #ffffff55 0%, ${skin} 38%, ${skinShade} 100%)`,
          boxShadow: "inset 0 -8px 18px rgba(120,50,20,0.22)",
        }}
      >
        {/* brows */}
        <div className="absolute left-[20%] top-[34%] h-[3px] w-[18%] rounded-full bg-black/55" />
        <div className="absolute right-[20%] top-[34%] h-[3px] w-[18%] rounded-full bg-black/55" />
        {/* eyes */}
        <div className="absolute left-[22%] top-[42%] h-[11%] w-[15%] rounded-full bg-[#1b1520]" />
        <div className="absolute right-[22%] top-[42%] h-[11%] w-[15%] rounded-full bg-[#1b1520]" />
        {/* nose */}
        <div className="absolute left-1/2 top-[53%] h-[10%] w-[9%] -translate-x-1/2 rounded-full bg-black/10" />
        {/* smile */}
        <div
          className="absolute bottom-[14%] left-1/2 h-[14%] w-[34%] -translate-x-1/2 rounded-b-full border-b-[3px] border-[#8c3f3f]"
        />
        {glasses && (
          <>
            <div className="absolute left-[10%] top-[37%] h-[24%] w-[30%] rounded-full border-[3px] border-[#3b2a3f]/80" />
            <div className="absolute right-[10%] top-[37%] h-[24%] w-[30%] rounded-full border-[3px] border-[#3b2a3f]/80" />
            <div className="absolute left-1/2 top-[47%] h-[2px] w-[12%] -translate-x-1/2 bg-[#3b2a3f]/80" />
          </>
        )}
      </div>

      {/* hair fringe */}
      <div
        className="absolute left-1/2 top-[8%] -translate-x-1/2"
        style={{
          width: size * 0.7,
          height: size * 0.3,
          borderRadius: "52% 52% 40% 40% / 78% 78% 22% 22%",
          background: `linear-gradient(150deg, rgba(255,255,255,0.35), ${hair} 45%, rgba(0,0,0,0.35))`,
        }}
      />

      {/* laptop */}
      <div
        className="absolute bottom-0 left-1/2 z-20 -translate-x-1/2 rounded-[6px]"
        style={{
          width: size * 1.08,
          height: size * 0.3,
          background: "linear-gradient(180deg, #2c3149 0%, #161827 55%, #0a0b14 100%)",
          boxShadow: "0 10px 24px -12px rgba(0,0,0,0.9)",
        }}
      >
        <div className="absolute inset-x-3 top-[3px] h-[2px] rounded-full bg-white/25" />
        <div className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-white/30" />
      </div>
    </div>
  );
}

function HeroVisual() {
  const { t } = useT();
  return (
    <div className="relative mx-auto h-[300px] w-full max-w-[520px] sm:h-[360px] lg:h-[430px]">
      <div className="pointer-events-none absolute bottom-[8%] left-1/2 h-[280px] w-[380px] -translate-x-1/2 rounded-full bg-iris-500/20 blur-[100px]" />

      {/* App card */}
      <div className="absolute right-1 top-0 z-30 w-[186px] rotate-[-2deg] rounded-[20px] bg-gradient-to-br from-[#83abff] via-[#5f8bfb] to-[#5a72f5] p-4 shadow-[0_28px_60px_-22px_rgba(64,94,255,0.85)] sm:w-[212px] sm:p-5">
        <div className="text-[15px] font-semibold leading-tight text-white">{t("landing.hero.app")}</div>
        <div className="mt-1 text-[10px] font-medium text-white/65">{t("landing.hero.appSub")}</div>
        <div className="mt-5 flex items-center gap-1.5">
          <div className="flex -space-x-1.5">
            {["Ana", "Carlos", "Marta"].map((n, i) => (
              <MiniAvatar key={n} name={n} index={i} size={17} />
            ))}
          </div>
          <span className="text-[9px] font-medium text-white/70">+6</span>
          <span className="ml-auto h-1.5 w-10 overflow-hidden rounded-full bg-white/25">
            <span className="block h-full w-2/3 rounded-full bg-white/85" />
          </span>
        </div>
      </div>

      {/* 3D team */}
      <div className="absolute bottom-[-4px] right-0 z-10 flex origin-bottom-right scale-[0.82] items-end sm:right-1 sm:scale-100">
        <Person3D
          size={150}
          skin="#ffc9a3"
          skinShade="#e39a6d"
          hair="#b8542c"
          shirt="#6b6fe0"
          glasses
          className="z-10 -mr-9 rotate-[-4deg]"
        />
        <Person3D size={184} skin="#f0b893" skinShade="#cf8a62" hair="#241c33" shirt="#7a4fd0" longHair className="z-20" />
        <Person3D
          size={154}
          skin="#a9714b"
          skinShade="#7d4c30"
          hair="#241a1a"
          shirt="#3f8f9c"
          className="z-10 -ml-9 rotate-[4deg]"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Floating task cards                                               */
/* ------------------------------------------------------------------ */

type TaskCardData = {
  tagKey: string;
  titleKey: string;
  tagClass: string;
  progress: string;
  barClass: string;
  comments: number;
  files: number;
  time: string;
  people: readonly string[];
};

const TASK_CARDS_BASE = [
  { tagKey: "landing.card1.tag", titleKey: "landing.card1.title", tagClass: "bg-[#cdeef3] text-[#2a95a9]", progress: "35%", barClass: "bg-[#5fc7db]", comments: 2, files: 4, time: "4 min", people: ["Ana", "Carlos", "Marta"] },
  { tagKey: "landing.card2.tag", titleKey: "landing.card2.title", tagClass: "bg-[#fbd9e7] text-[#d6618f]", progress: "70%", barClass: "bg-[#f29cc0]", comments: 2, files: 4, time: "2 min", people: ["Carlos", "Marta"] },
  { tagKey: "landing.card3.tag", titleKey: "landing.card3.title", tagClass: "bg-[#ddd8fc] text-[#6553cf]", progress: "70%", barClass: "bg-[#7c6bf0]", comments: 4, files: 4, time: "7 min", people: ["Ana", "Marta", "Carlos"] },
] as const;

function TaskPreviewCard({ card }: { card: TaskCardData }) {
  const { t } = useT();
  return (
    <div className="w-[78%] shrink-0 snap-start rounded-[18px] bg-white p-4 shadow-[0_26px_50px_-30px_rgba(24,29,85,0.5)] ring-1 ring-black/[0.03] sm:w-auto sm:p-5">
      <div className="flex items-start justify-between">
        <span className={cn("rounded-full px-2.5 py-1 text-[9.5px] font-semibold", card.tagClass)}>{t(card.tagKey)}</span>
        <span className="text-slateink-400/70" aria-hidden="true">
          <MoreVertical size={14} />
        </span>
      </div>

      <h3 className="mt-3 min-h-[38px] text-[13.5px] font-semibold leading-snug text-slateink-900 sm:text-[15px]">
        {t(card.titleKey)}
      </h3>

      <div className="mt-2 flex items-center justify-between text-[9.5px]">
        <span className="text-slateink-400">{t("landing.card.progress")}</span>
        <span className="font-medium text-slateink-500">{card.progress}</span>
      </div>
      <div className="mt-1.5 h-1 w-full rounded-full bg-paper-200">
        <div className={cn("h-full rounded-full", card.barClass)} style={{ width: card.progress }} />
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div className="flex -space-x-1.5">
          {card.people.map((p, i) => (
            <MiniAvatar key={p} name={p} index={i} size={18} />
          ))}
        </div>
        <div className="flex items-center gap-2.5 text-[9.5px] text-slateink-400">
          <span className="inline-flex items-center gap-1">
            <MessageSquare size={11} /> {card.comments}
          </span>
          <span className="inline-flex items-center gap-1">
            <Paperclip size={11} /> {card.files}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 size={11} /> {card.time}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Stats                                                             */
/* ------------------------------------------------------------------ */

const BARS: { label: string; on: number; doing: number; off: number }[] = [
  { label: "S", on: 58, doing: 0, off: 44 },
  { label: "T", on: 74, doing: 52, off: 0 },
  { label: "Q", on: 26, doing: 0, off: 30 },
  { label: "Q", on: 58, doing: 50, off: 0 },
  { label: "Q", on: 18, doing: 0, off: 22 },
  { label: "S", on: 42, doing: 0, off: 26 },
  { label: "D", on: 28, doing: 0, off: 18 },
];

function StatsCard() {
  const { t } = useT();
  return (
    <div className="relative rounded-[26px] bg-white p-6 shadow-float ring-1 ring-black/[0.03] sm:p-8">
      <span className="absolute right-6 top-6 rounded-full bg-[#eef0ff] px-3 py-1 text-[10px] font-medium text-iris-600">
        {t("landing.stats.badge")}
      </span>

      <div className="flex h-[220px] items-end justify-between gap-2 pt-10 sm:h-[240px] sm:gap-4">
        {BARS.map((bar, i) => (
          <div key={`${bar.label}-${i}`} className="flex flex-1 flex-col items-center gap-3">
            <div
              className="flex w-[14px] flex-col overflow-hidden rounded-full bg-[#f1f2fa]"
              style={{ height: bar.on + bar.doing + bar.off }}
            >
              <div className="bg-[#6f63e9]" style={{ height: bar.on }} />
              {bar.doing > 0 && <div className="bg-[#4cc2c0]" style={{ height: bar.doing }} />}
              <div className="bg-[#f6a5c1]" style={{ height: bar.off }} />
            </div>
            <span className="text-[10px] font-medium text-slateink-400">{bar.label}</span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-paper-200 pt-5">
        {[
          { label: t("landing.stats.onTime"), dot: "bg-[#6f63e9]" },
          { label: t("landing.stats.atRisk"), dot: "bg-[#4cc2c0]" },
          { label: t("landing.stats.late"), dot: "bg-[#f6a5c1]" },
        ].map((l) => (
          <span key={l.label} className="inline-flex items-center gap-1.5 text-[10px] text-slateink-500">
            <span className={cn("h-1.5 w-1.5 rounded-full", l.dot)} /> {l.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Calendar                                                          */
/* ------------------------------------------------------------------ */

const CALENDAR_ROWS_BASE = [
  { month: "Fev", day: "Qua", date: "14", titleKey: "landing.cal1.title", subKey: "landing.cal1.sub", percent: 50, bar: "bg-[#f29cc0]", people: ["Ana", "Carlos", "Marta"] },
  { month: "Fev", day: "Seg", date: "19", titleKey: "landing.cal2.title", subKey: "landing.cal2.sub", percent: 80, bar: "bg-iris-500", people: ["Carlos", "Marta"] },
] as const;

function CalendarCard() {
  const { t } = useT();
  return (
    <div className="rounded-[26px] bg-white p-6 shadow-float ring-1 ring-black/[0.03] sm:p-8">
      <div className="divide-y divide-paper-200">
        {CALENDAR_ROWS_BASE.map((row) => (
          <div key={row.date} className="flex items-start gap-5 py-6 first:pt-0 last:pb-0">
            <div className="w-11 shrink-0">
              <div className="text-[9.5px] font-medium text-slateink-400">{row.month}</div>
              <div className="text-[10px] font-medium uppercase tracking-wide text-slateink-400">{row.day}</div>
              <div className="text-[22px] font-semibold leading-tight text-slateink-900">{row.date}</div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-semibold text-slateink-900">{t(row.titleKey)}</div>
              <div className="mt-0.5 text-[10.5px] text-slateink-400">{t(row.subKey)}</div>

              <div className="mt-3 flex items-center gap-3">
                <div className="flex -space-x-1.5">
                  {row.people.map((p, i) => (
                    <MiniAvatar key={p} name={p} index={i} size={20} />
                  ))}
                </div>
                <div className="h-[3px] flex-1 rounded-full bg-paper-200">
                  <div className={cn("h-full rounded-full", row.bar)} style={{ width: `${row.percent}%` }} />
                </div>
                <span className="w-9 shrink-0 text-right text-[10.5px] font-medium text-slateink-500">
                  {row.percent}%
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CircleArrow({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      aria-label={label}
      className="mt-7 inline-grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#8b7cff] to-iris-500 text-white shadow-iris transition duration-300 hover:-translate-y-0.5 hover:brightness-110 sm:h-16 sm:w-16"
    >
      <ArrowUpRight size={21} />
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/*  Testimonials                                                      */
/* ------------------------------------------------------------------ */

const QUOTES_BASE = [
  { key: "landing.quote1", name: "Ana Owner", role: "Owner" },
  { key: "landing.quote2", name: "Carlos Gestor", role: "Manager" },
  { key: "landing.quote3", name: "Marta Membro", role: "Member" },
  { key: "landing.quote4", name: "Ana Owner", role: "Owner" },
] as const;

function QuoteCard({ quote, index }: { quote: (typeof QUOTES_BASE)[number]; index: number }) {
  const { t } = useT();
  return (
    <article className="w-[292px] shrink-0 snap-start rounded-2xl border border-paper-200 bg-white p-5 shadow-[0_18px_40px_-32px_rgba(24,29,85,0.4)]">
      <span className="font-serif text-[28px] leading-none text-slateink-300">“</span>
      <p className="mt-2 min-h-[84px] text-[11.5px] leading-[1.75] text-slateink-500">{t(quote.key)}</p>
      <div className="mt-5 flex items-center gap-2.5 border-t border-paper-200 pt-4">
        <MiniAvatar name={quote.name} index={index} size={28} />
        <div className="min-w-0">
          <div className="truncate text-[11px] font-semibold text-slateink-800">{quote.name}</div>
          <div className="truncate text-[9.5px] text-slateink-400">{quote.role}</div>
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                              */
/* ------------------------------------------------------------------ */

export function LandingPage() {
  useReveal();
  const { t } = useT();
  const nav = useNavigate();
  const lang = usePrefs((st) => st.lang);
  const setLang = usePrefs((st) => st.setLang);
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickMeetingTitle, setQuickMeetingTitle] = useState("");
  const [quickMeetingName, setQuickMeetingName] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  function scrollQuotes(dir: 1 | -1) {
    scroller.current?.scrollBy({ left: dir * 320, behavior: "smooth" });
  }

  function createQuickMeeting(e: React.FormEvent) {
    e.preventDefault();
    const title = quickMeetingTitle.trim() || "Reunião rápida";
    const code = Math.random().toString(36).slice(2, 8) + "-" + Math.random().toString(36).slice(2, 6);
    const meeting = { id: Math.random().toString(36).slice(2), code, title, description: "Reunião criada pela landing page (plano grátis).", scheduledAt: null, createdAt: new Date().toISOString(), guest: true, maxParticipants: 4 };
    try {
      const raw = localStorage.getItem("workplus_guest_meetings_v1");
      const list = raw ? JSON.parse(raw) : [];
      list.unshift(meeting);
      localStorage.setItem("workplus_guest_meetings_v1", JSON.stringify(list));
      localStorage.setItem(`workplus_meeting_owner_${code}`, "1");
    } catch {}
    if (quickMeetingName.trim()) localStorage.setItem("workplus_display_name", quickMeetingName.trim());
    nav(`/meet/${code}`);
  }

  return (
    <div className="landing-shell min-h-screen bg-paper-100 font-sans text-slateink-900 antialiased">
      {/* ------------------------------- HERO ------------------------------- */}
      <section className="relative overflow-hidden bg-night-800">
        <div className="pointer-events-none absolute left-1/2 top-[-20%] h-[620px] w-[980px] -translate-x-1/2 rounded-full bg-iris-600/[0.16] blur-[160px]" />
        <div className="pointer-events-none absolute right-[-8%] top-[12%] h-[420px] w-[420px] rounded-full bg-brand-500/15 blur-[140px]" />

        {/* Nav */}
        <header className="relative z-30">
          <div className="mx-auto flex h-[78px] w-full max-w-[1240px] items-center justify-between gap-6 px-5 sm:px-8">
            <Link to="/" aria-label="WORK+ início" className="shrink-0">
              <WorkPlusLogo size="md" />
            </Link>

            <nav className="hidden items-center gap-8 text-[13px] font-medium text-white/55 lg:flex">
              {NAV.map((item) => (
                <a key={item.href} href={item.href} className="transition hover:text-white">
                  {t(item.key)}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setLang(lang === "pt" ? "en" : "pt")}
                className="hidden h-9 items-center rounded-full border border-white/10 px-3 text-[10px] font-semibold tracking-wide text-white/55 transition hover:bg-white/[0.06] hover:text-white sm:inline-flex"
                aria-label={t("common.language")}
                title={t("common.language")}
              >
                {lang.toUpperCase()}
              </button>
              <Link
                to="/login"
                className="hidden rounded-full bg-gradient-to-r from-[#7aa2ff] to-iris-500 px-5 py-2 text-[12.5px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(116,96,247,0.9)] transition hover:brightness-110 sm:inline-flex"
              >
                {t("landing.nav.login")}
              </Link>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-white/70 transition hover:bg-white/[0.06] lg:hidden"
                aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X size={17} /> : <Menu size={17} />}
              </button>
            </div>
          </div>

          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="h-px w-full bg-white/[0.08]" />
          </div>

          {menuOpen && (
            <div className="relative z-30 mx-5 mt-3 rounded-2xl border border-white/10 bg-night-900/95 p-3 backdrop-blur-xl lg:hidden">
              {NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-3 py-2.5 text-[13px] font-medium text-white/70 hover:bg-white/[0.06] hover:text-white"
                >
                  {t(item.key)}
                </a>
              ))}
              <Link
                to="/login"
                className="mt-1 block rounded-xl bg-gradient-to-r from-[#7aa2ff] to-iris-500 px-3 py-2.5 text-center text-[13px] font-semibold text-white sm:hidden"
              >
                Entrar
              </Link>
            </div>
          )}
        </header>

        {/* Hero content */}
        <div className="relative z-20 mx-auto w-full max-w-[1240px] overflow-hidden px-5 pb-24 pt-10 sm:px-8 lg:pb-28 lg:pt-14">
          <div className="grid items-center gap-4 lg:grid-cols-[1.08fr_0.92fr] lg:gap-8">
            <div className="relative z-20">
              <h1 className="text-[clamp(38px,5vw,74px)] font-bold leading-[0.98] tracking-[-0.04em] text-white">
                {t("landing.hero.title1")}
                <span className="bg-gradient-to-r from-aqua-300 via-[#6f8bff] to-iris-400 bg-clip-text text-transparent">
                  {t("landing.hero.titleAccent")}
                </span>
                <br />
                {t("landing.hero.title2")}
              </h1>

              <div className="mt-8 flex items-start gap-5 sm:items-center sm:gap-7">
                <p className="max-w-[370px] text-[13px] leading-[1.8] text-white/45 sm:text-[14px]">
                  {t("landing.hero.subtitle")}
                </p>
                <Link
                  to="/register"
                  aria-label={t("landing.hero.cta")}
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-aqua-300 via-[#6f8bff] to-iris-500 text-white shadow-[0_20px_44px_-16px_rgba(116,96,247,0.95)] transition duration-300 hover:scale-105 sm:h-[68px] sm:w-[68px]"
                >
                  <ArrowUpRight size={22} />
                </Link>
              </div>
            </div>

            <HeroVisual />
          </div>
        </div>
      </section>

      {/* --------------------- DEVICE FRAME + TASK CARDS --------------------- */}
      <section id="produto" className="relative">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="-mt-[58px] rounded-[30px] border-[5px] border-white/15 p-3 shadow-[0_40px_80px_-60px_rgba(24,29,85,0.6)] sm:-mt-[66px] sm:p-5">
            <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:pb-0">
              {TASK_CARDS_BASE.map((card) => (
                <TaskPreviewCard key={card.titleKey} card={card} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ STATS ------------------------------ */}
      <section id="funcionalidades" className="pb-20 pt-20 sm:pb-24 sm:pt-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div data-reveal>
              <StatsCard />
            </div>
            <div data-reveal data-delay="1">
              <h2 className="text-[clamp(32px,3.6vw,48px)] font-bold leading-[1.05] tracking-[-0.04em] text-slateink-900">
                {t("landing.stats.title1")}
                <br />{t("landing.stats.title2")}
              </h2>
              <p className="mt-5 max-w-[430px] text-[13.5px] leading-[1.85] text-slateink-500">
                {t("landing.stats.body")}
              </p>
              <CircleArrow to="/app/reports" label={t("landing.stats.cta")} />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------- CALENDAR ---------------------------- */}
      <section id="calendario" className="pb-24 sm:pb-28">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div data-reveal>
              <h2 className="text-[clamp(32px,3.6vw,48px)] font-bold leading-[1.05] tracking-[-0.04em] text-slateink-900">
                {t("landing.calendar.title1")}
                <br />
                {t("landing.calendar.title2")}
              </h2>
              <p className="mt-5 max-w-[430px] text-[13.5px] leading-[1.85] text-slateink-500">
                {t("landing.calendar.body")}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Google Calendar", "Apple Calendar", "Outlook", "ICS pessoal"].map((x) => (
                  <span key={x} className="rounded-full bg-paper-100 px-3 py-1 text-[11px] font-medium text-slateink-600">{x}</span>
                ))}
              </div>
              <CircleArrow to="/app/calendar" label={t("landing.calendar.cta")} />
            </div>
            <div data-reveal data-delay="1">
              <CalendarCard />
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------- NEW FEATURES --------------------------- */}
      <section className="pb-20 pt-4 sm:pb-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div data-reveal className="max-w-[620px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-iris-500">Novas funcionalidades</p>
            <h2 className="mt-3 text-[clamp(30px,3.4vw,46px)] font-bold leading-[1.06] tracking-[-0.04em] text-slateink-900">
              Mais do que tarefas.
              <br />Reuniões e insights no mesmo lugar.
            </h2>
            <p className="mt-4 text-[13.5px] leading-[1.85] text-slateink-500">
              Registe anotações de reuniões e transforme-as em relatórios e métricas. Crie salas de reunião e partilhe um link — qualquer pessoa entra sem login.
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2 items-start">
            <div data-reveal className="self-start h-fit rounded-[28px] border border-paper-200 bg-white p-6 sm:p-7 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-iris-50 text-iris-600">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
              </div>
              <h3 className="mt-5 text-[20px] font-semibold tracking-[-0.02em] text-slateink-900">Anotações → Relatórios</h3>
              <p className="mt-2 text-[13px] leading-[1.8] text-slateink-500">
                Escreva ou importe anotações de reuniões. O WORK+ extrai itens de ação, datas, pessoas e métricas, e gera um relatório pronto para exportar.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Resumo automático", "Itens de ação", "Exportar CSV", "Exportar PDF"].map((x) => (
                  <span key={x} className="rounded-full bg-paper-100 px-3 py-1 text-[11px] font-medium text-slateink-600">{x}</span>
                ))}
              </div>
              <div className="mt-6">
                <CircleArrow to="/app/notes" label="Ver anotações" />
              </div>
            </div>

            <div data-reveal data-delay="1" className="rounded-[28px] border border-paper-200 bg-gradient-to-br from-[#101a34] to-[#1a2a55] p-6 sm:p-7 text-white shadow-[0_18px_40px_rgba(15,23,42,0.16)]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m22 8-6 4 6 4V8Z"/><rect width="14" height="12" x="2" y="6" rx="2" ry="2"/></svg>
              </div>
              <h3 className="mt-5 text-[20px] font-semibold tracking-[-0.02em]">Sala de reuniões</h3>
              <p className="mt-2 text-[13px] leading-[1.8] text-white/70">
                Crie uma reunião e partilhe o link. Quem recebe entra pelo navegador, sem login.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Link partilhável", "Sem login", "Plano grátis: até 4 pessoas"].map((x) => (
                  <span key={x} className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-white/80">{x}</span>
                ))}
              </div>

              <form onSubmit={createQuickMeeting} className="mt-5 flex flex-col gap-2.5 rounded-2xl bg-white/[0.06] border border-white/10 p-4">
                <div className="text-[12px] font-medium text-white/85">Criar reunião grátis (sem login)</div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input value={quickMeetingTitle} onChange={(e)=>setQuickMeetingTitle(e.target.value)} placeholder="Título da reunião" className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-white/25" />
                  <input value={quickMeetingName} onChange={(e)=>setQuickMeetingName(e.target.value)} placeholder="O seu nome (opcional)" className="w-full rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-[13px] text-white placeholder:text-white/30 outline-none focus:border-white/25" />
                </div>
                <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[12px] font-semibold text-[#101a34] transition hover:bg-white/90">
                  Criar reunião e entrar <ArrowRight size={14} />
                </button>
                <p className="text-[10.5px] text-white/45">Sem conta: recursos reduzidos. Crie conta para acesso completo.</p>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------- TESTIMONIALS --------------------------- */}
      <section id="opinioes" className="bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:items-center lg:gap-12">
            <div data-reveal>
              <h2 className="text-[clamp(32px,3.5vw,50px)] font-bold leading-[1.05] tracking-[-0.04em] text-slateink-900">
                <span className="bg-gradient-to-r from-aqua-400 via-[#5f8bfb] to-iris-500 bg-clip-text text-transparent">
                  {t("landing.testimonials.titleAccent")}
                </span>
                <br />
                {t("landing.testimonials.title2")}
              </h2>
              <p className="mt-5 max-w-[300px] text-[12.5px] leading-[1.8] text-slateink-400">
                {t("landing.testimonials.body")}
              </p>

              <div className="mt-8 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => scrollQuotes(-1)}
                  className="grid h-10 w-10 place-items-center rounded-full border border-paper-300 text-slateink-400 transition hover:border-iris-300 hover:text-iris-500"
                  aria-label={t("landing.testimonials.prev")}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollQuotes(1)}
                  className="grid h-10 w-10 place-items-center rounded-full bg-iris-500 text-white shadow-iris transition hover:bg-iris-600"
                  aria-label={t("landing.testimonials.next")}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div
              ref={scroller}
              className="no-scrollbar -mx-5 flex min-w-0 snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0"
            >
              {QUOTES_BASE.map((quote, i) => (
                <QuoteCard key={i} quote={quote} index={i} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ CTA ------------------------------ */}
      <section className="bg-white pb-20 sm:pb-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="relative overflow-hidden rounded-[30px] bg-night-800 px-6 py-14 text-center sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute left-1/2 top-[-40%] h-[360px] w-[640px] -translate-x-1/2 rounded-full bg-iris-600/35 blur-[120px]" />

            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                <ShieldCheck size={12} className="text-mint-400" /> {t("landing.cta.badge")}
              </span>
              <h2 className="mx-auto mt-5 max-w-[620px] text-[clamp(28px,3.6vw,44px)] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
                {t("landing.cta.title")}
              </h2>
              <p className="mx-auto mt-4 max-w-[460px] text-[13px] leading-relaxed text-white/45">
                {t("landing.cta.body")}
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  to="/register"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#7aa2ff] to-iris-500 px-6 text-[13px] font-semibold text-white shadow-iris transition hover:brightness-110"
                >
                  {t("landing.cta.primary")} <ArrowRight size={15} />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/12 px-6 text-[13px] font-semibold text-white/75 transition hover:bg-white/[0.06] hover:text-white"
                >
                  {t("landing.cta.secondary")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------- FOOTER ----------------------------- */}
      <footer className="border-t border-paper-200 bg-paper-50 pb-10 pt-14">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Link to="/" aria-label="WORK+ início" className="inline-flex">
                <WorkPlusLogo size="md" tone="onLight" showTagline />
              </Link>
              <p className="mt-4 max-w-[280px] text-[12px] leading-[1.8] text-slateink-400">
                {t("landing.footer.tagline")}
              </p>
            </div>

            {[
              {
                title: t("landing.footer.product"),
                links: [
                  { label: t("landing.footer.overview"), to: "/" },
                  { label: t("landing.footer.features"), to: "/#funcionalidades" },
                  { label: t("landing.footer.reports"), to: "/app/reports" },
                ],
              },
              {
                title: t("landing.footer.account"),
                links: [
                  { label: t("landing.footer.login"), to: "/login" },
                  { label: t("landing.footer.registerPersonal"), to: "/register" },
                  { label: t("landing.footer.registerBusiness"), to: "/register/business" },
                ],
              },
              {
                title: t("landing.footer.platform"),
                links: [
                  { label: t("landing.footer.dashboard"), to: "/app/dashboard" },
                  { label: t("landing.footer.projects"), to: "/app/projects" },
                  { label: t("landing.footer.team"), to: "/app/members" },
                ],
              },
            ].map((col) => (
              <div key={col.title}>
                <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slateink-400">
                  {col.title}
                </div>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to} className="text-[12.5px] text-slateink-500 transition hover:text-slateink-900">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-paper-200 pt-6 sm:flex-row">
            <p className="text-[11px] text-slateink-400">
              © {new Date().getFullYear()} WORK+ · {t("landing.footer.rights")}
            </p>
            <div className="flex items-center gap-2 text-[9.5px] font-semibold uppercase tracking-[0.22em] text-slateink-300">
              Plane · Collaborate · Achieve
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

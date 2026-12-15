import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useEffect, useId, type ComponentType, type ReactNode } from "react";
import { X } from "lucide-react";
import { usePrefs } from "../stores/prefs";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const STATUS_LABELS = {
  pt: { BACKLOG: "Backlog", ASSIGNED: "Atribuída", TODO: "Aberta", IN_PROGRESS: "Em andamento", IN_REVIEW: "Em revisão", DONE: "Concluída", ARCHIVED: "Arquivada", OVERDUE: "Atrasada" },
  en: { BACKLOG: "Backlog", ASSIGNED: "Assigned", TODO: "Open", IN_PROGRESS: "In progress", IN_REVIEW: "In review", DONE: "Completed", ARCHIVED: "Archived", OVERDUE: "Overdue" },
} as const;

const PRIORITY_LABELS = {
  pt: { LOW: "Baixa", MEDIUM: "Média", HIGH: "Alta", URGENT: "Urgente" },
  en: { LOW: "Low", MEDIUM: "Medium", HIGH: "High", URGENT: "Urgent" },
} as const;

export function statusLabel(status: string, lang: "pt" | "en") {
  return (STATUS_LABELS[lang] as Record<string, string>)[status] ?? status;
}
export function priorityLabel(priority: string, lang: "pt" | "en") {
  return (PRIORITY_LABELS[lang] as Record<string, string>)[priority] ?? priority;
}

export function Card({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("card", className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionHeading({
  title,
  hint,
  action,
  icon: Icon,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  icon?: ComponentType<{ size?: number | string; className?: string }>;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-white">
          {Icon && <Icon size={16} className="text-brand-300" />}
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-xs text-white/45">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export type Tone = "neutral" | "blue" | "green" | "amber" | "red" | "violet" | "cyan";

const badgeTones: Record<Tone, string> = {
  neutral: "border-white/10 bg-white/[0.05] text-white/65",
  blue: "border-brand-400/25 bg-brand-500/15 text-brand-200",
  green: "border-mint-400/25 bg-mint-500/15 text-mint-300",
  amber: "border-amber-400/25 bg-amber-500/15 text-amber-200",
  red: "border-rose-400/25 bg-rose-500/15 text-rose-200",
  violet: "border-violet-400/25 bg-violet-500/15 text-violet-200",
  cyan: "border-cyan-400/25 bg-cyan-500/15 text-cyan-200",
};

export function Badge({
  children,
  tone = "neutral",
  className,
  dot,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span className={cn("badge", badgeTones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const STATUS_TONE: Record<string, Tone> = {
  BACKLOG: "neutral",
  ASSIGNED: "violet",
  TODO: "blue",
  IN_PROGRESS: "amber",
  IN_REVIEW: "violet",
  DONE: "green",
  ARCHIVED: "neutral",
  OVERDUE: "red",
};

export const PRIORITY_TONE: Record<string, Tone> = {
  LOW: "neutral",
  MEDIUM: "blue",
  HIGH: "amber",
  URGENT: "red",
};

export function StatusPill({ status }: { status: string }) {
  const lang = usePrefs((s) => s.lang);
  const tone = STATUS_TONE[status] ?? ("neutral" as Tone);
  return (
    <Badge tone={tone} dot>
      {statusLabel(status, lang)}
    </Badge>
  );
}

export function PriorityPill({ priority }: { priority: string }) {
  const lang = usePrefs((s) => s.lang);
  const tone = PRIORITY_TONE[priority] ?? ("neutral" as Tone);
  return <Badge tone={tone}>{priorityLabel(priority, lang)}</Badge>;
}

const avatarPalette = [
  "from-brand-400 to-brand-600",
  "from-mint-400 to-emerald-600",
  "from-violet-400 to-purple-600",
  "from-amber-400 to-orange-600",
  "from-rose-400 to-pink-600",
  "from-cyan-400 to-sky-600",
];

const avatarSizes = {
  xs: "h-6 w-6 text-[9px]",
  sm: "h-8 w-8 text-[10px]",
  md: "h-10 w-10 text-xs",
  lg: "h-12 w-12 text-sm",
  xl: "h-16 w-16 text-lg",
};

export function Avatar({
  name,
  size = "md",
  className,
  ring = false,
}: {
  name: string;
  size?: keyof typeof avatarSizes;
  className?: string;
  ring?: boolean;
}) {
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("") || "U";
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash + name.charCodeAt(i)) % avatarPalette.length;
  return (
    <span
      title={name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white",
        avatarPalette[hash],
        avatarSizes[size],
        ring && "ring-2 ring-ink-900",
        className,
      )}
    >
      {initials}
    </span>
  );
}

const progressTones: Record<string, string> = {
  blue: "from-brand-400 to-brand-600",
  green: "from-mint-400 to-mint-600",
  amber: "from-amber-400 to-orange-500",
  red: "from-rose-400 to-red-500",
  violet: "from-violet-400 to-purple-500",
};

export function Progress({
  value,
  tone = "blue",
  className,
}: {
  value: number;
  tone?: keyof typeof progressTones;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-white/[0.08]", className)}>
      <div
        className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700", progressTones[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

const donutColors: Record<string, [string, string]> = {
  blue: ["#7aa5ff", "#2f6bff"],
  green: ["#8bf59a", "#22a941"],
  amber: ["#fcd34d", "#f59e0b"],
  violet: ["#c4b5fd", "#8b5cf6"],
};

export function Donut({
  value,
  size = 168,
  stroke = 14,
  tone = "blue",
  label,
  sublabel,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  tone?: keyof typeof donutColors;
  label?: ReactNode;
  sublabel?: ReactNode;
  children?: ReactNode;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const [from, to] = donutColors[tone] ?? ["#7aa5ff", "#2f6bff"];

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={`donut-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#donut-${uid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(clamped / 100) * circumference} ${circumference}`}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children ?? (
          <>
            <span className="text-3xl font-semibold tracking-tight text-white">{label ?? `${clamped}%`}</span>
            {sublabel && <span className="mt-0.5 text-[11px] text-white/45">{sublabel}</span>}
          </>
        )}
      </div>
    </div>
  );
}

export function Sparkline({
  data,
  tone = "blue",
  height = 56,
  className,
  filled = true,
}: {
  data: number[];
  tone?: "blue" | "green" | "amber";
  height?: number;
  className?: string;
  filled?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const colors = { blue: "#5b8cff", green: "#4ade5f", amber: "#fbbf24" };
  const color = colors[tone];
  const width = 140;
  const safe = data.length > 1 ? data : [0, 0];
  const max = Math.max(...safe);
  const min = Math.min(...safe);
  const range = max - min || 1;
  const points = safe.map((v, i) => {
    const x = (i / (safe.length - 1)) * width;
    const y = height - 4 - ((v - min) / range) * (height - 10);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = points.join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={cn("w-full", className)} style={{ height }}>
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.35" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {filled && <polygon points={`0,${height} ${line} ${width},${height}`} fill={`url(#spark-${uid})`} />}
      <polyline points={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={width} cy={points[points.length - 1]?.split(",")[1]} r="2.5" fill={color} />
    </svg>
  );
}

export function Bars({
  items,
  height = 120,
  className,
}: {
  items: { label: string; value: number; tone?: "blue" | "green" | "violet" | "amber" }[];
  height?: number;
  className?: string;
}) {
  const max = Math.max(...items.map((i) => i.value), 1);
  const tones = {
    blue: "from-brand-400 to-brand-600",
    green: "from-mint-400 to-mint-600",
    violet: "from-violet-400 to-purple-600",
    amber: "from-amber-300 to-orange-500",
  };
  return (
    <div className={cn("flex items-end gap-2.5", className)} style={{ height }}>
      {items.map((item, index) => (
        <div key={`${item.label}-${index}`} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
          <div className="relative flex w-full flex-1 items-end justify-center">
            <div
              className={cn(
                "w-full max-w-[26px] rounded-t-md bg-gradient-to-t opacity-90 transition-all duration-500 group-hover:opacity-100",
                tones[item.tone ?? "blue"],
              )}
              style={{ height: `${Math.max(6, (item.value / max) * 100)}%` }}
              title={`${item.label}: ${item.value}`}
            />
          </div>
          <span className="text-[10px] font-medium text-white/35">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export function StatCard({
  label,
  value,
  note,
  icon: Icon,
  accent = false,
  className,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  icon?: ComponentType<{ size?: number | string; className?: string }>;
  accent?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 shadow-card",
        accent
          ? "border-brand-400/30 bg-gradient-to-br from-brand-500 to-brand-700 text-white"
          : "border-white/[0.07] bg-[var(--surface)]",
        className,
      )}
    >
      {accent && (
        <>
          <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-mint-400/30 blur-2xl" />
        </>
      )}
      <div className="relative flex items-start justify-between gap-3">
        <span className={cn("text-[12.5px] font-medium", accent ? "text-white/80" : "text-white/50")}>{label}</span>
        {Icon && (
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg",
              accent ? "bg-white/15 text-white" : "bg-white/[0.05] text-white/45",
            )}
          >
            <Icon size={15} />
          </span>
        )}
      </div>
      <div className="relative mt-4 text-[32px] font-semibold leading-none tracking-tight">{value}</div>
      {note && <div className={cn("relative mt-2.5 text-[11.5px]", accent ? "text-white/70" : "text-white/40")}>{note}</div>}
    </div>
  );
}

export function PageHeader({
  kicker,
  title,
  subtitle,
  actions,
}: {
  kicker?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {kicker && <div className="kicker mb-2">{kicker}</div>}
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-white/50">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: ComponentType<{ size?: number | string; className?: string }>;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/40">
          <Icon size={20} />
        </div>
      )}
      <h3 className="text-sm font-semibold text-white/85">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-white/45">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto p-0 sm:items-start sm:p-6">
      <div className="fixed inset-0 bg-ink-950/80 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative my-0 flex w-full max-h-[calc(100dvh-1rem)] flex-col overflow-hidden animate-rise rounded-t-3xl border border-white/10 bg-[var(--surface-2)] shadow-glow sm:my-6 sm:max-h-[calc(100dvh-3rem)] sm:rounded-3xl",
          wide ? "max-w-2xl" : "max-w-md",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-white">{title}</h2>
            {description && <p className="mt-1 text-[13px] text-white/45">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/40 transition hover:bg-white/[0.06] hover:text-white"
            aria-label="Fechar"
          >
            <X size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.06] px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

export function IconTile({
  icon: Icon,
  tone = "blue",
  className,
}: {
  icon: ComponentType<{ size?: number | string; className?: string }>;
  tone?: Tone;
  className?: string;
}) {
  const tones: Record<Tone, string> = {
    neutral: "bg-white/[0.05] text-white/60",
    blue: "bg-brand-500/15 text-brand-300",
    green: "bg-mint-500/15 text-mint-300",
    amber: "bg-amber-500/15 text-amber-300",
    red: "bg-rose-500/15 text-rose-300",
    violet: "bg-violet-500/15 text-violet-300",
    cyan: "bg-cyan-500/15 text-cyan-300",
  };
  return (
    <span className={cn("inline-flex h-10 w-10 items-center justify-center rounded-xl", tones[tone], className)}>
      <Icon size={18} />
    </span>
  );
}

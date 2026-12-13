import { cn } from "./ui";

type Size = "xs" | "sm" | "md" | "lg" | "xl";

const compactHeights: Record<Size, number> = { xs: 18, sm: 24, md: 30, lg: 40, xl: 52 };
const fullHeights: Record<Size, number> = { xs: 28, sm: 40, md: 52, lg: 68, xl: 84 };

const compact = {
  onDark: "/brand/workplus-logo-compact-light.png",
  onLight: "/brand/workplus-logo-compact.png",
} as const;

const full = {
  onDark: "/brand/workplus-logo-light.png",
  onLight: "/brand/workplus-logo.png",
} as const;

export function WorkPlusLogo({
  size = "md",
  showTagline = false,
  markOnly = false,
  tone = "onDark",
  className,
  alt = "WORK+",
}: {
  size?: Size;
  showTagline?: boolean;
  markOnly?: boolean;
  tone?: "onDark" | "onLight";
  className?: string;
  alt?: string;
}) {
  if (markOnly) {
    const h = compactHeights[size] * 1.35;
    return (
      <img
        src="/brand/workplus-mark.png"
        alt={alt}
        height={h}
        style={{ height: h, width: "auto" }}
        className={cn("select-none", className)}
        draggable={false}
      />
    );
  }

  const height = showTagline ? fullHeights[size] : compactHeights[size];

  return (
    <img
      src={showTagline ? full[tone] : compact[tone]}
      alt={alt}
      height={height}
      style={{ height, width: "auto" }}
      className={cn("select-none", className)}
      draggable={false}
    />
  );
}

export function WorkPlusMark({ className, tone = "onDark" }: { className?: string; tone?: "onDark" | "onLight" }) {
  return <WorkPlusLogo markOnly size="md" tone={tone} className={className} />;
}

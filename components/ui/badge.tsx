import * as React from "react";
import { BadgeCheck, ShieldCheck, Star, CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type BadgeTone =
  | "default"
  | "secondary"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "outline";

const tones: Record<BadgeTone, string> = {
  default: "bg-primary/15 text-primary border-primary/30",
  secondary: "bg-secondary text-secondary-foreground border-transparent",
  success: "bg-success/15 text-success border-success/30",
  warning: "bg-warning/15 text-warning border-warning/40",
  danger: "bg-destructive/15 text-destructive border-destructive/30",
  info: "bg-[#1976d2]/15 text-[#42a5f5] dark:text-[#64b5f6] border-[#1976d2]/30",
  outline: "border-border text-muted-foreground",
};

/** Opaque variants for badges rendered on top of photos/screenshots. */
const solidTones: Record<BadgeTone, string> = {
  default: "bg-primary text-primary-foreground border-transparent",
  secondary: "bg-neutral-700 text-white border-transparent",
  success: "bg-success text-white border-transparent",
  warning: "bg-warning text-white border-transparent",
  danger: "bg-destructive text-white border-transparent",
  info: "bg-[#1976d2] text-white border-transparent",
  outline: "bg-neutral-700/90 text-white border-transparent",
};

export function Badge({
  tone = "secondary",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Channel/status badge for ROM cards & pages. */
export function ChannelBadge({
  channel,
  solid,
}: {
  channel: string;
  /** Use the opaque on-image variant (for overlays on cover art). */
  solid?: boolean;
}) {
  const map: Record<string, { tone: BadgeTone; label: string }> = {
    STABLE: { tone: "success", label: "Stable" },
    BETA: { tone: "info", label: "Beta" },
    UNOFFICIAL: { tone: "warning", label: "Unofficial" },
    EXPERIMENTAL: { tone: "warning", label: "Experimental" },
    DISCONTINUED: { tone: "danger", label: "Discontinued" },
  };
  const cfg = map[channel] ?? { tone: "secondary" as BadgeTone, label: channel };
  return <SolidBadge tone={cfg.tone} solid={solid}>{cfg.label}</SolidBadge>;
}

export function VerifiedBadge({ solid }: { solid?: boolean }) {
  return (
    <SolidBadge tone="info" solid={solid}>
      <BadgeCheck className="size-3.5" /> Verified
    </SolidBadge>
  );
}

export function FeaturedBadge({ solid }: { solid?: boolean }) {
  return (
    <SolidBadge tone="warning" solid={solid}>
      <Star className="size-3.5" /> Featured
    </SolidBadge>
  );
}

function SolidBadge({
  tone,
  solid,
  children,
}: {
  tone: BadgeTone;
  solid?: boolean;
  children?: React.ReactNode;
}) {
  if (!solid) return <Badge tone={tone}>{children}</Badge>;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium shadow-md",
        solidTones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function MaintainerBadgeChip({ badge }: { badge: string }) {
  const map: Record<string, { tone: BadgeTone; label: string }> = {
    COMMUNITY_MAINTAINER: { tone: "outline", label: "Community Maintainer" },
    VERIFIED_MAINTAINER: { tone: "info", label: "Verified Maintainer" },
    OFFICIAL_PROJECT: { tone: "success", label: "Official Project" },
    UNOFFICIAL_BUILD: { tone: "warning", label: "Unofficial Build" },
  };
  const cfg = map[badge] ?? { tone: "outline" as BadgeTone, label: badge };
  return (
    <Badge tone={cfg.tone}>
      {badge !== "COMMUNITY_MAINTAINER" && (
        <ShieldCheck className="size-3.5" aria-hidden />
      )}
      {cfg.label}
    </Badge>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  const map: Record<string, BadgeTone> = {
    LOW: "outline",
    MEDIUM: "warning",
    HIGH: "danger",
    CRITICAL: "danger",
  };
  return <Badge tone={map[severity] ?? "secondary"}>{severity}</Badge>;
}

export function Alert({
  tone = "warning",
  title,
  children,
  className,
  icon,
}: {
  tone?: "warning" | "danger" | "info" | "success";
  title?: string;
  children: React.ReactNode;
  className?: string;
  icon?: React.ReactNode;
}) {
  const styles = {
    warning:
      "border-warning/40 bg-warning/10 [&_svg.lucide]:text-warning",
    danger:
      "border-destructive/40 bg-destructive/10 [&_svg.lucide]:text-destructive",
    info: "border-[#1976d2]/40 bg-[#1976d2]/10 [&_svg.lucide]:text-[#42a5f5]",
    success: "border-success/40 bg-success/10 [&_svg.lucide]:text-success",
  };
  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      className={cn(
        "flex gap-3 rounded-lg border p-4 text-sm [&>*]:mt-0.5",
        styles[tone],
        className,
      )}
    >
      {icon ?? (tone === "danger" ? <CircleAlert /> : null)}
      <div>
        {title && <p className="font-semibold mb-1">{title}</p>}
        <div className="[&_a]:text-primary [&_a]:underline">{children}</div>
      </div>
    </div>
  );
}

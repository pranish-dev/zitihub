import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "Not provided";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function truncate(text: string, length = 120): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length - 1).trimEnd()}…`;
}

export const ROM_TYPE_LABELS: Record<string, string> = {
  AOSP: "AOSP",
  LINEAGE_BASED: "LineageOS-based",
  PIXEL_BASED: "Pixel-based",
  HYPEROS_BASED: "HyperOS-based",
  ONEUI_BASED: "OneUI-based",
  OTHER: "Other",
};

export const CHANNEL_LABELS: Record<string, string> = {
  STABLE: "Stable",
  BETA: "Beta",
  UNOFFICIAL: "Unofficial",
  EXPERIMENTAL: "Experimental",
  DISCONTINUED: "Discontinued",
};

export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  PUBLISHED: "Published",
  REJECTED: "Rejected",
};

export const SEVERITY_LABELS: Record<string, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const BADGE_LABELS: Record<string, string> = {
  COMMUNITY_MAINTAINER: "Community Maintainer",
  VERIFIED_MAINTAINER: "Verified Maintainer",
  OFFICIAL_PROJECT: "Official Project",
  UNOFFICIAL_BUILD: "Unofficial Build",
};

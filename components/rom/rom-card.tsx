import Link from "next/link";
import { Download, Clock, UserRound, ImageIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  Badge,
  ChannelBadge,
  FeaturedBadge,
  VerifiedBadge,
} from "@/components/ui/badge";
import type { RomCardData } from "@/server/queries";
import { formatDate, formatNumber, truncate, ROM_TYPE_LABELS } from "@/lib/utils";

export function RomLogo({
  name,
  logoUrl,
  size = 48,
}: {
  name: string;
  logoUrl?: string | null;
  size?: number;
}) {
  if (logoUrl) {
    return (
      <span
        className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- external maintainer-hosted URLs */}
        <img
          src={logoUrl}
          alt={`${name} logo`}
          width={size}
          height={size}
          loading="lazy"
          className="object-contain"
        />
      </span>
    );
  }
  return (
    <span
      className="inline-flex shrink-0 select-none items-center justify-center rounded-lg border bg-primary/15 font-bold text-primary"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      aria-hidden
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/**
 * Post-style ROM card: large cover image on top, identity row, label pills,
 * and a meta strip.
 */
export function RomCard({ rom }: { rom: RomCardData }) {
  const cover = rom.logoUrl ?? rom.screenshots[0]?.url ?? null;

  return (
    <Card className="fade-up group relative flex h-full flex-col overflow-hidden transition-[border-color,transform] hover:-translate-y-0.5 hover:border-primary/50">
      {/* Cover */}
      <Link
        href={`/roms/${rom.slug}`}
        className="relative block aspect-video overflow-hidden bg-muted"
        aria-label={`Open ${rom.name}`}
        tabIndex={-1}
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- external maintainer-hosted URLs
          <img
            src={cover}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            aria-hidden
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/25 via-primary/10 to-transparent"
          >
            <ImageIcon className="size-8 text-primary/50" />
          </div>
        )}

        {/* Floating status pills over the image — opaque so they stay
            readable on top of any screenshot */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <ChannelBadge channel={rom.channel} solid />
          {rom.isVerified && <VerifiedBadge solid />}
          {rom.isFeatured && <FeaturedBadge solid />}
        </div>

        {/* Android chip */}
        {rom.androidVersion && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-xs font-semibold text-white shadow-md backdrop-blur">
            Android {rom.androidVersion}
          </span>
        )}
      </Link>

      {/* Identity */}
      <div className="flex min-w-0 items-start gap-3 p-4 pb-2">
        <RomLogo name={rom.name} logoUrl={rom.logoUrl} size={44} />
        <div className="min-w-0">
          <h3 className="truncate font-semibold leading-tight group-hover:text-primary">
            <Link href={`/roms/${rom.slug}`} className="focus-visible:outline-none">
              {rom.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {ROM_TYPE_LABELS[rom.romType] ?? rom.romType}
          </p>
        </div>
      </div>

      <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground line-clamp-2">
        {truncate(rom.shortDescription, 120)}
      </p>

      {/* Meta strip */}
      <div className="mt-auto grid grid-cols-3 gap-x-3 gap-y-1.5 border-t px-4 py-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 truncate">
          <UserRound className="size-3.5 shrink-0" />
          <Link
            href={`/maintainers/${rom.maintainer.username}`}
            className="truncate hover:text-foreground"
          >
            {rom.maintainer.displayName}
          </Link>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-3.5 shrink-0" /> {formatDate(rom.updatedAt)}
        </span>
        <span className="inline-flex items-center justify-end gap-1.5 font-medium text-foreground/80">
          <Download className="size-3.5" /> {formatNumber(rom.downloadCount)}
        </span>
      </div>
    </Card>
  );
}

import Link from "next/link";
import { Download, PackageOpen, UsersRound, Layers } from "lucide-react";
import {
  getSiteStats,
  getFeaturedRoms,
  getRecentlyUpdated,
  getRecentlyAdded,
  getPopularRoms,
  getLatestReleases,
} from "@/server/queries";
import { RomCard } from "@/components/rom/rom-card";
import { Card } from "@/components/ui/card";
import { Badge, ChannelBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { formatDate, formatNumber } from "@/lib/utils";

export default async function HomePage() {
  const [stats, featured, updated, added, popular, releases] = await Promise.all([
    getSiteStats(),
    getFeaturedRoms(3),
    getRecentlyUpdated(6),
    getRecentlyAdded(6),
    getPopularRoms(6),
    getLatestReleases(5),
  ]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_srgb,var(--primary)_18%,transparent),transparent)]"
        />
        <div className="relative mx-auto shell px-4 py-16 text-center sm:py-24">
          <Badge tone="secondary" className="mb-4">
            OnePlus Nord CE 3 5G · codename{" "}
            <code className="ml-1 rounded bg-secondary px-1">ziti</code>
          </Badge>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Custom ROMs for{" "}
            <span className="bg-gradient-to-r from-primary via-[#a78bfa] to-primary bg-clip-text text-transparent">
              OnePlus Nord CE 3 5G
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Discover custom ROMs, releases, screenshots, installation guides, and
            maintainers for the OnePlus Nord CE 3 5G (ziti).
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <ButtonLink href="/roms" size="lg">
              Browse ROMs
            </ButtonLink>
            <ButtonLink href="/register" size="lg" variant="outline">
              Become a Maintainer
            </ButtonLink>
          </div>

          <dl className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: "ROMs", value: stats.roms, icon: Layers },
              { label: "Maintainers", value: stats.maintainers, icon: UsersRound },
              { label: "Releases", value: stats.releases, icon: PackageOpen },
              { label: "Downloads", value: stats.downloads, icon: Download },
            ].map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="fade-up rounded-xl border bg-card p-4 transition-colors hover:border-primary/40"
              >
                <Icon className="mx-auto mb-2 size-5 text-primary" aria-hidden />
                <dd className="text-2xl font-semibold">{formatNumber(value)}</dd>
                <dt className="text-xs text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="mx-auto shell space-y-14 px-4 py-14">
        {featured.length > 0 && (
          <Section title="Featured ROMs" href="/roms">
            <div className="grid gap-4 md:grid-cols-3">
              {featured.map((rom) => (
                <RomCard key={rom.id} rom={rom} />
              ))}
            </div>
          </Section>
        )}

        {updated.length > 0 && (
          <Section title="Recently Updated" href="/roms?sort=updated">
            <RomGrid roms={updated} />
          </Section>
        )}

        {added.length > 0 && (
          <Section title="Recently Added" href="/roms?sort=newest">
            <RomGrid roms={added} />
          </Section>
        )}

        {popular.length > 0 && (
          <Section title="Popular ROMs" href="/roms?sort=downloads">
            <RomGrid roms={popular} />
          </Section>
        )}

        {releases.length > 0 && (
          <Section title="Latest Releases">
            <Card className="divide-y">
              {releases.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/roms/${rel.rom.slug}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 transition-colors hover:bg-secondary/60"
                >
                  <div className="min-w-40 flex-1 font-medium">{rel.rom.name}</div>
                  <Badge tone="secondary">{rel.version}</Badge>
                  <ChannelBadge channel={rel.releaseType === "STABLE" ? "STABLE" : rel.releaseType} />
                  <span className="text-sm text-muted-foreground">
                    Android {rel.androidVersion ?? "?"}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {formatDate(rel.buildDate ?? rel.createdAt)}
                  </span>
                </Link>
              ))}
            </Card>
          </Section>
        )}

        {/* Safety notice */}
        <Card className="border-warning/40 bg-warning/5 p-5">
          <p className="text-sm leading-relaxed">
            <strong>Before you flash:</strong> custom ROM installation can result in
            data loss or device malfunction. Make a complete backup and verify all
            device-specific instructions before proceeding. ZitiHub is an information
            directory only and never hosts ROM files.
          </p>
        </Card>
      </div>
    </div>
  );
}

function Section({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {href && (
          <Link href={href} className="text-sm text-muted-foreground hover:text-primary">
            View all →
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function RomGrid({ roms }: { roms: Awaited<ReturnType<typeof getRecentlyAdded>> }) {
  if (roms.length === 0) {
    return (
      <Card className="p-10 text-center text-muted-foreground">
        Nothing here yet — be the first to publish a ROM for ziti!
      </Card>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {roms.map((rom) => (
        <RomCard key={rom.id} rom={rom} />
      ))}
    </div>
  );
}

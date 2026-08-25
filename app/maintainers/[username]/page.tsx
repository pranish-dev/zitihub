import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Globe, Send, Code2 } from "lucide-react";
import { getMaintainerByUsername } from "@/server/queries";
import { RomCard } from "@/components/rom/rom-card";
import { Card } from "@/components/ui/card";
import { MaintainerBadgeChip } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({
  params,
}: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { username } = await params;
  const maintainer = await getMaintainerByUsername(username);
  if (!maintainer || maintainer.isSuspended) return { title: "Maintainer not found" };
  return {
    title: `${maintainer.displayName} (@${maintainer.username})`,
    description: `ROMs maintained by ${maintainer.displayName} for the OnePlus Nord CE 3 5G (ziti).`,
    alternates: { canonical: `/maintainers/${maintainer.username}` },
  };
}

export default async function MaintainerPage({
  params,
}: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const maintainer = await getMaintainerByUsername(username);
  if (!maintainer || maintainer.isSuspended) notFound();

  const totalDownloads = maintainer.roms.reduce((sum, r) => sum + r.downloadCount, 0);

  return (
    <div className="mx-auto shell px-4 py-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-primary/15 text-2xl font-bold text-primary">
          {maintainer.displayName.slice(0, 1)}
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{maintainer.displayName}</h1>
          <p className="text-sm text-muted-foreground">@{maintainer.username}</p>
          <div className="mt-2">
            <MaintainerBadgeChip badge={maintainer.badge} />
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-4 text-center sm:ml-auto">
          <div>
            <dd className="text-xl font-semibold">{maintainer.roms.length}</dd>
            <dt className="text-xs text-muted-foreground">ROMs</dt>
          </div>
          <div>
            <dd className="text-xl font-semibold">{totalDownloads.toLocaleString()}</dd>
            <dt className="text-xs text-muted-foreground">Downloads</dt>
          </div>
          <div>
            <dd className="text-xl font-semibold">{formatDate(maintainer.createdAt).split(",")[0]}</dd>
            <dt className="text-xs text-muted-foreground">Joined</dt>
          </div>
        </dl>
      </header>

      {(maintainer.website || maintainer.github || maintainer.telegram) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {maintainer.website && (
            <SocialChip
              href={maintainer.website.startsWith("http") ? maintainer.website : `https://${maintainer.website}`}
              icon={<Globe className="size-3.5" />}
              label="Website"
            />
          )}
          {maintainer.github && (
            <SocialChip href={`https://github.com/${maintainer.github}`} icon={<Code2 className="size-3.5" />} label={`@${maintainer.github}`} />
          )}
          {maintainer.telegram && (
            <SocialChip href={`https://t.me/${maintainer.telegram}`} icon={<Send className="size-3.5" />} label={`@${maintainer.telegram}`} />
          )}
        </div>
      )}

      {maintainer.bio && (
        <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">{maintainer.bio}</p>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-semibold">Maintained ROMs</h2>
        {maintainer.roms.length === 0 ? (
          <Card className="p-10 text-center text-sm text-muted-foreground">
            No published ROMs yet.
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {maintainer.roms.map((rom) => (
              <RomCard key={rom.id} rom={rom} />
            ))}
          </div>
        )}
      </section>

      <p className="mt-8 rounded-lg border border-warning/40 bg-warning/10 p-4 text-xs leading-relaxed text-muted-foreground">
        Badges describe the relationship between this account and its projects as
        reviewed by site moderators — they do not imply endorsement by OnePlus or
        by any upstream ROM project.
      </p>
    </div>
  );
}

function SocialChip({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm hover:bg-secondary"
    >
      {icon} {label}
    </a>
  );
}

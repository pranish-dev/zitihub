import Link from "next/link";
import { requireUser } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import {
  Badge,
  ChannelBadge,
} from "@/components/ui/badge";
import { formatDate, formatNumber, STATUS_LABELS } from "@/lib/utils";

export default async function MaintainerHome() {
  const user = await requireUser();

  const [totalRoms, published, drafts, pendingSubs] = await Promise.all([
    db.rom.count({ where: { maintainerId: user.id } }),
    db.rom.count({ where: { maintainerId: user.id, status: "PUBLISHED" } }),
    db.rom.count({
      where: { maintainerId: user.id, status: { in: ["DRAFT", "REJECTED"] } },
    }),
    db.rom.findMany({
      where: { maintainerId: user.id, status: "SUBMITTED" },
      select: { id: true },
    }),
  ]);

  const downloads = await db.rom.aggregate({
    where: { maintainerId: user.id },
    _sum: { downloadCount: true },
  });

  const myRoms = await db.rom.findMany({
    where: { maintainerId: user.id },
    orderBy: { updatedAt: "desc" },
    take: 5,
    select: { id: true, name: true, slug: true, status: true, channel: true, updatedAt: true },
  });

  const stats = [
    { label: "Total ROMs", value: totalRoms },
    { label: "Published", value: published },
    { label: "Drafts / rejected", value: drafts },
    { label: "Pending review", value: pendingSubs.length },
    { label: "Total downloads", value: formatNumber(downloads._sum.downloadCount ?? 0) },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="pb-0">
              <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/maintainer/roms/new">+ Create ROM</ButtonLink>
        <ButtonLink href="/maintainer/roms" variant="outline">Manage ROMs</ButtonLink>
        <ButtonLink href="/maintainer/profile" variant="outline">Edit profile</ButtonLink>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Recent activity</h2>
        {myRoms.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="font-medium">You haven&apos;t created any ROMs yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first listing — it stays a draft until you submit it for review.
            </p>
          </Card>
        ) : (
          <Card className="divide-y">
            {myRoms.map((rom) => (
              <Link
                key={rom.id}
                href={`/maintainer/roms/${rom.id}/edit`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 transition-colors hover:bg-secondary/60"
              >
                <span className="min-w-40 flex-1 truncate text-sm font-medium">{rom.name}</span>
                <Badge tone={statusTone(rom.status)}>{STATUS_LABELS[rom.status]}</Badge>
                <ChannelBadge channel={rom.channel} />
                <span className="text-xs text-muted-foreground">
                  Updated {formatDate(rom.updatedAt)}
                </span>
              </Link>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}

function statusTone(status: string): "success" | "warning" | "info" | "danger" | "outline" {
  switch (status) {
    case "PUBLISHED": return "success";
    case "SUBMITTED": return "info";
    case "APPROVED": return "info";
    case "REJECTED": return "danger";
    default: return "outline";
  }
}

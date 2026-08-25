import Link from "next/link";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge, ChannelBadge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default async function AdminOverview() {
  const [users, maintainers, roms, pending, reports, messages, downloads] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { role: { in: ["MAINTAINER", "ADMIN"] } } }),
    db.rom.count(),
    db.rom.count({ where: { status: "SUBMITTED" } }),
    db.report.count({ where: { status: "OPEN" } }),
    db.contactMessage.count({ where: { isResolved: false } }),
    db.downloadEvent.count(),
  ]);

  const recentRoms = await db.rom.findMany({
    orderBy: { updatedAt: "desc" },
    take: 6,
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      channel: true,
      updatedAt: true,
      maintainer: { select: { displayName: true } },
    },
  });

  const stats = [
    { label: "Users", value: users },
    { label: "Maintainers", value: maintainers },
    { label: "ROMs", value: roms },
    { label: "Pending submissions", value: pending, href: "/admin/roms?status=SUBMITTED", alert: pending > 0 },
    { label: "Open reports", value: reports, href: "/admin/reports", alert: reports > 0 },
    { label: "Messages", value: messages, href: "/admin/messages", alert: messages > 0 },
    { label: "Tracked downloads", value: downloads },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <Card key={s.label} className={`p-4 ${s.alert ? "border-warning/60" : ""}`}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            {s.href ? (
              <Link href={s.href} className="text-2xl font-bold hover:text-primary">
                {s.value}
              </Link>
            ) : (
              <p className="text-2xl font-bold">{s.value}</p>
            )}
          </Card>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Recent ROM activity</h2>
        <Card className="divide-y">
          {recentRoms.map((rom) => (
            <Link
              key={rom.id}
              href={`/admin/roms?q=${rom.slug}`}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 transition-colors hover:bg-secondary/60"
            >
              <span className="min-w-40 flex-1 truncate text-sm font-medium">{rom.name}</span>
              <span className="text-xs text-muted-foreground">by {rom.maintainer.displayName}</span>
              <Badge tone={rom.status === "PUBLISHED" ? "success" : rom.status === "REJECTED" ? "danger" : "outline"}>
                {rom.status}
              </Badge>
              <ChannelBadge channel={rom.channel} />
              <span className="text-xs text-muted-foreground">{formatDate(rom.updatedAt)}</span>
            </Link>
          ))}
        </Card>
      </section>
    </div>
  );
}

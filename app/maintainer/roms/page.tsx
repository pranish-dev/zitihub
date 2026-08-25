import Link from "next/link";
import { requireUser } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge, ChannelBadge, Alert } from "@/components/ui/badge";
import {
  unpublishRomAction,
  deleteRomAction,
  duplicateRomAction,
} from "@/server/actions/roms";
import { SubmitForReviewButton } from "@/components/maintainer/submit-review-button";
import { formatDate, STATUS_LABELS } from "@/lib/utils";

export default async function MyRomsPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const [user, sp] = await Promise.all([requireUser(), searchParams]);

  const roms = await db.rom.findMany({
    where: { maintainerId: user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      slug: true,
      name: true,
      status: true,
      channel: true,
      rejectionReason: true,
      updatedAt: true,
      downloadCount: true,
      _count: { select: { versions: true, screenshots: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">My ROMs ({roms.length})</h2>
        <Link
          href="/maintainer/roms/new"
          className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          + Create ROM
        </Link>
      </div>

      {sp.deleted && (
        <Alert tone="info">ROM deleted.</Alert>
      )}

      {roms.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="font-medium">No ROMs yet</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Create your first listing. You can save it as a draft and submit it
            for review whenever it&apos;s ready.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {roms.map((rom) => (
            <Card key={rom.id} className="p-5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-semibold">{rom.name}</h3>
                    <Badge tone={statusTone(rom.status)}>{STATUS_LABELS[rom.status]}</Badge>
                    <ChannelBadge channel={rom.channel} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Updated {formatDate(rom.updatedAt)} · {rom._count.versions} release(s) ·{" "}
                    {rom._count.screenshots} screenshot(s) ·{" "}
                    {rom.downloadCount.toLocaleString()} downloads
                    {rom.slug && rom.status === "PUBLISHED" && (
                      <>
                        {" · "}
                        <a href={`/roms/${rom.slug}`} className="text-primary hover:underline">
                          view public page
                        </a>
                      </>
                    )}
                  </p>
                  {rom.status === "REJECTED" && rom.rejectionReason && (
                    <p className="mt-2 rounded border border-destructive/40 bg-destructive/10 p-2 text-xs text-destructive">
                      Rejected: {rom.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/maintainer/roms/${rom.id}/edit`}
                    className="rounded-md border px-3 py-1.5 text-sm hover:bg-secondary"
                  >
                    Edit
                  </Link>

                  {(rom.status === "DRAFT" || rom.status === "REJECTED") && (
                    <SubmitForReviewButton romId={rom.id} />
                  )}
                  {(rom.status === "APPROVED" || rom.status === "PUBLISHED") && (
                    <form action={unpublishRomAction}>
                      <input type="hidden" name="romId" value={rom.id} />
                      <button type="submit" className="cursor-pointer rounded-md border px-3 py-1.5 text-sm hover:bg-secondary">
                        Unpublish
                      </button>
                    </form>
                  )}
                  <form action={duplicateRomAction}>
                    <input type="hidden" name="romId" value={rom.id} />
                    <button type="submit" className="cursor-pointer rounded-md border px-3 py-1.5 text-sm hover:bg-secondary">
                      Duplicate
                    </button>
                  </form>
                  <form action={deleteRomAction}>
                    <input type="hidden" name="romId" value={rom.id} />
                    <button type="submit" className="cursor-pointer rounded-md border border-destructive/40 px-3 py-1.5 text-sm text-destructive hover:bg-destructive/10">
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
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

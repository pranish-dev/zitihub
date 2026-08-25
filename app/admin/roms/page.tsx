import Link from "next/link";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { Card } from "@/components/ui/card";
import { Badge, ChannelBadge } from "@/components/ui/badge";
import {
  reviewRomAction,
  publishRomAdminAction,
  unpublishRomAdminAction,
  toggleFeatureRomAction,
  toggleVerifyRomAction,
} from "@/server/actions/admin";
import { formatDate } from "@/lib/utils";

export default async function AdminRomsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; reject?: string }>;
}) {
  const sp = await searchParams;

  const where: Prisma.RomWhereInput = {};
  if (sp.status && ["DRAFT", "SUBMITTED", "APPROVED", "PUBLISHED", "REJECTED"].includes(sp.status)) {
    where.status = sp.status as "DRAFT" | "SUBMITTED" | "APPROVED" | "PUBLISHED" | "REJECTED";
  }
  if (sp.q) {
    where.OR = [
      { name: { contains: sp.q, mode: "insensitive" } },
      { slug: { contains: sp.q, mode: "insensitive" } },
    ];
  }

  const roms = await db.rom.findMany({
    where,
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    take: 60,
    include: {
      maintainer: { select: { displayName: true, username: true } },
      _count: { select: { versions: true } },
    },
  });

  const rejectingId = sp.reject;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        {["SUBMITTED", "PUBLISHED", "APPROVED", "DRAFT", "REJECTED"].map((s) => (
          <Link
            key={s}
            href={`/admin/roms?status=${s}`}
            className={`rounded-md border px-3 py-1.5 text-sm hover:bg-secondary ${
              sp.status === s ? "bg-secondary font-medium" : ""
            }`}
          >
            {s}
          </Link>
        ))}
        <Link href="/admin/roms" className="rounded-md border px-3 py-1.5 text-sm hover:bg-secondary">
          All
        </Link>
      </div>

      {roms.length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No ROMs match this filter.
        </Card>
      ) : (
        <div className="space-y-4">
          {roms.map((rom) => (
            <Card key={rom.id} className="p-5">
              <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{rom.name}</h3>
                    <Badge
                      tone={
                        rom.status === "PUBLISHED"
                          ? "success"
                          : rom.status === "SUBMITTED"
                            ? "info"
                            : rom.status === "REJECTED"
                              ? "danger"
                              : "outline"
                      }
                    >
                      {rom.status}
                    </Badge>
                    <ChannelBadge channel={rom.channel} />
                    {rom.isVerified && <Badge tone="info">Verified</Badge>}
                    {rom.isFeatured && <Badge tone="warning">Featured</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    by{" "}
                    <Link href={`/maintainers/${rom.maintainer.username}`} className="hover:text-primary">
                      {rom.maintainer.displayName}
                    </Link>{" "}
                    · {rom._count.versions} release(s) · updated {formatDate(rom.updatedAt)}
                    {rom.slug && (
                      <>
                        {" · "}
                        <a href={`/roms/${rom.slug}`} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                          /roms/{rom.slug}
                        </a>
                      </>
                    )}
                  </p>
                </div>

                {/* Review actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {(rom.status === "SUBMITTED" || rom.status === "DRAFT") && (
                    <form action={reviewRomAction}>
                      <input type="hidden" name="romId" value={rom.id} />
                      <input type="hidden" name="decision" value="approve" />
                      <button type="submit" className="cursor-pointer rounded-md bg-success/90 px-3 py-1.5 text-xs font-medium text-white hover:bg-success">
                        Approve
                      </button>
                    </form>
                  )}
                  {rom.status !== "REJECTED" && (
                    <Link
                      href={`/admin/roms?${new URLSearchParams({ ...(sp.status ? { status: sp.status } : {}), reject: rom.id }).toString()}`}
                      className="rounded-md border border-destructive/40 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10"
                    >
                      Reject…
                    </Link>
                  )}
                  {rom.status === "APPROVED" && (
                    <form action={publishRomAdminAction}>
                      <input type="hidden" name="romId" value={rom.id} />
                      <button type="submit" className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90">
                        Publish
                      </button>
                    </form>
                  )}
                  {rom.status === "PUBLISHED" && (
                    <form action={unpublishRomAdminAction}>
                      <input type="hidden" name="romId" value={rom.id} />
                      <button type="submit" className="cursor-pointer rounded-md border px-3 py-1.5 text-xs hover:bg-secondary">
                        Unpublish
                      </button>
                    </form>
                  )}
                  <form action={toggleFeatureRomAction}>
                    <input type="hidden" name="romId" value={rom.id} />
                    <button type="submit" className="cursor-pointer rounded-md border px-3 py-1.5 text-xs hover:bg-secondary">
                      {rom.isFeatured ? "Unfeature" : "Feature"}
                    </button>
                  </form>
                  <form action={toggleVerifyRomAction}>
                    <input type="hidden" name="romId" value={rom.id} />
                    <button type="submit" className="cursor-pointer rounded-md border px-3 py-1.5 text-xs hover:bg-secondary">
                      {rom.isVerified ? "Unverify" : "Verify"}
                    </button>
                  </form>
                </div>
              </div>

              {rejectingId === rom.id && (
                <form action={reviewRomAction} className="mt-4 space-y-2 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
                  <input type="hidden" name="romId" value={rom.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <label className="block text-sm font-medium">
                    Rejection reason (shown to the maintainer)
                    <textarea
                      name="reason"
                      required
                      minLength={5}
                      maxLength={2000}
                      rows={3}
                      className="mt-1 w-full rounded-md border bg-background p-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="Explain what must be fixed before this listing can be approved…"
                    />
                  </label>
                  <button type="submit" className="cursor-pointer rounded-md bg-destructive px-3 py-1.5 text-xs font-medium text-white hover:bg-destructive/90">
                    Confirm rejection
                  </button>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

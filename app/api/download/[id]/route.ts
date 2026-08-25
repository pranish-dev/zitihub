import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

/**
 * Download click tracker + redirect.
 *
 * The application never hosts ROM binaries — it redirects to the
 * maintainer-provided external URL and records the click.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const link = await db.romDownload.findUnique({
    where: { id },
    select: {
      url: true,
      romId: true,
      rom: { select: { status: true, slug: true } },
    },
  });

  if (!link || link.rom.status !== "PUBLISHED") {
    return NextResponse.redirect(new URL("/404", _request.url));
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const ipHash = ip ? createHash("sha256").update(ip).digest("hex").slice(0, 32) : null;

  await db.$transaction([
    db.downloadEvent.create({
      data: {
        romId: link.romId,
        downloadId: id,
        ipHash,
        userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
      },
    }),
    db.romDownload.update({ where: { id }, data: { clickCount: { increment: 1 } } }),
    db.rom.update({ where: { id: link.romId }, data: { downloadCount: { increment: 1 } } }),
  ]);

  // Only allow http(s) external links
  try {
    const target = new URL(link.url);
    if (!["http:", "https:"].includes(target.protocol)) throw new Error("bad scheme");
    return NextResponse.redirect(target.toString(), { status: 302 });
  } catch {
    return NextResponse.redirect(new URL(`/roms/${link.rom.slug}`, _request.url));
  }
}

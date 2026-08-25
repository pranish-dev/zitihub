"use server";

import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-guards";
import { rateLimit } from "@/lib/rate-limit";
import { reportSchema } from "@/schemas/rom";

export type ReportState = { ok: boolean; error?: string };

export async function submitReportAction(
  _prev: ReportState | undefined,
  formData: FormData,
): Promise<ReportState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`report:${ip}`, 5, 60 * 60 * 1000).ok) {
    return { ok: false, error: "Too many reports submitted. Try again later." };
  }

  const parsed = reportSchema.safeParse({
    romSlug: formData.get("romSlug"),
    reason: formData.get("reason"),
    details: formData.get("details"),
    contactEmail: formData.get("contactEmail"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  let romId: string | null = null;
  if (parsed.data.romSlug) {
    const rom = await db.rom.findUnique({
      where: { slug: parsed.data.romSlug },
      select: { id: true },
    });
    if (!rom) return { ok: false, error: "ROM not found." };
    romId = rom.id;
  }

  const user = await getCurrentUser();

  await db.report.create({
    data: {
      reporterId: user?.id ?? null,
      romId,
      reason: parsed.data.reason,
      details: parsed.data.details,
      contactEmail: parsed.data.contactEmail,
    },
  });

  return { ok: true };
}

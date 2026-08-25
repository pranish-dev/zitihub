"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth-guards";

async function guard() {
  try {
    await requireAdminApi();
    return null;
  } catch {
    return true;
  }
}

async function refreshRomBySlug(romId: string) {
  const rom = await db.rom.findUnique({ where: { id: romId }, select: { slug: true } });
  if (rom?.slug) revalidatePath(`/roms/${rom.slug}`);
}

const cuid = z.string().cuid();

export async function reviewRomAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const romId = String(formData.get("romId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "").slice(0, 2000);
  if (!cuid.safeParse(romId).success) return;

  if (decision === "approve") {
    await db.rom.update({
      where: { id: romId },
      data: { status: "APPROVED", reviewedAt: new Date(), rejectionReason: null },
    });
  } else if (decision === "reject" && reason.length >= 5) {
    await db.rom.update({
      where: { id: romId },
      data: { status: "REJECTED", reviewedAt: new Date(), rejectionReason: reason },
    });
  }

  await refreshRomBySlug(romId);
  revalidatePath("/admin/roms");
  revalidatePath("/maintainer/roms");
}

export async function publishRomAdminAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const romId = String(formData.get("romId") ?? "");
  if (!cuid.safeParse(romId).success) return;
  const rom = await db.rom.findUnique({ where: { id: romId }, select: { status: true } });
  if (!rom || (rom.status !== "APPROVED" && rom.status !== "PUBLISHED")) return;

  await db.$transaction(async (tx) => {
    await tx.rom.update({
      where: { id: romId },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    });
    // Ensure a latest version exists for the release feed
    const latest = await tx.romVersion.findFirst({
      where: { romId },
      orderBy: { createdAt: "desc" },
    });
    if (latest && !latest.isLatest) {
      await tx.romVersion.updateMany({ where: { romId }, data: { isLatest: false } });
      await tx.romVersion.update({ where: { id: latest.id }, data: { isLatest: true } });
    }
  });

  await refreshRomBySlug(romId);
  revalidatePath("/admin/roms");
  revalidatePath("/roms");
  revalidatePath("/");
}

export async function unpublishRomAdminAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const romId = String(formData.get("romId") ?? "");
  if (!cuid.safeParse(romId).success) return;
  await db.rom.update({ where: { id: romId }, data: { status: "APPROVED" } });
  await refreshRomBySlug(romId);
  revalidatePath("/admin/roms");
  revalidatePath("/roms");
}

export async function toggleFeatureRomAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const romId = String(formData.get("romId") ?? "");
  if (!cuid.safeParse(romId).success) return;
  const rom = await db.rom.findUnique({ where: { id: romId }, select: { isFeatured: true } });
  if (!rom) return;
  await db.rom.update({ where: { id: romId }, data: { isFeatured: !rom.isFeatured } });
  await refreshRomBySlug(romId);
  revalidatePath("/admin/roms");
  revalidatePath("/roms");
}

export async function toggleVerifyRomAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const romId = String(formData.get("romId") ?? "");
  if (!cuid.safeParse(romId).success) return;
  const rom = await db.rom.findUnique({ where: { id: romId }, select: { isVerified: true } });
  if (!rom) return;
  await db.rom.update({ where: { id: romId }, data: { isVerified: !rom.isVerified } });
  await refreshRomBySlug(romId);
  revalidatePath("/admin/roms");
}

export async function setUserBadgeAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const userId = String(formData.get("userId") ?? "");
  const badge = z
    .enum([
      "COMMUNITY_MAINTAINER",
      "VERIFIED_MAINTAINER",
      "OFFICIAL_PROJECT",
      "UNOFFICIAL_BUILD",
    ])
    .safeParse(formData.get("badge"));
  if (!cuid.safeParse(userId).success || !badge.success) return;
  await db.user.update({ where: { id: userId }, data: { badge: badge.data } });
  const u = await db.user.findUnique({ where: { id: userId }, select: { username: true } });
  if (u) revalidatePath(`/maintainers/${u.username}`);
  revalidatePath("/admin/users");
}

export async function setUserRoleAction(formData: FormData): Promise<void> {
  const admin = await requireAdminApi().catch(() => null);
  if (!admin) return;
  const userId = String(formData.get("userId") ?? "");
  const role = z.enum(["USER", "MAINTAINER"]).safeParse(formData.get("role"));
  if (!cuid.safeParse(userId).success || !role.success) return;
  // Never let an admin change their own role — prevents accidental lockout.
  if (userId === admin.id) return;
  await db.user.update({ where: { id: userId }, data: { role: role.data } });
  const u = await db.user.findUnique({ where: { id: userId }, select: { username: true } });
  if (u) revalidatePath(`/maintainers/${u.username}`);
  revalidatePath("/admin/users");
}

export async function toggleSuspendUserAction(formData: FormData): Promise<void> {
  const admin = await requireAdminApi().catch(() => null);
  if (!admin) return;
  const userId = String(formData.get("userId") ?? "");
  const reason = String(formData.get("reason") ?? "").slice(0, 500);
  if (!cuid.safeParse(userId).success || userId === admin.id) return;

  const target = await db.user.findUnique({ where: { id: userId }, select: { isSuspended: true } });
  if (!target) return;

  await db.user.update({
    where: { id: userId },
    data: {
      isSuspended: !target.isSuspended,
      suspendReason: !target.isSuspended ? reason : null,
    },
  });
  revalidatePath("/admin/users");
}

export async function resolveContactMessageAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const id = String(formData.get("id") ?? "");
  if (!cuid.safeParse(id).success) return;
  const current = await db.contactMessage.findUnique({
    where: { id },
    select: { isResolved: true },
  });
  if (!current) return;
  await db.contactMessage.update({
    where: { id },
    data: { isResolved: !current.isResolved },
  });
  revalidatePath("/admin/messages");
}

export async function deleteContactMessageAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const id = String(formData.get("id") ?? "");
  if (!cuid.safeParse(id).success) return;
  await db.contactMessage.delete({ where: { id } });
  revalidatePath("/admin/messages");
}

export async function resolveReportAction(formData: FormData): Promise<void> {
  if (await guard()) return;
  const reportId = String(formData.get("reportId") ?? "");
  const action = String(formData.get("action") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 1000);
  if (!cuid.safeParse(reportId).success) return;

  if (action === "resolve" || action === "reject") {
    await db.report.update({
      where: { id: reportId },
      data: {
        status: action === "resolve" ? "RESOLVED" : "REJECTED",
        resolutionNote: note || null,
        resolvedAt: new Date(),
      },
    });
  }

  revalidatePath("/admin/reports");
}

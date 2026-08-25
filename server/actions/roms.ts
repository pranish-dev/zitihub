"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUserApi } from "@/lib/auth-guards";
import {
  romBaseSchema,
  workingListPayloadSchema,
} from "@/schemas/rom";
import { renderMarkdown } from "@/lib/sanitize";
import { slugify } from "@/lib/utils";

export type RomActionState = { ok: boolean; error?: string; slug?: string };

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const slug = slugify(base) || "rom";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? slug : `${slug}-${i + 1}`;
    const clash = await db.rom.findFirst({
      where: { slug: candidate, ...(excludeId ? { id: { not: excludeId } } : {}) },
      select: { id: true },
    });
    if (!clash) return candidate;
  }
  return `${slug}-${Date.now().toString(36)}`;
}

function parseWorkingList(formData: FormData): Record<string, unknown> | null {
  const raw = formData.get("workingList");
  if (typeof raw !== "string" || !raw) return null;
  const parsed = workingListPayloadSchema.safeParse(raw);
  if (!parsed.success) return null;
  const obj = parsed.data;
  return typeof obj === "object" && obj !== null && !Array.isArray(obj)
    ? (obj as Record<string, unknown>)
    : null;
}

function buildRomData(formData: FormData) {
  const parsed = romBaseSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" as string };
  }
  const d = parsed.data;
  const apiLevel =
    formData.get("androidApiLevel") === "" || formData.get("androidApiLevel") === undefined
      ? undefined
      : d.androidApiLevel ?? null;

  return {
    data: {
      name: d.name,
      shortDescription: d.shortDescription,
      logoUrl: d.logoUrl,
      description: renderMarkdown(d.descriptionMarkdown),
      featuresMarkdown: d.featuresMarkdown ?? null,
      deviceId: d.deviceId,
      channel: d.channel,
      romType: d.romType,
      androidVersion: d.androidVersion,
      androidApiLevel: apiLevel ?? null,
      securityPatch: d.securityPatch,
      buildDate: d.buildDate ? new Date(d.buildDate) : null,
      requiredFirmware: d.requiredFirmware,
      bootloaderState: d.bootloaderState,
      requiredRecovery: d.requiredRecovery,
      vendorFirmware: d.vendorFirmware,
      gappsRequirement: d.gappsRequirement,
      recommendedRecovery: d.recommendedRecovery,
      kernelInfo: d.kernelInfo,
      selinuxStatus: d.selinuxStatus,
      encryptionStatus: d.encryptionStatus,
      otaSupport: d.otaSupport,
      rootCompatibility: d.rootCompatibility,
      integrityInfo: d.integrityInfo,
      sourceWebsite: d.sourceWebsite,
      sourceCodeUrl: d.sourceCodeUrl,
      sourceRepo: d.sourceRepo,
      issueTracker: d.issueTracker,
      communityLink: d.communityLink,
      seoTitle: d.seoTitle,
      seoDescription: d.seoDescription,
    },
  };
}

/** Verify the caller owns the ROM (admins bypass). */
async function ownedRom(romId: string, userId: string, role: string) {
  const rom = await db.rom.findUnique({
    where: { id: romId },
    select: { id: true, maintainerId: true, status: true },
  });
  if (!rom) throw new Error("ROM_NOT_FOUND");
  if (rom.maintainerId !== userId && role !== "ADMIN") throw new Error("FORBIDDEN");
  return rom;
}

export async function createRomAction(
  _prev: RomActionState | undefined,
  formData: FormData,
): Promise<RomActionState> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }

  const result = buildRomData(formData);
  if ("error" in result) return { ok: false, error: result.error };

  const device = await db.device.findFirst({
    where: { id: result.data.deviceId, isActive: true },
    select: { id: true },
  });
  if (!device) return { ok: false, error: "Unknown device selected." };

  const slug = await uniqueSlug(result.data.name);
  const wl = parseWorkingList(formData);

  const rom = await db.rom.create({
    data: {
      ...result.data,
      androidApiLevel: result.data.androidApiLevel ?? null,
      slug,
      maintainerId: user.id,
      status: "DRAFT",
      workingList: wl === null ? Prisma.DbNull : (wl as Prisma.InputJsonValue),
    },
  });

  await db.flashingGuide.create({ data: { romId: rom.id } });

  revalidatePath("/maintainer/roms");
  return { ok: true, slug: rom.id };
}

export async function updateRomAction(
  _prev: RomActionState | undefined,
  formData: FormData,
): Promise<RomActionState> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }

  const romId = String(formData.get("romId") ?? "");
  if (!z.string().cuid().safeParse(romId).success) {
    return { ok: false, error: "Invalid ROM id" };
  }

  try {
    await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  const result = buildRomData(formData);
  if ("error" in result) return { ok: false, error: result.error };
  const wl = parseWorkingList(formData);

  await db.rom.update({
    where: { id: romId },
    data: {
      ...result.data,
      androidApiLevel: result.data.androidApiLevel ?? null,
      workingList: wl === null ? Prisma.DbNull : (wl as Prisma.InputJsonValue),
    },
  });

  const fresh = await db.rom.findUnique({
    where: { id: romId },
    select: { slug: true },
  });
  revalidatePath(`/roms/${fresh?.slug}`);
  revalidatePath("/maintainer/roms");
  return { ok: true };
}

export type SubmitState = { ok: boolean; error?: string };

export async function submitRomForApprovalAction(
  _prev: SubmitState | undefined,
  formData: FormData,
): Promise<SubmitState> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }

  const romId = String(formData.get("romId") ?? "");
  try {
    await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  const rom = await db.rom.findUnique({
    where: { id: romId },
    select: { status: true },
  });
  if (!rom) return { ok: false, error: "ROM not found." };

  if (rom.status !== "DRAFT" && rom.status !== "REJECTED" && rom.status !== "APPROVED") {
    return {
      ok: false,
      error:
        rom.status === "SUBMITTED"
          ? "This listing is already awaiting review."
          : `Cannot submit from the "${rom.status}" state.`,
    };
  }

  // Completeness gate — tell the maintainer exactly what is missing.
  const full = await db.rom.findUniqueOrThrow({
    where: { id: romId },
    select: {
      androidVersion: true,
      versions: { select: { id: true }, take: 1 },
      guide: { select: { steps: { take: 1, select: { id: true } } } },
    },
  });

  const missing: string[] = [];
  if (!full.androidVersion) missing.push("the Android version (Details tab)");
  if (full.versions.length === 0) {
    missing.push("at least one release with a download link (Releases & Downloads tab)");
  }
  if (!full.guide || full.guide.steps.length === 0) {
    missing.push("at least one installation step (Installation Guide tab)");
  }
  if (missing.length > 0) {
    return {
      ok: false,
      error: `Listing incomplete — please add ${missing.join(" and ")} before submitting for review.`,
    };
  }

  await db.rom.update({
    where: { id: romId },
    data: { status: "SUBMITTED", submittedAt: new Date(), rejectionReason: null },
  });

  revalidatePath("/maintainer/roms");
  revalidatePath(`/maintainer/roms/${romId}/edit`);
  revalidatePath("/admin/roms");
  return { ok: true };
}

export async function unpublishRomAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);
  await db.rom.update({ where: { id: rom.id }, data: { status: "APPROVED" } });
  revalidatePath("/maintainer/roms");
  revalidatePath("/roms");
}

export async function deleteRomAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);
  await db.rom.delete({ where: { id: rom.id } });
  revalidatePath("/maintainer/roms");
  revalidatePath("/admin/roms");
  redirect("/maintainer/roms?deleted=1");
}

export async function duplicateRomAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);

  const source = await db.rom.findUniqueOrThrow({
    where: { id: rom.id },
    include: {
      guide: { include: { steps: true } },
      knownIssues: true,
    },
  });

  const slug = await uniqueSlug(`${source.name}-copy`);
  const copy = await db.rom.create({
    data: {
      name: `${source.name} (Copy)`,
      slug,
      logoUrl: source.logoUrl,
      shortDescription: source.shortDescription,
      description: source.description,
      featuresMarkdown: source.featuresMarkdown,
      deviceId: source.deviceId,
      maintainerId: user.id,
      channel: source.channel,
      romType: source.romType,
      status: "DRAFT",
      androidVersion: source.androidVersion,
      androidApiLevel: source.androidApiLevel,
      securityPatch: source.securityPatch,
      requiredFirmware: source.requiredFirmware,
      bootloaderState: source.bootloaderState,
      requiredRecovery: source.requiredRecovery,
      vendorFirmware: source.vendorFirmware,
      gappsRequirement: source.gappsRequirement,
      recommendedRecovery: source.recommendedRecovery,
      kernelInfo: source.kernelInfo,
      selinuxStatus: source.selinuxStatus,
      encryptionStatus: source.encryptionStatus,
      otaSupport: source.otaSupport,
      rootCompatibility: source.rootCompatibility,
      integrityInfo: source.integrityInfo,
      workingList: source.workingList === null ? undefined : (source.workingList as object),
      sourceWebsite: source.sourceWebsite,
      sourceCodeUrl: source.sourceCodeUrl,
      sourceRepo: source.sourceRepo,
      issueTracker: source.issueTracker,
      communityLink: source.communityLink,
      guide: source.guide
        ? {
            create: {
              generalWarning: source.guide.generalWarning,
              prerequisitesMarkdown: source.guide.prerequisitesMarkdown,
              steps: {
                create: source.guide.steps.map((s) => ({
                  section: s.section,
                  stepNumber: s.stepNumber,
                  title: s.title,
                  description: s.description,
                  command: s.command,
                  imageUrl: s.imageUrl,
                  warning: s.warning,
                  note: s.note,
                })),
              },
            },
          }
        : undefined,
    },
  });

  revalidatePath("/maintainer/roms");
  redirect(`/maintainer/roms/${copy.id}/edit`);
}

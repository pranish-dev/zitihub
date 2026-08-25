"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUserApi } from "@/lib/auth-guards";
import {
  releaseSchema,
  downloadLinkSchema,
  changelogSchema,
  knownIssueSchema,
} from "@/schemas/rom";

async function ownedRom(romId: string, userId: string, role: string) {
  const rom = await db.rom.findUnique({
    where: { id: romId },
    select: { id: true, maintainerId: true, slug: true },
  });
  if (!rom) throw new Error("ROM_NOT_FOUND");
  if (rom.maintainerId !== userId && role !== "ADMIN") throw new Error("FORBIDDEN");
  return rom;
}

function refresh(slug: string | null) {
  if (slug) revalidatePath(`/roms/${slug}`);
}

// ─── Releases ────────────────────────────────────────────────────────

export async function saveReleaseAction(
  _prev: { ok: boolean; error?: string } | undefined,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }

  const romId = String(formData.get("romId") ?? "");
  let rom;
  try {
    rom = await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  const parsed = releaseSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const d = parsed.data;

  const data = {
    version: d.version,
    releaseType: d.releaseType,
    androidVersion: d.androidVersion,
    securityPatch: d.securityPatch,
    buildDate: d.buildDate ? new Date(d.buildDate) : null,
    buildNumber: d.buildNumber,
    fileSize: d.fileSize,
    notes: d.notesMarkdown || null,
    firmwareRequirement: d.firmwareRequirement,
    recoveryRequirement: d.recoveryRequirement,
  };

  await db.$transaction(async (tx) => {
    let version;
    if (d.versionId) {
      const existing = await tx.romVersion.findUnique({
        where: { id: d.versionId },
        select: { id: true, romId: true },
      });
      if (!existing || existing.romId !== rom.id) throw new Error("FORBIDDEN");
      version = await tx.romVersion.update({ where: { id: d.versionId }, data });
    } else {
      // New release becomes the latest
      await tx.romVersion.updateMany({ where: { romId: rom.id }, data: { isLatest: false } });
      version = await tx.romVersion.create({
        data: { ...data, romId: rom.id, isLatest: true },
      });
    }
    return version;
  });

  refresh(rom.slug);
  return { ok: true };
}

export async function deleteReleaseAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const versionId = String(formData.get("versionId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);

  await db.$transaction(async (tx) => {
    await tx.romDownload.deleteMany({ where: { versionId } });
    await tx.romVersion.delete({ where: { id: versionId, romId: rom.id } });
    const latest = await tx.romVersion.findFirst({
      where: { romId: rom.id },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (latest) {
      await tx.romVersion.update({ where: { id: latest.id }, data: { isLatest: true } });
    }
  });

  refresh(rom.slug);
}

// ─── Download links ──────────────────────────────────────────────────

export async function addDownloadLinkAction(
  _prev: { ok: boolean; error?: string } | undefined,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }

  const romId = String(formData.get("romId") ?? "");
  const versionId = String(formData.get("versionId") ?? "");
  let rom;
  try {
    rom = await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  const version = await db.romVersion.findFirst({
    where: { id: versionId, romId: rom.id },
    select: { id: true },
  });
  if (!version) return { ok: false, error: "Release not found." };

  const parsed = downloadLinkSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await db.romDownload.create({ data: { ...parsed.data, romId: rom.id, versionId } });

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
  return { ok: true };
}

export async function deleteDownloadLinkAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const downloadId = String(formData.get("downloadId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);
  await db.romDownload.delete({ where: { id: downloadId, romId: rom.id } });
  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
}

// ─── Changelogs ──────────────────────────────────────────────────────

export async function addChangelogAction(
  _prev: { ok: boolean; error?: string } | undefined,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }
  const romId = String(formData.get("romId") ?? "");
  let rom;
  try {
    rom = await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  const parsed = changelogSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await db.changelog.create({
    data: {
      romId: rom.id,
      version: parsed.data.version,
      date: parsed.data.date ? new Date(parsed.data.date) : new Date(),
      bodyMarkdown: parsed.data.bodyMarkdown,
    },
  });

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
  return { ok: true };
}

export async function deleteChangelogAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const changelogId = String(formData.get("changelogId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);
  await db.changelog.delete({ where: { id: changelogId, romId: rom.id } });
  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
}

// ─── Known issues ────────────────────────────────────────────────────

export async function saveKnownIssueAction(
  _prev: { ok: boolean; error?: string } | undefined,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }
  const romId = String(formData.get("romId") ?? "");
  let rom;
  try {
    rom = await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  const issueId = String(formData.get("issueId") ?? "") || undefined;
  const parsed = knownIssueSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  if (issueId && z.string().cuid().safeParse(issueId).success) {
    await db.knownIssue.update({
      where: { id: issueId, romId: rom.id },
      data: parsed.data,
    });
  } else {
    await db.knownIssue.create({ data: { ...parsed.data, romId: rom.id } });
  }

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
  return { ok: true };
}

export async function deleteKnownIssueAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const issueId = String(formData.get("issueId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);
  await db.knownIssue.delete({ where: { id: issueId, romId: rom.id } });
  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
}

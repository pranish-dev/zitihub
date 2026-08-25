"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import { requireUserApi } from "@/lib/auth-guards";
import { storage, validateImageUpload, extractStorageKey } from "@/lib/storage";
import { guideMetaSchema, flashingStepSchema } from "@/schemas/rom";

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

// ─── Screenshots ─────────────────────────────────────────────────────

export async function uploadScreenshotAction(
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
  const caption = String(formData.get("caption") ?? "").slice(0, 150);
  let rom;
  try {
    rom = await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "Choose an image to upload." };

  const validated = await validateImageUpload(file);
  if (!validated.ok) return { ok: false, error: validated.error };

  // Reject absurd dimensions without decoding libraries (header sniff).
  const stored = await storage.save(validated.buffer, file.name, `roms/${rom.id}`);

  const count = await db.romScreenshot.count({ where: { romId: rom.id } });
  await db.romScreenshot.create({
    data: {
      romId: rom.id,
      url: stored.url,
      caption: caption || null,
      position: count,
    },
  });

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
  return { ok: true };
}

export async function addScreenshotUrlAction(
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
  const caption = String(formData.get("caption") ?? "").slice(0, 150);
  const rawUrl = String(formData.get("url") ?? "").trim();
  let rom;
  try {
    rom = await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad scheme");
    if (rawUrl.length > 600) throw new Error("too long");
  } catch {
    return { ok: false, error: "Enter a valid http(s) image URL." };
  }

  // Basic sanity: must look like an image resource.
  if (!/\.(png|jpe?g|webp)(\?.*)?$/i.test(url.pathname + url.search) &&
      !/(imgur|ibb\.co|postimg|github|raw\.githubusercontent|telelegraph|i\.redd\.it)/i.test(url.hostname)) {
    return {
      ok: false,
      error:
        "URL should point directly to a PNG/JPEG/WebP image (ends with .png, .jpg, .jpeg or .webp).",
    };
  }

  const count = await db.romScreenshot.count({ where: { romId: rom.id } });
  await db.romScreenshot.create({
    data: {
      romId: rom.id,
      url: url.toString(),
      caption: caption || null,
      position: count,
    },
  });

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
  return { ok: true };
}

export async function deleteScreenshotAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const screenshotId = String(formData.get("screenshotId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);

  const shot = await db.romScreenshot.findFirst({
    where: { id: screenshotId, romId: rom.id },
    select: { id: true, url: true, isCover: true },
  });
  if (shot) {
    await db.romScreenshot.delete({ where: { id: shot.id } });
    // Only deletes for URLs that map back to our own storage (local disk or
    // S3-compatible bucket) — external maintainer-provided URLs return null.
    const key = extractStorageKey(shot.url);
    if (key) await storage.delete(key);
    if (shot.isCover) {
      const next = await db.romScreenshot.findFirst({
        where: { romId: rom.id },
        orderBy: { position: "asc" },
      });
      if (next) await db.romScreenshot.update({ where: { id: next.id }, data: { isCover: true } });
    }
  }

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
}

export async function moveScreenshotAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const screenshotId = String(formData.get("screenshotId") ?? "");
  const dir = String(formData.get("dir") ?? "up") === "up" ? -1 : 1;
  const rom = await ownedRom(romId, user.id, user.role);

  const shots = await db.romScreenshot.findMany({
    where: { romId: rom.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
  const idx = shots.findIndex((s) => s.id === screenshotId);
  const target = idx + dir;
  if (idx === -1 || target < 0 || target >= shots.length) return;

  [shots[idx], shots[target]] = [shots[target], shots[idx]];
  for (let i = 0; i < shots.length; i++) {
    await db.romScreenshot.update({
      where: { id: shots[i].id },
      data: { position: i },
    });
  }

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
}

export async function setCoverAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const screenshotId = String(formData.get("screenshotId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);

  await db.$transaction([
    db.romScreenshot.updateMany({
      where: { romId: rom.id, isCover: true },
      data: { isCover: false },
    }),
    db.romScreenshot.update({
      where: { id: screenshotId, romId: rom.id },
      data: { isCover: true },
    }),
  ]);

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
}

// ─── Flashing guide ──────────────────────────────────────────────────

export async function saveGuideMetaAction(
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

  const parsed = guideMetaSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await db.flashingGuide.upsert({
    where: { romId: rom.id },
    create: { romId: rom.id, ...parsed.data },
    update: parsed.data,
  });

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
  return { ok: true };
}

export async function addGuideStepAction(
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

  const parsed = flashingStepSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const guide = await db.flashingGuide.upsert({
    where: { romId: rom.id },
    create: { romId: rom.id },
    update: {},
    select: { id: true },
  });

  const last = await db.flashingStep.findFirst({
    where: { guideId: guide.id },
    orderBy: { stepNumber: "desc" },
    select: { stepNumber: true },
  });

  await db.flashingStep.create({
    data: {
      guideId: guide.id,
      stepNumber: (last?.stepNumber ?? 0) + 1,
      section: parsed.data.section,
      title: parsed.data.title,
      description: parsed.data.description,
      command: parsed.data.command,
      warning: parsed.data.warning,
      note: parsed.data.note,
    },
  });

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
  return { ok: true };
}

export async function updateGuideStepAction(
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
  const stepId = String(formData.get("stepId") ?? "");
  let rom;
  try {
    rom = await ownedRom(romId, user.id, user.role);
  } catch {
    return { ok: false, error: "Not allowed." };
  }

  const parsed = flashingStepSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const step = await db.flashingStep.findFirst({
    where: { id: stepId, guide: { romId: rom.id } },
    select: { id: true },
  });
  if (!step) return { ok: false, error: "Step not found." };

  await db.flashingStep.update({ where: { id: step.id }, data: parsed.data });

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
  return { ok: true };
}

export async function deleteGuideStepAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const stepId = String(formData.get("stepId") ?? "");
  const rom = await ownedRom(romId, user.id, user.role);

  const step = await db.flashingStep.findFirst({
    where: { id: stepId, guide: { romId: rom.id } },
    select: { id: true, guideId: true, stepNumber: true },
  });
  if (!step) return;

  await db.$transaction(async (tx) => {
    await tx.flashingStep.delete({ where: { id: step.id } });
    const remaining = await tx.flashingStep.findMany({
      where: { guideId: step.guideId },
      orderBy: { stepNumber: "asc" },
      select: { id: true },
    });
    for (let i = 0; i < remaining.length; i++) {
      await tx.flashingStep.update({
        where: { id: remaining[i].id },
        data: { stepNumber: i + 1 },
      });
    }
  });

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
}

/** Reorder by moving a step up/down — accessible alternative to drag-and-drop. */
export async function moveGuideStepAction(formData: FormData): Promise<void> {
  const user = await requireUserApi();
  const romId = String(formData.get("romId") ?? "");
  const stepId = String(formData.get("stepId") ?? "");
  const dir = String(formData.get("dir") ?? "up") === "up" ? -1 : 1;
  const rom = await ownedRom(romId, user.id, user.role);

  const steps = await db.flashingStep.findMany({
    where: { guide: { romId: rom.id } },
    orderBy: { stepNumber: "asc" },
  });
  const idx = steps.findIndex((s) => s.id === stepId);
  const target = idx + dir;
  if (idx === -1 || target < 0 || target >= steps.length) return;

  const a = steps[idx];
  const b = steps[target];

  // Swap via a temporary slot so the unique [guideId, stepNumber]
  // constraint is never violated mid-transaction.
  const tmp = -Math.floor(Date.now() / 1000) - idx;
  await db.$transaction([
    db.flashingStep.update({ where: { id: a.id }, data: { stepNumber: tmp } }),
    db.flashingStep.update({ where: { id: b.id }, data: { stepNumber: a.stepNumber } }),
    db.flashingStep.update({ where: { id: a.id }, data: { stepNumber: b.stepNumber } }),
  ]);

  refresh(rom.slug);
  revalidatePath(`/maintainer/roms/${rom.id}/edit`);
}

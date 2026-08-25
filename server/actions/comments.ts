"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth-guards";
import { rateLimit } from "@/lib/rate-limit";
import { commentSchema } from "@/schemas/rom";

export async function addCommentAction(
  _prev: { ok: boolean; error?: string } | undefined,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Sign in to comment." };
  if (user.role === "USER") return { ok: false, error: "Not allowed." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`comment:${user.id}:${ip}`, 10, 10 * 60 * 1000).ok) {
    return { ok: false, error: "You're commenting too fast. Slow down a little." };
  }

  const parentId = String(formData.get("parentId") ?? "") || undefined;
  const parsed = commentSchema.safeParse({
    romId: formData.get("romId"),
    parentId,
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const rom = await db.rom.findFirst({
    where: { id: parsed.data.romId, status: "PUBLISHED" },
    select: { id: true, slug: true },
  });
  if (!rom) return { ok: false, error: "ROM not found." };

  if (parsed.data.parentId) {
    const parent = await db.comment.findFirst({
      where: { id: parsed.data.parentId, romId: rom.id },
      select: { id: true },
    });
    if (!parent) return { ok: false, error: "Parent comment not found." };
  }

  await db.comment.create({
    data: {
      romId: rom.id,
      userId: user.id,
      parentId: parsed.data.parentId ?? null,
      body: parsed.data.body,
    },
  });

  revalidatePath(`/roms/${rom.slug}`);
  return { ok: true };
}

export async function deleteOwnCommentAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const commentId = String(formData.get("commentId") ?? "");
  await db.comment.deleteMany({
    where: { id: commentId, userId: user.id },
  });
}

"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUserApi } from "@/lib/auth-guards";

const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(500).optional().or(z.literal("")),
  website: z.string().trim().url().optional().or(z.literal("")),
  github: z.string().trim().max(60).optional().or(z.literal("")),
  telegram: z.string().trim().max(60).optional().or(z.literal("")),
  discord: z.string().trim().max(60).optional().or(z.literal("")),
});

export async function updateProfileAction(
  _prev: { ok: boolean; error?: string } | undefined,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }

  const parsed = profileSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const d = parsed.data;
  if (d.website) {
    try {
      const u = new URL(d.website);
      if (!["http:", "https:"].includes(u.protocol)) throw new Error("bad protocol");
    } catch {
      return { ok: false, error: "Website must be a valid http(s) URL." };
    }
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      displayName: d.displayName,
      bio: d.bio || null,
      website: d.website || null,
      github: d.github?.replace(/^@/, "") || null,
      telegram: d.telegram?.replace(/^@/, "") || null,
      discord: d.discord || null,
    },
  });

  revalidatePath(`/maintainers/${user.username}`);
  revalidatePath("/maintainer/profile");
  return { ok: true };
}

const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(10).max(128),
});

export async function changePasswordAction(
  _prev: { ok: boolean; error?: string } | undefined,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  let user;
  try {
    user = await requireUserApi();
  } catch {
    return { ok: false, error: "You must be signed in." };
  }

  const parsed = passwordSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const dbUser = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  const valid = await bcrypt.compare(parsed.data.currentPassword, dbUser.passwordHash);
  if (!valid) return { ok: false, error: "Current password is incorrect." };

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 12) },
  });

  return { ok: true };
}

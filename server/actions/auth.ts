"use server";

import { headers } from "next/headers";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { sha256 } from "@/lib/hash";
import { sendMail, resetPasswordEmail } from "@/lib/mail";

export type ActionState = { ok: boolean; error?: string };

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/, "Only letters, numbers, dashes and underscores"),
  displayName: z.string().trim().min(2).max(60),
  email: z.string().trim().email(),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128),
  confirmPassword: z.string(),
  website: z.string().trim().url().optional().or(z.literal("")),
  github: z.string().trim().max(60).optional().or(z.literal("")),
  telegram: z.string().trim().max(60).optional().or(z.literal("")),
  discord: z.string().trim().max(60).optional().or(z.literal("")),
  bio: z.string().trim().max(500).optional().or(z.literal("")),
});

async function clientKey(scope: string): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `${scope}:${ip}`;
}

export async function registerAction(
  _prev: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const limit = rateLimit(await clientKey("register"), 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return { ok: false, error: "Too many attempts. Try again later." };
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }
  const data = parsed.data;
  if (data.password !== data.confirmPassword) {
    return { ok: false, error: "Passwords do not match" };
  }

  const email = data.email.toLowerCase();
  const usernameLower = data.username.toLowerCase();

  const existing = await db.user.findFirst({
    where: { OR: [{ email }, { username: usernameLower }] },
    select: { email: true },
  });
  if (existing) {
    return {
      ok: false,
      error: "An account with this email or username already exists",
    };
  }

  await db.user.create({
    data: {
      email,
      username: usernameLower,
      passwordHash: await bcrypt.hash(data.password, 12),
      displayName: data.displayName,
      website: data.website || null,
      github: data.github || null,
      telegram: data.telegram || null,
      discord: data.discord || null,
      bio: data.bio || null,
      // New accounts start as regular users — an admin must promote them to
      // MAINTAINER (/admin/users) before they can publish ROMs.
      role: "USER",
    },
  });

  return { ok: true };
}

export async function forgotPasswordAction(
  _prev: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const limit = rateLimit(await clientKey("forgot"), 5, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: "Too many attempts. Try again later." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) return { ok: false, error: "Email is required" };

  // Always respond identically — never leak whether an account exists.
  const user = await db.user.findUnique({ where: { email } });
  if (user && !user.isSuspended) {
    const token = randomBytes(32).toString("hex");
    await db.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
      },
    });

    const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const resetUrl = `${base.replace(/\/+$/, "")}/reset-password?token=${token}`;
    const { subject, html } = resetPasswordEmail(user.displayName, resetUrl);
    const delivered = await sendMail({ to: user.email, subject, html });
    if (!delivered) {
      // No mail provider configured — log the link so the admin can hand it
      // over manually (see DEPLOYMENT.md "Notes on password reset").
      console.log(`[auth] Password reset link for ${email}: ${resetUrl}`);
    }
  }

  return { ok: true };
}

const resetSchema = z.object({
  password: z.string().min(10, "Password must be at least 10 characters").max(128),
  confirmPassword: z.string(),
});

export async function resetPasswordAction(
  _prev: ActionState | undefined,
  formData: FormData,
): Promise<ActionState> {
  const limit = rateLimit(await clientKey("reset"), 10, 60 * 60 * 1000);
  if (!limit.ok) return { ok: false, error: "Too many attempts. Try again later." };

  const token = String(formData.get("token") ?? "");
  if (token.length < 32) return { ok: false, error: "Invalid or expired reset link." };

  const parsed = resetSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { password, confirmPassword } = parsed.data;
  if (password !== confirmPassword) {
    return { ok: false, error: "Passwords do not match" };
  }

  const record = await db.passwordResetToken.findUnique({
    where: { tokenHash: sha256(token) },
    select: { id: true, userId: true, usedAt: true, expiresAt: true },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return { ok: false, error: "This reset link is invalid or has expired. Request a new one." };
  }

  await db.$transaction([
    db.user.update({
      where: { id: record.userId },
      data: { passwordHash: await bcrypt.hash(password, 12) },
    }),
    db.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    // Single-use semantics: burn any other outstanding tokens for this user.
    db.passwordResetToken.updateMany({
      where: { userId: record.userId, usedAt: null },
      data: { usedAt: new Date() },
    }),
  ]);

  return { ok: true };
}

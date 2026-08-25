"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export type ContactState = { ok: boolean; error?: string };

const contactSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(120),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
});

async function clientKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  return `contact:${ip}`;
}

export async function submitContactAction(
  _prev: ContactState | undefined,
  formData: FormData,
): Promise<ContactState> {
  // 3 messages per hour per IP — enough for humans, useless for spam bots.
  const limit = rateLimit(await clientKey(), 3, 60 * 60 * 1000);
  if (!limit.ok) {
    return { ok: false, error: "Too many messages sent. Please try again later." };
  }

  const parsed = contactSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await db.contactMessage.create({ data: parsed.data });
  return { ok: true };
}

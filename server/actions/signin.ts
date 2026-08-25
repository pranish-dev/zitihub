"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { headers } from "next/headers";

export async function signInAction(formData: FormData): Promise<void> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`login:${ip}`, 10, 10 * 60 * 1000).ok) {
    redirect("/login?error=RateLimit");
  }

  let redirectTo = String(formData.get("callbackUrl") ?? "/maintainer");
  if (!redirectTo.startsWith("/") || redirectTo.startsWith("//")) {
    redirectTo = "/maintainer";
  }

  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirectTo,
    });
  } catch (error) {
    // NextAuth control-flow errors must be rethrown to complete the flow.
    if (error instanceof AuthError) {
      throw new Error("INVALID_CREDENTIALS");
    }
    throw error;
  }
}

import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/**
 * Session lookup that never throws. Stale cookies (e.g. after an
 * AUTH_SECRET change) or transient failures degrade to "no session"
 * instead of crashing the layout with JWTSessionError.
 */
export async function getCurrentUser() {
  try {
    const session = await auth();
    return session?.user ?? null;
  } catch {
    return null;
  }
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/dashboard");
  if (user.role === "USER") redirect("/forbidden");
  return user as NonNullable<typeof user> & {
    role: "MAINTAINER" | "ADMIN";
    username: string;
  };
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/admin");
  if (user.role !== "ADMIN") redirect("/forbidden");
  return user as NonNullable<typeof user> & { role: "ADMIN"; username: string };
}

/** For server actions: throws instead of redirecting. */
export async function requireUserApi() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  if (user.role === "USER") throw new Error("FORBIDDEN");
  return user as NonNullable<typeof user> & {
    role: "MAINTAINER" | "ADMIN";
    username: string;
  };
}

export async function requireAdminApi() {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN");
  return user as NonNullable<typeof user> & { role: "ADMIN"; username: string };
}

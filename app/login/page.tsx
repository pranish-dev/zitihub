import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to your ZitiHub maintainer account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; registered?: string; reset?: string }>;
}) {
  const sp = await searchParams;

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Log in</h1>
      <p className="mt-2 text-muted-foreground">
        Welcome back. Log in to manage your ROM listings.
      </p>

      {sp.registered && (
        <p className="mt-4 rounded-md border border-success/40 bg-success/10 p-3 text-sm text-success">
          Account created! You can log in now — an admin still needs to approve
          your maintainer access before you can publish ROMs.
        </p>
      )}

      {sp.reset && (
        <p className="mt-4 rounded-md border border-success/40 bg-success/10 p-3 text-sm text-success">
          Password updated. Log in with your new password.
        </p>
      )}

      <div className="mt-8 rounded-lg border bg-card p-6">
        <LoginForm callbackUrl={sp.callbackUrl} />
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/register" className="text-primary hover:underline">
          Become a maintainer
        </Link>
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Become a Maintainer",
  description: "Create a maintainer account to publish ROMs for the OnePlus Nord CE 3 5G (ziti).",
};

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Become a Maintainer</h1>
      <p className="mt-2 text-muted-foreground">
        Create an account to publish and manage custom ROM listings for ziti.
      </p>

      <div className="mt-8 rounded-lg border bg-card p-6">
        <RegisterForm />
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}

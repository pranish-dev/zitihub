import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Reset your ZitiHub account password.",
};

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Forgot password</h1>
      <p className="mb-8 mt-2 text-muted-foreground">
        Enter your account email and we&apos;ll prepare a reset link.
      </p>
      <div className="rounded-lg border bg-card p-6">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}

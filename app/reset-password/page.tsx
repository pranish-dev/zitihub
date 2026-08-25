import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = {
  title: "Reset password",
  description: "Choose a new password for your ZitiHub account.",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Reset password</h1>
      <p className="mb-8 mt-2 text-muted-foreground">
        Choose a new password for your account.
      </p>
      <div className="rounded-lg border bg-card p-6">
        <ResetPasswordForm token={token ?? ""} />
      </div>
    </div>
  );
}

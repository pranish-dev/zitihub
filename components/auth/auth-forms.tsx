"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import {
  registerAction,
  forgotPasswordAction,
  resetPasswordAction,
} from "@/server/actions/auth";
import { signInAction } from "@/server/actions/signin";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

function Pending({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "Please wait…" : label}
    </Button>
  );
}

function ErrorBox({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
      {message}
    </p>
  );
}

export function RegisterForm() {
  const [state, action] = React.useActionState(registerAction, undefined);
  const router = useRouter();

  React.useEffect(() => {
    if (state?.ok) router.push("/login?registered=1");
  }, [state?.ok, router]);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="username">Username *</Label>
          <Input id="username" name="username" required minLength={3} maxLength={30}
            pattern="[A-Za-z0-9_-]+" placeholder="kerneldev" />
          <p className="mt-1 text-xs text-muted-foreground">Letters, numbers, - and _ only. Used in your public profile URL.</p>
        </div>
        <div>
          <Label htmlFor="displayName">Display name *</Label>
          <Input id="displayName" name="displayName" required maxLength={60} placeholder="Kernel Dev" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="email">Email *</Label>
          <Input id="email" name="email" type="email" required placeholder="you@example.com" />
        </div>
        <div>
          <Label htmlFor="github">GitHub username</Label>
          <Input id="github" name="github" maxLength={60} placeholder="octocat" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="password">Password * (min. 10 chars)</Label>
          <Input id="password" name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" />
        </div>
        <div>
          <Label htmlFor="confirmPassword">Confirm password *</Label>
          <Input id="confirmPassword" name="confirmPassword" type="password" required minLength={10} autoComplete="new-password" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="telegram">Telegram</Label>
          <Input id="telegram" name="telegram" maxLength={60} placeholder="username" />
        </div>
        <div>
          <Label htmlFor="discord">Discord</Label>
          <Input id="discord" name="discord" maxLength={60} placeholder="username" />
        </div>
      </div>
      <div>
        <Label htmlFor="website">Website</Label>
        <Input id="website" name="website" type="url" placeholder="https://your.site" />
      </div>
      <div>
        <Label htmlFor="bio">Bio</Label>
        <textarea
          id="bio"
          name="bio"
          rows={3}
          maxLength={500}
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder="Tell users about the ROMs you maintain…"
        />
      </div>

      <ErrorBox message={state?.error} />
      <Pending label="Create account" />
      <p className="text-center text-xs text-muted-foreground">
        By registering you agree to maintain accurate listings and follow the
        site guidelines.
      </p>
    </form>
  );
}

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  const onSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      try {
        await signInAction(formData);
      } catch {
        setError("Invalid email or password.");
      }
    });
  };

  return (
    <form action={onSubmit} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/maintainer"} />
      <div>
        <Label htmlFor="login-email">Email</Label>
        <Input id="login-email" name="email" type="email" required autoComplete="email" />
      </div>
      <div>
        <Label htmlFor="login-password">Password</Label>
        <Input id="login-password" name="password" type="password" required autoComplete="current-password" />
      </div>
      <ErrorBox message={error ?? undefined} />
      <button
        type="submit"
        disabled={pending}
        className="w-full inline-flex h-9 cursor-pointer items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        {pending ? "Logging in…" : "Log in"}
      </button>
      <p className="text-center text-sm text-muted-foreground">
        <a href="/forgot-password" className="text-primary hover:underline">
          Forgot your password?
        </a>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = React.useActionState(forgotPasswordAction, undefined);

  if (state?.ok) {
    return (
      <p className="rounded-md border border-success/40 bg-success/10 p-4 text-sm leading-relaxed">
        If an account exists for that email, a password reset link is on its
        way. Check your inbox — the link expires in 1 hour.
      </p>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="fp-email">Email</Label>
        <Input id="fp-email" name="email" type="email" required />
      </div>
      <ErrorBox message={state?.error} />
      <Pending label="Send reset link" />
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = React.useActionState(resetPasswordAction, undefined);
  const router = useRouter();

  React.useEffect(() => {
    if (state?.ok) {
      const t = setTimeout(() => router.push("/login?reset=1"), 1500);
      return () => clearTimeout(t);
    }
  }, [state?.ok, router]);

  if (!token) {
    return (
      <p className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm">
        This link is missing its reset token. Request a new one from{" "}
        <a href="/forgot-password" className="text-primary hover:underline">
          Forgot password
        </a>
        .
      </p>
    );
  }

  if (state?.ok) {
    return (
      <p className="rounded-md border border-success/40 bg-success/10 p-4 text-sm leading-relaxed">
        Password updated. Redirecting you to log in…
      </p>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <Label htmlFor="rp-password">New password</Label>
        <Input id="rp-password" name="password" type="password" required minLength={10} autoComplete="new-password" />
      </div>
      <div>
        <Label htmlFor="rp-confirm">Confirm new password</Label>
        <Input id="rp-confirm" name="confirmPassword" type="password" required autoComplete="new-password" />
      </div>
      <ErrorBox message={state?.error} />
      <Pending label="Set new password" />
    </form>
  );
}

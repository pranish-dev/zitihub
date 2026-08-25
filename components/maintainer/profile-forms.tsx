"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import {
  updateProfileAction,
  changePasswordAction,
} from "@/server/actions/profile";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving…" : label}
    </Button>
  );
}

export function ProfileForms({
  defaults,
}: {
  defaults: {
    displayName: string;
    bio: string | null;
    website: string | null;
    github: string | null;
    telegram: string | null;
    discord: string | null;
    badge: string;
  };
}) {
  return (
    <>
      <section className="rounded-lg border bg-card p-5">
        <ProfileForm defaults={defaults} />
      </section>
      <section className="rounded-lg border bg-card p-5">
        <PasswordForm />
      </section>
    </>
  );
}

function ProfileForm({
  defaults,
}: {
  defaults: {
    displayName: string;
    bio: string | null;
    website: string | null;
    github: string | null;
    telegram: string | null;
    discord: string | null;
  };
}) {
  const [state, action] = React.useActionState(updateProfileAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <h3 className="font-semibold">Public profile</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Display name</Label>
          <Input name="displayName" required defaultValue={defaults.displayName} />
        </div>
        <div>
          <Label>Website</Label>
          <Input name="website" type="url" defaultValue={defaults.website ?? ""} />
        </div>
        <div>
          <Label>GitHub username</Label>
          <Input name="github" defaultValue={defaults.github ?? ""} />
        </div>
        <div>
          <Label>Telegram</Label>
          <Input name="telegram" defaultValue={defaults.telegram ?? ""} />
        </div>
        <div>
          <Label>Discord</Label>
          <Input name="discord" defaultValue={defaults.discord ?? ""} />
        </div>
      </div>
      <div>
        <Label>Bio</Label>
        <Textarea name="bio" rows={3} maxLength={500} defaultValue={defaults.bio ?? ""} />
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state?.ok && <p className="text-sm text-success">Saved.</p>}
      <Submit label="Save profile" />
    </form>
  );
}

function PasswordForm() {
  const [state, action] = React.useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <h3 className="font-semibold">Change password</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Current password</Label>
          <Input name="currentPassword" type="password" required autoComplete="current-password" />
        </div>
        <div>
          <Label>New password (min. 10 chars)</Label>
          <Input name="newPassword" type="password" required minLength={10} autoComplete="new-password" />
        </div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state?.ok && <p className="text-sm text-success">Password updated.</p>}
      <Submit label="Update password" />
    </form>
  );
}

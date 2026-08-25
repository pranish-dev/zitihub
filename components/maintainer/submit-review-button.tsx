"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { submitRomForApprovalAction } from "@/server/actions/roms";

function SubmitBtn() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
    >
      {pending ? "Submitting…" : "Submit for approval"}
    </button>
  );
}

export function SubmitForReviewButton({
  romId,
  className,
}: {
  romId: string;
  className?: string;
}) {
  const [state, action] = React.useActionState(
    submitRomForApprovalAction,
    undefined,
  );

  return (
    <div className={className}>
      <form action={action}>
        <input type="hidden" name="romId" value={romId} />
        <SubmitBtn />
      </form>
      {state?.error && (
        <p
          role="alert"
          className="mt-2 max-w-md rounded-md border border-destructive/40 bg-destructive/10 p-2 text-xs leading-relaxed text-destructive"
        >
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p
          role="status"
          className="mt-2 max-w-md rounded-md border border-success/40 bg-success/10 p-2 text-xs text-success"
        >
          Submitted — a moderator will review it shortly.
        </p>
      )}
    </div>
  );
}

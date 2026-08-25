"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { addCommentAction, deleteOwnCommentAction } from "@/server/actions/comments";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Posting…" : label}
    </Button>
  );
}

export function CommentForm({
  romId,
  parentId,
  compact,
}: {
  romId: string;
  parentId?: string;
  compact?: boolean;
}) {
  const [state, action] = React.useActionState(addCommentAction, undefined);
  const formRef = React.useRef<HTMLFormElement>(null);

  if (state?.ok) formRef.current?.reset();

  return (
    <form ref={formRef} action={action} className="space-y-2">
      <input type="hidden" name="romId" value={romId} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}
      <Textarea
        name="body"
        required
        minLength={2}
        maxLength={2000}
        rows={compact ? 3 : 4}
        placeholder={
          parentId ? "Write a reply…" : "Share your experience with this ROM…"
        }
        aria-label="Comment"
      />
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <SubmitButton label={parentId ? "Reply" : "Post comment"} />
    </form>
  );
}

export function DeleteCommentButton({ commentId }: { commentId: string }) {
  return (
    <form
      action={async () => {
        const fd = new FormData();
        fd.set("commentId", commentId);
        await deleteOwnCommentAction(fd);
      }}
    >
      <button
        type="submit"
        className="cursor-pointer text-xs text-muted-foreground hover:text-destructive"
      >
        Delete
      </button>
    </form>
  );
}

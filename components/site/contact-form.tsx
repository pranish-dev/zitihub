"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { submitContactAction } from "@/server/actions/contact";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
      {pending ? "Sending…" : "Send message"}
    </Button>
  );
}

export function ContactForm() {
  const [state, action] = useActionState(submitContactAction, undefined);

  if (state?.ok) {
    return (
      <p
        role="status"
        className="rounded-md border border-success/40 bg-success/10 p-4 text-sm leading-relaxed text-success"
      >
        Message sent — thanks for reaching out! The team will get back to you at
        the email you provided.
      </p>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="ct-name">Name</Label>
          <Input id="ct-name" name="name" required minLength={2} maxLength={60} placeholder="Your name" />
        </div>
        <div>
          <Label htmlFor="ct-email">Email</Label>
          <Input id="ct-email" name="email" type="email" required maxLength={120} placeholder="you@example.com" />
        </div>
      </div>
      <div>
        <Label htmlFor="ct-subject">Subject</Label>
        <Input id="ct-subject" name="subject" required minLength={3} maxLength={120} placeholder="What is this about?" />
      </div>
      <div>
        <Label htmlFor="ct-message">Message</Label>
        <Textarea
          id="ct-message"
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          placeholder="Write your message… (10–2000 characters)"
        />
      </div>

      {state?.error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {state.error}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}

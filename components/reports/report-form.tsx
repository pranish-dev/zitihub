"use client";

import * as React from "react";
import { Flag } from "lucide-react";
import { useFormStatus } from "react-dom";
import { submitReportAction } from "@/server/actions/reports";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea, Label } from "@/components/ui/input";

const REASONS = [
  { value: "BROKEN_DOWNLOAD", label: "Broken download" },
  { value: "INCORRECT_INFO", label: "Incorrect information" },
  { value: "FAKE_MAINTAINER", label: "Fake maintainer" },
  { value: "MALICIOUS_FILE", label: "Malicious file/link" },
  { value: "OUTDATED_ROM", label: "Outdated ROM" },
  { value: "INCORRECT_GUIDE", label: "Incorrect flashing guide" },
  { value: "SPAM", label: "Spam" },
  { value: "OTHER", label: "Other" },
];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Submitting…" : "Submit report"}
    </Button>
  );
}

function ReportForm({ romSlug }: { romSlug?: string }) {
  const [state, action] = React.useActionState(submitReportAction, undefined);

  if (state?.ok) {
    return (
      <p className="rounded-lg border border-success/40 bg-success/10 p-4 text-sm">
        Thank you — your report has been received and will be reviewed by a
        moderator.
      </p>
    );
  }

  return (
    <form action={action} className="space-y-3">
      {romSlug && <input type="hidden" name="romSlug" value={romSlug} />}
      <div>
        <Label htmlFor={`reason-${romSlug ?? "general"}`}>What is wrong?</Label>
        <Select name="reason" id={`reason-${romSlug ?? "general"}`} required defaultValue="BROKEN_DOWNLOAD">
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor={`details-${romSlug ?? "general"}`}>Details</Label>
        <Textarea
          id={`details-${romSlug ?? "general"}`}
          name="details"
          required
          minLength={5}
          maxLength={2000}
          placeholder="Describe the issue so maintainers can fix it…"
          rows={4}
        />
      </div>
      <div>
        <Label htmlFor={`email-${romSlug ?? "general"}`}>Contact email (optional)</Label>
        <Input id={`email-${romSlug ?? "general"}`} name="contactEmail" type="email" placeholder="you@example.com" />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">{state.error}</p>
      )}
      <SubmitButton />
    </form>
  );
}

export function ReportDialogTrigger({ romSlug }: { romSlug?: string }) {
  return (
    <details className="mt-6 rounded-lg border bg-card">
      <summary className="flex cursor-pointer select-none items-center gap-2 p-4 text-sm font-medium text-muted-foreground hover:text-foreground">
        <Flag className="size-4" /> Report this ROM
      </summary>
      <div className="border-t p-4">
        <p className="mb-3 text-xs text-muted-foreground">
          Reports are reviewed by moderators. Please do not use this form for
          support questions.
        </p>
        <ReportForm romSlug={romSlug} />
      </div>
    </details>
  );
}

export function GeneralReportSection() {
  return (
    <Card className="mx-auto max-w-xl p-6">
      <h1 className="text-lg font-semibold">Report an issue</h1>
      <p className="mb-4 text-sm text-muted-foreground">
        Found a broken download, incorrect guide or suspicious content? Let us know.
      </p>
      <GeneralReportForm />
    </Card>
  );
}

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-lg border bg-card ${className ?? ""}`}>{children}</div>;
}

function GeneralReportForm() {
  const [state, action] = React.useActionState(submitReportAction, undefined);
  if (state?.ok) {
    return (
      <p className="rounded-lg border border-success/40 bg-success/10 p-4 text-sm">
        Thank you — your report has been received and will be reviewed by a moderator.
      </p>
    );
  }
  return (
    <form action={action} className="space-y-3">
      <div>
        <Label htmlFor="g-reason">What is wrong?</Label>
        <Select name="reason" id="g-reason" required defaultValue="OTHER">
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="g-slug">ROM page (optional)</Label>
        <Input name="romSlug" id="g-slug" placeholder="e.g. lineageos-demo" />
      </div>
      <div>
        <Label htmlFor="g-details">Details</Label>
        <Textarea name="details" id="g-details" required minLength={5} rows={4} />
      </div>
      <div>
        <Label htmlFor="g-email">Contact email (optional)</Label>
        <Input name="contactEmail" id="g-email" type="email" />
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <SubmitButton />
    </form>
  );
}

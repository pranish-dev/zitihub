import { Check, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge, Alert, SeverityBadge } from "@/components/ui/badge";
import type { Prisma } from "@prisma/client";

export type WorkingList = Record<
  string,
  { working?: boolean; note?: string } | undefined
>;

export const WORKING_ITEMS: { key: string; label: string }[] = [
  { key: "wifi", label: "Wi-Fi" },
  { key: "bluetooth", label: "Bluetooth" },
  { key: "camera", label: "Camera" },
  { key: "audio", label: "Audio" },
  { key: "fingerprint", label: "Fingerprint" },
  { key: "nfc", label: "NFC" },
  { key: "mobileData", label: "Mobile data" },
  { key: "volte", label: "VoLTE" },
  { key: "gps", label: "GPS" },
  { key: "hotspot", label: "Hotspot" },
  { key: "usb", label: "USB" },
  { key: "display", label: "Display" },
];

type Issue = {
  id: string;
  title: string;
  description: string | null;
  severity: string;
  status: string;
};

export function WorkingSection({
  workingList,
}: {
  workingList: Prisma.JsonValue | null;
}) {
  const list =
    workingList && typeof workingList === "object" && !Array.isArray(workingList)
      ? (workingList as WorkingList)
      : null;

  const entries = WORKING_ITEMS.filter((item) => list?.[item.key] != null);
  const custom = Object.entries(list ?? {}).filter(
    ([k]) => !WORKING_ITEMS.some((w) => w.key === k),
  );

  if (entries.length === 0 && custom.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        The maintainer has not provided working/not-working information for this
        ROM.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {entries.map(({ key, label }) => {
          const entry = list![key];
          if (!entry) return null;
          return (
            <div
              key={key}
              className="flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2"
            >
              <span className="text-sm">{label}</span>
              {entry.working ? (
                <Check className="size-4 shrink-0 text-success" aria-label="Working" />
              ) : (
                <X className="size-4 shrink-0 text-destructive" aria-label="Not working" />
              )}
            </div>
          );
        })}
        {custom.map(([key, entry]) => (
          <div
            key={key}
            className="flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2"
          >
            <span className="min-w-0 truncate text-sm" title={key}>
              {entry?.note ? `${key} — ${entry.note}` : key}
            </span>
            {entry?.working !== false ? (
              <Check className="size-4 shrink-0 text-success" />
            ) : (
              <X className="size-4 shrink-0 text-destructive" />
            )}
          </div>
        ))}
      </div>

      {/* Notes under the grid */}
      <ul className="space-y-1 text-sm text-muted-foreground">
        {[...entries.map((e) => ({ ...e, ...list![e.key], label: e.label })),
          ...custom.map(([k, v]) => ({ key: k, label: k, ...(v ?? {}) }))]
          .filter((e) => e.note)
          .map((e) => (
            <li key={e.key}>
              <strong className="font-medium text-foreground">{e.label}:</strong>{" "}
              {e.note}
            </li>
          ))}
      </ul>
    </div>
  );
}

export function KnownIssuesSection({ issues }: { issues: Issue[] }) {
  if (issues.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No known issues reported.</p>
    );
  }
  return (
    <div className="space-y-3">
      {issues.map((issue) => (
        <Card key={issue.id} className="p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">{issue.title}</h3>
            <SeverityBadge severity={issue.severity} />
            <Badge tone={issue.status === "OPEN" ? "warning" : issue.status === "FIXED" ? "success" : "outline"}>
              {issue.status === "OPEN"
                ? "Open"
                : issue.status === "FIXED"
                  ? "Fixed"
                  : "Won't fix"}
            </Badge>
          </div>
          {issue.description && (
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {issue.description}
            </p>
          )}
        </Card>
      ))}
    </div>
  );
}

/** Spec table that only renders rows with actual values. */
export function SpecTable({
  rows,
}: {
  rows: [string, string | number | null | undefined][];
}) {
  const visible = rows.filter(
    ([, v]) => v !== null && v !== undefined && String(v).trim() !== "",
  );
  if (visible.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Not provided by maintainer.</p>
    );
  }
  return (
    <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
      {visible.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-sm font-medium text-muted-foreground">{k}</dt>
          <dd className="break-words text-sm">{String(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MarkdownHtml({ html }: { html: string }) {
  if (!html.trim()) {
    return <p className="text-sm text-muted-foreground">Not provided.</p>;
  }
  return (
    <div
      className="md-content text-sm"
      // Sanitized server-side via sanitize-html — see lib/sanitize.ts
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function GuideWarningBanner() {
  return (
    <Alert tone="danger" title="Read before flashing">
      Flashing firmware, recovery images, boot images, or ROMs can cause data
      loss or potentially make your device unbootable. Follow device-specific
      instructions carefully and verify files before flashing.
    </Alert>
  );
}

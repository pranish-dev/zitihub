import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { resolveReportAction } from "@/server/actions/admin";
import { formatDate } from "@/lib/utils";

const REASON_LABELS: Record<string, string> = {
  BROKEN_DOWNLOAD: "Broken download",
  INCORRECT_INFO: "Incorrect information",
  FAKE_MAINTAINER: "Fake maintainer",
  MALICIOUS_FILE: "Malicious file/link",
  OUTDATED_ROM: "Outdated ROM",
  INCORRECT_GUIDE: "Incorrect flashing guide",
  SPAM: "Spam",
  OTHER: "Other",
};

export default async function AdminReportsPage() {
  const reports = await db.report.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    include: {
      rom: { select: { name: true, slug: true } },
      reporter: { select: { displayName: true, username: true } },
    },
  });

  return (
    <div className="space-y-4">
      {reports.length === 0 && (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          No reports — all quiet.
        </Card>
      )}
      {reports.map((report) => (
        <Card key={report.id} className="p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={report.status === "OPEN" ? "warning" : report.status === "RESOLVED" ? "success" : "outline"}>
              {report.status}
            </Badge>
            <h3 className="font-medium">{REASON_LABELS[report.reason] ?? report.reason}</h3>
            <span className="text-xs text-muted-foreground">{formatDate(report.createdAt)}</span>
            {report.rom && (
              <a
                href={`/roms/${report.rom.slug}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-primary hover:underline"
              >
                {report.rom.name}
              </a>
            )}
          </div>

          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed">
            {report.details}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Reporter:{" "}
            {report.reporter ? (
              `${report.reporter.displayName} (@${report.reporter.username})`
            ) : (
              "anonymous"
            )}
            {report.contactEmail ? ` · contact: ${report.contactEmail}` : ""}
          </p>

          {report.resolutionNote && (
            <p className="mt-2 rounded border bg-secondary p-2 text-xs">
              Resolution: {report.resolutionNote}
            </p>
          )}

          {report.status === "OPEN" && (
            <form action={resolveReportAction} className="mt-4 flex flex-wrap items-end gap-2">
              <input type="hidden" name="reportId" value={report.id} />
              <label className="block flex-1 text-xs font-medium text-muted-foreground">
                Resolution note (internal)
                <input
                  name="note"
                  maxLength={1000}
                  className="mt-1 h-8 w-full rounded-md border bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-72"
                />
              </label>
              <button
                type="submit"
                name="action"
                value="resolve"
                className="h-8 cursor-pointer rounded-md bg-success/90 px-3 text-xs font-medium text-white hover:bg-success"
              >
                Mark resolved
              </button>
              <button
                type="submit"
                name="action"
                value="reject"
                className="h-8 cursor-pointer rounded-md border px-3 text-xs hover:bg-secondary"
              >
                Dismiss
              </button>
            </form>
          )}
        </Card>
      ))}
    </div>
  );
}

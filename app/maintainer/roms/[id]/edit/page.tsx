import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { getActiveDevices } from "@/server/queries";
import { RomEditForm } from "@/components/maintainer/rom-forms";
import {
  ReleaseForm,
  DownloadLinkForm,
  ChangelogForm,
  KnownIssueForm,
  GuideMetaForm,
  GuideStepForm,
  ScreenshotUploadForm,
  ScreenshotUrlForm,
} from "@/components/maintainer/content-forms";
import {
  deleteReleaseAction,
  deleteDownloadLinkAction,
  deleteChangelogAction,
  deleteKnownIssueAction,
} from "@/server/actions/rom-content";
import {
  deleteScreenshotAction,
  moveScreenshotAction,
  setCoverAction,
  deleteGuideStepAction,
  moveGuideStepAction,
} from "@/server/actions/screenshots-guide";
import {
  unpublishRomAction,
} from "@/server/actions/roms";
import { SubmitForReviewButton } from "@/components/maintainer/submit-review-button";
import { Badge, ChannelBadge, Alert } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatDate, STATUS_LABELS } from "@/lib/utils";

type EditorTab = "details" | "releases" | "screenshots" | "guide" | "issues" | "changelog";

export default async function EditRomPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; editVersion?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, sp] = await Promise.all([params, searchParams]);

  const rom = await db.rom.findUnique({
    where: { id },
    include: {
      versions: { orderBy: { createdAt: "desc" }, include: { downloads: true } },
      screenshots: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
      guide: { include: { steps: { orderBy: { stepNumber: "asc" } } } },
      changelogs: { orderBy: { date: "desc" } },
      knownIssues: { orderBy: { severity: "desc" } },
    },
  });

  if (!rom || (rom.maintainerId !== user.id && user.role !== "ADMIN")) notFound();

  const devices = await getActiveDevices();
  const tab = (["details", "releases", "screenshots", "guide", "issues", "changelog"] as EditorTab[]).includes(
    sp.tab as EditorTab,
  )
    ? (sp.tab as EditorTab)
    : "details";

  const tabs: [EditorTab, string][] = [
    ["details", "Details"],
    ["releases", `Releases & Downloads (${rom.versions.length})`],
    ["screenshots", `Screenshots (${rom.screenshots.length})`],
    ["guide", `Installation Guide (${rom.guide?.steps.length ?? 0})`],
    ["issues", `Known Issues (${rom.knownIssues.length})`],
    ["changelog", `Changelog (${rom.changelogs.length})`],
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold">{rom.name}</h2>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <Badge tone={statusTone(rom.status)}>{STATUS_LABELS[rom.status]}</Badge>
            <ChannelBadge channel={rom.channel} />
            Updated {formatDate(rom.updatedAt)}
          </div>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {(rom.status === "DRAFT" || rom.status === "REJECTED") && (
            <SubmitForReviewButton romId={rom.id} />
          )}
          {rom.status === "APPROVED" && (
            <form action={unpublishRomAction}>
              <input type="hidden" name="romId" value={rom.id} />
              <button type="submit" className="cursor-pointer rounded-md border px-3 py-1.5 text-sm hover:bg-secondary">
                Unpublish
              </button>
            </form>
          )}
        </div>
      </header>

      {rom.status === "REJECTED" && rom.rejectionReason && (
        <Alert tone="danger" title="Rejected by a moderator">
          {rom.rejectionReason}
        </Alert>
      )}
      {rom.status === "SUBMITTED" && (
        <Alert tone="info">
          Your listing is awaiting moderator review. You can continue editing
          while it is in the queue.
        </Alert>
      )}

      {/* Tabs */}
      <nav className="flex gap-1 overflow-x-auto border-b pb-2" aria-label="Editor sections">
        {tabs.map(([value, label]) => (
          <Link
            key={value}
            href={`/maintainer/roms/${rom.id}/edit?tab=${value}`}
            scroll={false}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-secondary ${
              tab === value ? "bg-secondary font-medium" : "text-muted-foreground"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {tab === "details" && (
        <RomEditForm
          devices={devices.map((d) => ({ id: d.id, name: d.name, codename: d.codename }))}
          defaults={{
            id: rom.id,
            name: rom.name,
            shortDescription: rom.shortDescription,
            logoUrl: rom.logoUrl ?? "",
            descriptionMarkdown: rom.description ?? "",
            featuresMarkdown: rom.featuresMarkdown ?? "",
            deviceId: rom.deviceId,
            channel: rom.channel,
            romType: rom.romType,
            androidVersion: rom.androidVersion ?? "",
            androidApiLevel: rom.androidApiLevel,
            securityPatch: rom.securityPatch ?? "",
            buildDate: toISODate(rom.buildDate),
            requiredFirmware: rom.requiredFirmware ?? "",
            bootloaderState: rom.bootloaderState ?? "",
            requiredRecovery: rom.requiredRecovery ?? "",
            vendorFirmware: rom.vendorFirmware ?? "",
            gappsRequirement: rom.gappsRequirement ?? "",
            recommendedRecovery: rom.recommendedRecovery ?? "",
            kernelInfo: rom.kernelInfo ?? "",
            selinuxStatus: rom.selinuxStatus ?? "",
            encryptionStatus: rom.encryptionStatus ?? "",
            otaSupport: rom.otaSupport ?? "",
            rootCompatibility: rom.rootCompatibility ?? "",
            integrityInfo: rom.integrityInfo ?? "",
            sourceWebsite: rom.sourceWebsite ?? "",
            sourceCodeUrl: rom.sourceCodeUrl ?? "",
            sourceRepo: rom.sourceRepo ?? "",
            issueTracker: rom.issueTracker ?? "",
            communityLink: rom.communityLink ?? "",
            seoTitle: rom.seoTitle ?? "",
            seoDescription: rom.seoDescription ?? "",
            workingList: (rom.workingList ?? null) as Record<string, { working: boolean }> | null,
          }}
        />
      )}

      {tab === "releases" && (
        <div className="space-y-8">
          <Card className="p-5">
            <h3 className="mb-4 font-semibold">Add release</h3>
            <ReleaseForm romId={rom.id} />
          </Card>

          <div className="space-y-4">
            {rom.versions.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No releases yet. A release with at least one download link is
                required before submission.
              </p>
            )}
            {rom.versions.map((v) => (
              <Card key={v.id} className="p-5">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge tone="secondary">{v.version}</Badge>
                  <span className="text-sm">{v.releaseType}</span>
                  {v.isLatest && <Badge tone="success">Latest</Badge>}
                  <form action={deleteReleaseAction} className="ml-auto">
                    <input type="hidden" name="romId" value={rom.id} />
                    <input type="hidden" name="versionId" value={v.id} />
                    <button type="submit" className="cursor-pointer rounded-md border border-destructive/40 px-2.5 py-1 text-xs text-destructive hover:bg-destructive/10">
                      Delete release
                    </button>
                  </form>
                </div>

                <details open={!v.isLatest}>
                  <summary className="cursor-pointer select-none text-sm text-muted-foreground">Edit release fields</summary>
                  <div className="pt-3">
                    <ReleaseForm
                      romId={rom.id}
                      versionId={v.id}
                      defaults={{
                        version: v.version,
                        releaseType: v.releaseType,
                        androidVersion: v.androidVersion ?? "",
                        securityPatch: v.securityPatch ?? "",
                        buildDate: toISODate(v.buildDate),
                        buildNumber: v.buildNumber ?? "",
                        fileSize: v.fileSize ?? "",
                        notes: v.notes ?? "",
                        firmwareRequirement: v.firmwareRequirement ?? "",
                        recoveryRequirement: v.recoveryRequirement ?? "",
                      }}
                    />
                  </div>
                </details>

                <div className="mt-4 border-t pt-4">
                  <h4 className="mb-2 text-sm font-semibold">
                    Download links ({v.downloads.length})
                  </h4>
                  {v.downloads.length > 0 && (
                    <ul className="space-y-2">
                      {v.downloads.map((dl) => (
                        <li key={dl.id} className="flex flex-wrap items-center gap-2 rounded-lg border p-3 text-sm">
                          <span className="min-w-0 flex-1 truncate">{dl.fileName}</span>
                          {dl.sha256 ? (
                            <code className="max-w-48 truncate rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px]" title={dl.sha256}>
                              SHA-256 ✓
                            </code>
                          ) : (
                            <Badge tone="warning">no checksum</Badge>
                          )}
                          <a href={`/api/download/${dl.id}`} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-foreground">
                            test link
                          </a>
                          <form action={deleteDownloadLinkAction}>
                            <input type="hidden" name="romId" value={rom.id} />
                            <input type="hidden" name="downloadId" value={dl.id} />
                            <button type="submit" className="cursor-pointer text-xs text-destructive hover:underline">
                              remove
                            </button>
                          </form>
                        </li>
                      ))}
                    </ul>
                  )}
                  <DownloadLinkForm romId={rom.id} versionId={v.id} />
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "screenshots" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div>
            {rom.screenshots.length === 0 ? (
              <p className="text-sm text-muted-foreground">No screenshots uploaded yet.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {rom.screenshots.map((s, i) => (
                  <li key={s.id} className="group relative overflow-hidden rounded-lg border bg-muted" style={{ aspectRatio: "9/19" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.url} alt={s.caption ?? `Screenshot ${i + 1}`} className="h-full w-full object-cover" />
                    {s.isCover && <Badge tone="warning" className="absolute left-2 top-2">Cover</Badge>}
                    <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/60 p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <MiniBtn formAction={moveScreenshotAction} romId={rom.id} screenshotId={s.id} dir="up" label="←" disabled={i === 0} />
                      <MiniBtn formAction={moveScreenshotAction} romId={rom.id} screenshotId={s.id} dir="down" label="→" disabled={i === rom.screenshots.length - 1} />
                      {!s.isCover && <MiniBtn formAction={setCoverAction} romId={rom.id} screenshotId={s.id} label="cover" />}
                      <MiniBtn formAction={deleteScreenshotAction} romId={rom.id} screenshotId={s.id} label="del" danger />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="space-y-4">
            <ScreenshotUploadForm romId={rom.id} />
            <ScreenshotUrlForm romId={rom.id} />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Uploaded files are validated by content type (PNG/JPEG/WebP magic
              bytes), size and extension — executables are rejected. External
              URLs must point directly at an image.
            </p>
          </div>
        </div>
      )}

      {tab === "guide" && (
        <div className="space-y-8">
          <Card className="p-5">
            <h3 className="mb-4 font-semibold">Guide settings</h3>
            <GuideMetaForm
              romId={rom.id}
              generalWarning={
                rom.guide?.generalWarning ??
                ""
              }
              prerequisitesMarkdown={rom.guide?.prerequisitesMarkdown ?? ""}
            />
          </Card>

          <Card className="p-5">
            <h3 className="mb-4 font-semibold">Add step</h3>
            <GuideStepForm romId={rom.id} />
          </Card>

          <ol className="space-y-3">
            {(rom.guide?.steps ?? []).map((step, i) => (
              <li key={step.id}>
                <Card className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="secondary">Step {step.stepNumber}</Badge>
                    <h4 className="font-medium">{step.title}</h4>
                    <div className="ml-auto flex items-center gap-1">
                      <StepBtn formAction={moveGuideStepAction} romId={rom.id} stepId={step.id} dir="up" label="↑" disabled={i === 0} />
                      <StepBtn formAction={moveGuideStepAction} romId={rom.id} stepId={step.id} dir="down" label="↓" disabled={i === (rom.guide?.steps.length ?? 0) - 1} />
                      <StepBtn formAction={deleteGuideStepAction} romId={rom.id} stepId={step.id} label="Delete" danger />
                    </div>
                  </div>
                  <details className="mt-3">
                    <summary className="cursor-pointer select-none text-sm text-muted-foreground">Edit step</summary>
                    <div className="pt-3">
                      <GuideStepForm
                        romId={rom.id}
                        stepId={step.id}
                        defaults={{
                          section: step.section,
                          title: step.title,
                          description: step.description ?? "",
                          command: step.command ?? "",
                          warning: step.warning ?? "",
                          note: step.note ?? "",
                        }}
                      />
                    </div>
                  </details>
                </Card>
              </li>
            ))}
            {(rom.guide?.steps.length ?? 0) === 0 && (
              <p className="text-sm text-muted-foreground">
                No steps yet — at least one step is required before submitting for review.
              </p>
            )}
          </ol>
        </div>
      )}

      {tab === "issues" && (
        <div className="space-y-8">
          <Card className="p-5">
            <h3 className="mb-4 font-semibold">Add known issue</h3>
            <KnownIssueForm romId={rom.id} />
          </Card>
          <div className="space-y-3">
            {rom.knownIssues.map((issue) => (
              <Card key={issue.id} className="p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={issue.severity === "HIGH" || issue.severity === "CRITICAL" ? "danger" : issue.severity === "MEDIUM" ? "warning" : "outline"}>
                    {issue.severity}
                  </Badge>
                  <h4 className="font-medium">{issue.title}</h4>
                  <form action={deleteKnownIssueAction} className="ml-auto">
                    <input type="hidden" name="romId" value={rom.id} />
                    <input type="hidden" name="issueId" value={issue.id} />
                    <button type="submit" className="cursor-pointer text-sm text-destructive hover:underline">
                      Delete
                    </button>
                  </form>
                </div>
                <details className="mt-3">
                  <summary className="cursor-pointer select-none text-sm text-muted-foreground">Edit issue</summary>
                  <div className="pt-3">
                    <KnownIssueForm
                      romId={rom.id}
                      issueId={issue.id}
                      defaults={{
                        title: issue.title,
                        description: issue.description ?? "",
                        severity: issue.severity,
                        status: issue.status,
                      }}
                    />
                  </div>
                </details>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "changelog" && (
        <div className="space-y-8">
          <Card className="p-5">
            <h3 className="mb-4 font-semibold">Add changelog entry</h3>
            <ChangelogForm romId={rom.id} />
          </Card>
          <div className="space-y-3">
            {rom.changelogs.map((cl) => (
              <Card key={cl.id} className="flex flex-wrap items-center gap-3 p-4">
                <Badge tone="secondary">{cl.version}</Badge>
                <span className="text-sm text-muted-foreground">{formatDate(cl.date)}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{cl.bodyMarkdown.split("\n")[0]}</span>
                <form action={deleteChangelogAction}>
                  <input type="hidden" name="romId" value={rom.id} />
                  <input type="hidden" name="changelogId" value={cl.id} />
                  <button type="submit" className="cursor-pointer text-sm text-destructive hover:underline">
                    Delete
                  </button>
                </form>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function toISODate(d: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

function statusTone(status: string): "success" | "info" | "danger" | "outline" {
  switch (status) {
    case "PUBLISHED": return "success";
    case "SUBMITTED": return "info";
    case "APPROVED": return "info";
    case "REJECTED": return "danger";
    default: return "outline";
  }
}

function MiniBtn({
  formAction,
  romId,
  screenshotId,
  dir,
  label,
  danger,
  disabled,
}: {
  formAction: (formData: FormData) => Promise<void>;
  romId: string;
  screenshotId: string;
  dir?: string;
  label: string;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <form action={formAction}>
      <input type="hidden" name="romId" value={romId} />
      <input type="hidden" name="screenshotId" value={screenshotId} />
      {dir && <input type="hidden" name="dir" value={dir} />}
      <button
        type="submit"
        disabled={disabled}
        className={`cursor-pointer rounded px-1.5 py-0.5 text-[11px] text-white/90 hover:bg-white/20 ${
          danger ? "bg-destructive/80" : "bg-white/10"
        } ${disabled ? "opacity-30" : ""}`}
      >
        {label}
      </button>
    </form>
  );
}

function StepBtn({
  formAction,
  romId,
  stepId,
  dir,
  label,
  danger,
  disabled,
}: {
  formAction: (formData: FormData) => Promise<void>;
  romId: string;
  stepId: string;
  dir?: string;
  label: string;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <form action={formAction}>
      <input type="hidden" name="romId" value={romId} />
      <input type="hidden" name="stepId" value={stepId} />
      {dir && <input type="hidden" name="dir" value={dir} />}
      <button
        type="submit"
        disabled={disabled}
        className={`cursor-pointer rounded-md border px-2 py-1 text-xs hover:bg-secondary ${
          danger ? "border-destructive/40 text-destructive" : ""
        } ${disabled ? "opacity-30" : ""}`}
      >
        {label}
      </button>
    </form>
  );
}

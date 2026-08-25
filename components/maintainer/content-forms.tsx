"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import {
  saveReleaseAction,
  addDownloadLinkAction,
  addChangelogAction,
  saveKnownIssueAction,
} from "@/server/actions/rom-content";
import { saveGuideMetaAction, addGuideStepAction, updateGuideStepAction } from "@/server/actions/screenshots-guide";
import { uploadScreenshotAction, addScreenshotUrlAction } from "@/server/actions/screenshots-guide";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea, Label } from "@/components/ui/input";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving…" : label}
    </Button>
  );
}

export function ReleaseForm({
  romId,
  versionId,
  defaults,
}: {
  romId: string;
  versionId?: string;
  defaults?: {
    version?: string;
    releaseType?: string;
    androidVersion?: string;
    securityPatch?: string;
    buildDate?: string;
    buildNumber?: string;
    fileSize?: string;
    notes?: string;
    firmwareRequirement?: string;
    recoveryRequirement?: string;
  };
}) {
  const [state, action] = React.useActionState(saveReleaseAction, undefined);
  const key = versionId ?? "new";

  return (
    <form key={key} action={action} className="space-y-3">
      <input type="hidden" name="romId" value={romId} />
      {versionId && <input type="hidden" name="versionId" value={versionId} />}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div><Label>Version *</Label><Input name="version" required defaultValue={defaults?.version} placeholder="1.0" /></div>
        <div>
          <Label>Type</Label>
          <Select name="releaseType" defaultValue={defaults?.releaseType ?? "STABLE"}>
            <option value="STABLE">Stable</option>
            <option value="BETA">Beta</option>
            <option value="EXPERIMENTAL">Experimental</option>
            <option value="UNOFFICIAL">Unofficial</option>
          </Select>
        </div>
        <div><Label>Android version</Label><Input name="androidVersion" defaultValue={defaults?.androidVersion} /></div>
        <div><Label>Security patch</Label><Input name="securityPatch" defaultValue={defaults?.securityPatch} /></div>
        <div><Label>Build date</Label><Input name="buildDate" type="date" defaultValue={defaults?.buildDate} /></div>
        <div><Label>Build number</Label><Input name="buildNumber" defaultValue={defaults?.buildNumber} /></div>
        <div><Label>File size</Label><Input name="fileSize" placeholder="~1.8 GB" defaultValue={defaults?.fileSize} /></div>
        <div><Label>Firmware requirement</Label><Input name="firmwareRequirement" defaultValue={defaults?.firmwareRequirement} /></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label>Recovery requirement</Label><Input name="recoveryRequirement" defaultValue={defaults?.recoveryRequirement} /></div>
      </div>
      <div>
        <Label>Release notes (Markdown)</Label>
        <Textarea name="notesMarkdown" rows={4} defaultValue={defaults?.notes} />
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <Submit label={versionId ? "Save release" : "Add release"} />
    </form>
  );
}

export function DownloadLinkForm({ romId, versionId }: { romId: string; versionId: string }) {
  const [state, action] = React.useActionState(addDownloadLinkAction, undefined);
  return (
    <form action={action} className="mt-3 space-y-3 rounded-lg border p-4">
      <input type="hidden" name="romId" value={romId} />
      <input type="hidden" name="versionId" value={versionId} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div><Label>File name *</Label><Input name="fileName" required placeholder="rom-1.0.zip" /></div>
        <div className="lg:col-span-2"><Label>Download URL * (external)</Label><Input name="url" type="url" required placeholder="https://…" /></div>
        <div><Label>Mirror URL</Label><Input name="mirrorUrl" type="url" /></div>
        <div className="lg:col-span-2"><Label>SHA-256</Label><Input name="sha256" placeholder="64 hex chars" /></div>
        <div className="lg:col-span-2"><Label>MD5 (optional)</Label><Input name="md5" placeholder="32 hex chars" /></div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <Submit label="Add download link" />
    </form>
  );
}

export function ChangelogForm({ romId }: { romId: string }) {
  const [state, action] = React.useActionState(addChangelogAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="romId" value={romId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label>Version *</Label><Input name="version" required /></div>
        <div><Label>Date (optional)</Label><Input name="date" type="date" /></div>
      </div>
      <div><Label>What changed *</Label><Textarea name="bodyMarkdown" required rows={4} placeholder={"- Fixed X\n- Added Y"} /></div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <Submit label="Add changelog entry" />
    </form>
  );
}

export function KnownIssueForm({
  romId,
  issueId,
  defaults,
}: {
  romId: string;
  issueId?: string;
  defaults?: { title?: string; description?: string; severity?: string; status?: string };
}) {
  const [state, action] = React.useActionState(saveKnownIssueAction, undefined);
  return (
    <form key={issueId ?? "new"} action={action} className="space-y-3">
      <input type="hidden" name="romId" value={romId} />
      {issueId && <input type="hidden" name="issueId" value={issueId} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2"><Label>Title *</Label><Input name="title" required defaultValue={defaults?.title} /></div>
        <div>
          <Label>Severity</Label>
          <Select name="severity" defaultValue={defaults?.severity ?? "MEDIUM"}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </Select>
        </div>
      </div>
      <div><Label>Description</Label><Textarea name="description" rows={2} defaultValue={defaults?.description} /></div>
      <div className="sm:w-48">
        <Label>Status</Label>
        <Select name="status" defaultValue={defaults?.status ?? "OPEN"}>
          <option value="OPEN">Open</option>
          <option value="FIXED">Fixed</option>
          <option value="WONT_FIX">Won&apos;t fix</option>
        </Select>
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <Submit label={issueId ? "Save issue" : "Add known issue"} />
    </form>
  );
}

export function GuideMetaForm({
  romId,
  generalWarning,
  prerequisitesMarkdown,
}: {
  romId: string;
  generalWarning: string;
  prerequisitesMarkdown: string;
}) {
  const [state, action] = React.useActionState(saveGuideMetaAction, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="romId" value={romId} />
      <div>
        <Label>General warning shown at the top of the guide</Label>
        <Textarea name="generalWarning" rows={3} defaultValue={generalWarning}
          placeholder="e.g. This guide wipes data. Verify your firmware version before proceeding." />
      </div>
      <div>
        <Label>Prerequisites (Markdown)</Label>
        <Textarea name="prerequisitesMarkdown" rows={4} defaultValue={prerequisitesMarkdown}
          placeholder={"- Unlocked bootloader\n- 60% battery"} />
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <Submit label="Save guide settings" />
    </form>
  );
}

const STEP_SECTIONS = [
  ["PREREQUISITES", "Prerequisites"], ["BACKUP", "Backup"], ["BOOTLOADER", "Bootloader"],
  ["FIRMWARE", "Firmware"], ["RECOVERY", "Recovery"], ["INSTALLATION", "Installation"],
  ["FIRST_BOOT", "First boot"], ["POST_INSTALL", "Post-installation"],
  ["TROUBLESHOOTING", "Troubleshooting"], ["OPTIONAL", "Optional"], ["WARNING", "Warning"],
] as const;

export function GuideStepForm({
  romId,
  stepId,
  defaults,
}: {
  romId: string;
  stepId?: string;
  defaults?: {
    section?: string;
    title?: string;
    description?: string;
    command?: string;
    warning?: string;
    note?: string;
  };
}) {
  const [state, action] = React.useActionState(
    stepId ? updateGuideStepAction : addGuideStepAction,
    undefined,
  );
  return (
    <form key={stepId ?? "new"} action={action} className="space-y-3">
      <input type="hidden" name="romId" value={romId} />
      {stepId && <input type="hidden" name="stepId" value={stepId} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2"><Label>Title *</Label><Input name="title" required defaultValue={defaults?.title} /></div>
        <div>
          <Label>Section</Label>
          <Select name="section" defaultValue={defaults?.section ?? "INSTALLATION"}>
            {STEP_SECTIONS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </Select>
        </div>
      </div>
      <div><Label>Description (Markdown)</Label><Textarea name="description" rows={3} defaultValue={defaults?.description} /></div>
      <div>
        <Label>Command / code block</Label>
        <Textarea name="command" rows={3} className="font-mono text-xs" defaultValue={defaults?.command}
          placeholder="fastboot flash boot boot.img" />
        <p className="mt-1 text-xs text-muted-foreground">
          Rendered as a copyable code block. Never executed — display only.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><Label>Warning (red box)</Label><Textarea name="warning" rows={2} defaultValue={defaults?.warning} /></div>
        <div><Label>Note (blue box)</Label><Textarea name="note" rows={2} defaultValue={defaults?.note} /></div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      <Submit label={stepId ? "Save step" : "Add step"} />
    </form>
  );
}

export function ScreenshotUploadForm({ romId }: { romId: string }) {
  const [state, action] = React.useActionState(uploadScreenshotAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-lg border bg-card p-4">
      <input type="hidden" name="romId" value={romId} />
      <div>
        <Label>Screenshot file (PNG/JPEG/WebP, max 5 MB)</Label>
        <Input name="file" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" required />
      </div>
      <div>
        <Label>Caption (optional)</Label>
        <Input name="caption" maxLength={150} placeholder="Homescreen" />
      </div>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state?.ok && <p className="text-sm text-success">Uploaded.</p>}
      <Submit label="Upload screenshot" />
    </form>
  );
}

export function ScreenshotUrlForm({ romId }: { romId: string }) {
  const [state, action] = React.useActionState(addScreenshotUrlAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-lg border bg-card p-4">
      <input type="hidden" name="romId" value={romId} />
      <div>
        <Label>Image URL</Label>
        <Input name="url" type="url" required placeholder="https://…/screenshot.png" />
      </div>
      <div>
        <Label>Caption (optional)</Label>
        <Input name="caption" maxLength={150} placeholder="Homescreen" />
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        For screenshots hosted elsewhere (imgur, GitHub, your own server…).
        The link must point directly to an image file.
      </p>
      {state?.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state?.ok && <p className="text-sm text-success">Added.</p>}
      <Submit label="Add screenshot by URL" />
    </form>
  );
}

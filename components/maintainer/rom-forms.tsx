"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { createRomAction, updateRomAction } from "@/server/actions/roms";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea, Label } from "@/components/ui/input";

const WORKING_KEYS = [
  ["wifi", "Wi-Fi"], ["bluetooth", "Bluetooth"], ["camera", "Camera"],
  ["audio", "Audio"], ["fingerprint", "Fingerprint"], ["nfc", "NFC"],
  ["mobileData", "Mobile data"], ["volte", "VoLTE"], ["gps", "GPS"],
  ["hotspot", "Hotspot"], ["usb", "USB"], ["display", "Display"],
] as const;

type DeviceOption = { id: string; name: string; codename: string };

export type RomDefaults = {
  id?: string;
  name?: string;
  shortDescription?: string;
  logoUrl?: string;
  descriptionMarkdown?: string;
  featuresMarkdown?: string;
  deviceId?: string;
  channel?: string;
  romType?: string;
  androidVersion?: string;
  androidApiLevel?: number | null;
  securityPatch?: string;
  buildDate?: string;
  requiredFirmware?: string;
  bootloaderState?: string;
  requiredRecovery?: string;
  vendorFirmware?: string;
  gappsRequirement?: string;
  recommendedRecovery?: string;
  kernelInfo?: string;
  selinuxStatus?: string;
  encryptionStatus?: string;
  otaSupport?: string;
  rootCompatibility?: string;
  integrityInfo?: string;
  sourceWebsite?: string;
  sourceCodeUrl?: string;
  sourceRepo?: string;
  issueTracker?: string;
  communityLink?: string;
  seoTitle?: string;
  seoDescription?: string;
  workingList?: Record<string, { working: boolean; note?: string }> | null;
};

function SaveButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? "Saving…" : label}
    </Button>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label>{label}</Label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function RomCreateForm({ devices }: { devices: DeviceOption[] }) {
  const [state, action] = React.useActionState(createRomAction, undefined);
  const router = useRouter();

  React.useEffect(() => {
    if (state?.ok && state.slug) router.push(`/maintainer/roms/${state.slug}/edit`);
  }, [state?.ok, state?.slug, router]);

  return (
    <form action={action} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="ROM name *">
          <Input name="name" required minLength={2} maxLength={80} placeholder="e.g. LineageOS" />
        </Field>
        <Field label="Device *">
          <Select name="deviceId" required>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.codename})
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Short description *" hint="One or two sentences shown on cards and search results.">
        <Textarea name="shortDescription" required minLength={10} maxLength={200} rows={2} />
      </Field>

      {state?.error && (
        <p role="alert" className="text-sm text-destructive">{state.error}</p>
      )}
      <SaveButton label="Create draft" />
      <p className="text-xs text-muted-foreground">
        The listing is created as a private draft. You&apos;ll be able to fill in
        the rest and submit for approval.
      </p>
    </form>
  );
}

export function RomEditForm({
  defaults,
  devices,
}: {
  defaults: RomDefaults;
  devices: DeviceOption[];
}) {
  const [state, action] = React.useActionState(updateRomAction, undefined);
  const [working, setWorking] = React.useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const [k] of WORKING_KEYS) {
      initial[k] = defaults.workingList?.[k]?.working ?? false;
    }
    return initial;
  });

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="romId" value={defaults.id} />

      {/* ── Essentials ────────────────────────────────────────────
          The only fields a maintainer normally needs. Everything else
          is optional and collapsed below. */}
      <Section title="Essentials">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="ROM name *">
            <Input name="name" required minLength={2} maxLength={80} defaultValue={defaults.name} />
          </Field>
          <Field label="Device *">
            <Select name="deviceId" required defaultValue={defaults.deviceId}>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name} ({d.codename})</option>
              ))}
            </Select>
          </Field>
          <Field label="Channel">
            <Select name="channel" defaultValue={defaults.channel ?? "BETA"}>
              <option value="STABLE">Stable</option>
              <option value="BETA">Beta</option>
              <option value="UNOFFICIAL">Unofficial</option>
              <option value="EXPERIMENTAL">Experimental</option>
              <option value="DISCONTINUED">Discontinued</option>
            </Select>
          </Field>
          <Field label="ROM type">
            <Select name="romType" defaultValue={defaults.romType ?? "AOSP"}>
              <option value="AOSP">AOSP</option>
              <option value="LINEAGE_BASED">LineageOS-based</option>
              <option value="PIXEL_BASED">Pixel-based</option>
              <option value="HYPEROS_BASED">HyperOS-based</option>
              <option value="ONEUI_BASED">OneUI-based</option>
              <option value="OTHER">Other</option>
            </Select>
          </Field>
        </div>
        <Field label="Short description *" hint="Shown on cards and search results. Max 200 chars.">
          <Textarea name="shortDescription" required minLength={10} maxLength={200} rows={2}
            defaultValue={defaults.shortDescription} />
        </Field>
        <Field label="Banner image URL" hint="Shown as the big cover on cards and as the banner at the top of your ROM page. Leave empty to use a cover-flagged screenshot instead.">
          <Input name="logoUrl" type="url" placeholder="https://i.imgur.com/…png" defaultValue={defaults.logoUrl} />
        </Field>
        <Field label="Android version *" hint="Required before submitting for review.">
          <Input name="androidVersion" placeholder="16" defaultValue={defaults.androidVersion} />
        </Field>
        <Field label="Notes (Markdown)" hint="The main description of your ROM — changes, install notes, credits, warnings. Sanitized before display.">
          <Textarea name="descriptionMarkdown" rows={10} defaultValue={defaults.descriptionMarkdown}
            placeholder={"Describe your ROM…\n\n**Bold**, lists, links and warnings all work."} />
        </Field>
      </Section>

      {/* ── Advanced (all optional) ─────────────────────────────── */}
      <details className="group rounded-lg border bg-card">
        <summary className="cursor-pointer select-none p-4 text-sm font-semibold">
          Advanced options{" "}
          <span className="font-normal text-muted-foreground">
            (features list, build info, requirements, links, SEO — all optional)
          </span>
        </summary>
        <div className="space-y-8 border-t p-5">

          <Section title="Features">
            <Field label="Features (Markdown list)">
              <Textarea name="featuresMarkdown" rows={5} defaultValue={defaults.featuresMarkdown}
                placeholder={"- Feature one\n- Feature two"} />
            </Field>
          </Section>

          <Section title="Build Information">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="API level"><Input name="androidApiLevel" type="number" min={0} max={99} defaultValue={defaults.androidApiLevel ?? ""} /></Field>
              <Field label="Security patch"><Input name="securityPatch" placeholder="2025-07-05" defaultValue={defaults.securityPatch} /></Field>
              <Field label="Build date"><Input name="buildDate" type="date" defaultValue={defaults.buildDate} /></Field>
            </div>
          </Section>

          <Section title="Device Requirements">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Required firmware"><Input name="requiredFirmware" defaultValue={defaults.requiredFirmware} /></Field>
              <Field label="Bootloader state"><Input name="bootloaderState" placeholder="Unlocked bootloader required" defaultValue={defaults.bootloaderState} /></Field>
              <Field label="Required recovery"><Input name="requiredRecovery" defaultValue={defaults.requiredRecovery} /></Field>
              <Field label="Vendor firmware"><Input name="vendorFirmware" defaultValue={defaults.vendorFirmware} /></Field>
              <Field label="GApps requirement"><Input name="gappsRequirement" placeholder="Optional / included / none" defaultValue={defaults.gappsRequirement} /></Field>
              <Field label="Recommended recovery"><Input name="recommendedRecovery" defaultValue={defaults.recommendedRecovery} /></Field>
              <Field label="Kernel information"><Input name="kernelInfo" defaultValue={defaults.kernelInfo} /></Field>
            </div>
          </Section>

          <Section title="Technical Status">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="SELinux status"><Input name="selinuxStatus" placeholder="Enforcing" defaultValue={defaults.selinuxStatus} /></Field>
              <Field label="Encryption status"><Input name="encryptionStatus" defaultValue={defaults.encryptionStatus} /></Field>
              <Field label="OTA support"><Input name="otaSupport" defaultValue={defaults.otaSupport} /></Field>
              <Field label="Root compatibility"><Input name="rootCompatibility" defaultValue={defaults.rootCompatibility} /></Field>
              <Field label="SafetyNet / Play Integrity"><Input name="integrityInfo" defaultValue={defaults.integrityInfo} /></Field>
            </div>
            <p className="text-xs text-muted-foreground">
              Leave fields empty if not applicable — empty fields are hidden on the
              public page. Never guess values.
            </p>
          </Section>

          <Section title="Working / Not Working">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {WORKING_KEYS.map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm hover:bg-secondary/50">
                  <input
                    type="checkbox"
                    checked={working[key]}
                    onChange={(e) => setWorking((w) => ({ ...w, [key]: e.target.checked }))}
                    className="size-4 accent-[var(--primary)]"
                  />
                  {label}
                </label>
              ))}
            </div>
            <input
              type="hidden"
              name="workingList"
              value={JSON.stringify(Object.fromEntries(WORKING_KEYS.map(([k]) => [k, { working: working[k] }])))}
            />
          </Section>

          <Section title="Links">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Website"><Input name="sourceWebsite" type="url" defaultValue={defaults.sourceWebsite} /></Field>
              <Field label="Source code URL"><Input name="sourceCodeUrl" type="url" defaultValue={defaults.sourceCodeUrl} /></Field>
              <Field label="Source repository (label)"><Input name="sourceRepo" placeholder="github.com/org/android_kernel_xxx" defaultValue={defaults.sourceRepo} /></Field>
              <Field label="Issue tracker"><Input name="issueTracker" type="url" defaultValue={defaults.issueTracker} /></Field>
              <Field label="Community link (Telegram/Discord/XDA)"><Input name="communityLink" type="url" defaultValue={defaults.communityLink} /></Field>
            </div>
          </Section>

          <Section title="SEO">
            <div className="grid gap-4">
              <Field label="SEO title" hint="Max 70 characters. Defaults to the ROM name.">
                <Input name="seoTitle" maxLength={70} defaultValue={defaults.seoTitle} />
              </Field>
              <Field label="Meta description" hint="Max 160 characters.">
                <Input name="seoDescription" maxLength={160} defaultValue={defaults.seoDescription} />
              </Field>
            </div>
          </Section>

        </div>
      </details>

      {state?.error && (
        <p role="alert" className="text-sm text-destructive">{state.error}</p>
      )}
      {state?.ok && (
        <p className="text-sm text-success">Saved.</p>
      )}
      <div className="sticky bottom-4 rounded-lg border bg-card p-3 shadow-lg backdrop-blur">
        <SaveButton label="Save changes" />
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-lg border bg-card p-5">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

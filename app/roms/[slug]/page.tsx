import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Download,
  CalendarDays,
  ShieldCheck,
  Star,
  ExternalLink,
  TriangleAlert,
} from "lucide-react";
import { getRomBySlug } from "@/server/queries";
import { RomLogo } from "@/components/rom/rom-card";
import {
  Badge,
  ChannelBadge,
  Alert,
  MaintainerBadgeChip,
} from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { ScreenshotLightbox } from "@/components/screenshots/screenshot-lightbox";
import { CopyButton } from "@/components/site/copy-button";
import {
  WorkingSection,
  KnownIssuesSection,
  SpecTable,
  MarkdownHtml,
  GuideWarningBanner,
} from "@/components/rom/rom-sections";
import { ActiveSectionTracker, Section } from "@/components/rom/rom-tabs";
import { CommentSection } from "@/components/comments/comment-section";
import { ReportDialogTrigger } from "@/components/reports/report-form";
import { formatDate, formatNumber } from "@/lib/utils";
import { renderMarkdown } from "@/lib/sanitize";

export async function generateMetadata({
  params,
}: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const rom = await getRomBySlug(slug);
  if (!rom) return { title: "ROM not found" };

  const cover = rom.screenshots.find((s) => s.isCover) ?? rom.screenshots[0];
  return {
    title: rom.seoTitle || `${rom.name} — ${rom.device.name}`,
    description:
      rom.seoDescription ||
      `${rom.shortDescription} Android ${rom.androidVersion ?? "?"} · by ${rom.maintainer.displayName}`,
    alternates: { canonical: `/roms/${rom.slug}` },
    openGraph: {
      title: rom.seoTitle || rom.name,
      description: rom.shortDescription,
      images: cover ? [{ url: cover.url }] : undefined,
    },
  };
}

export default async function RomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rom = await getRomBySlug(slug);
  if (!rom) notFound();

  const latest = rom.versions.find((v) => v.isLatest);
  const sectionIds = [
    "overview",
    ...(rom.featuresMarkdown ? ["features"] : []),
    "working",
    "releases",
    ...(rom.screenshots.length > 0 ? ["screenshots"] : []),
    "downloads",
    ...(rom.guide && rom.guide.steps.length > 0 ? ["installation"] : []),
    ...(rom.changelogs.length > 0 ? ["changelog"] : []),
    "maintainer",
    "comments",
  ];

  return (
    <div>
      {/* Header */}
      <div className="border-b bg-gradient-to-b from-primary/[0.06] to-transparent">
        <div className="mx-auto shell px-4 pb-10 pt-6 sm:pt-8">
          {rom.logoUrl ? (
            <div className="relative mb-6 aspect-[16/6] w-full overflow-hidden rounded-xl border bg-muted shadow-sm sm:aspect-[21/9]">
              {/* eslint-disable-next-line @next/next/no-img-element -- external maintainer-hosted URLs */}
              <img
                src={rom.logoUrl}
                alt={`${rom.name} banner`}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="mb-6">
              <RomLogo name={rom.name} size={80} />
            </div>
          )}
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h1 className="text-3xl font-bold tracking-tight">{rom.name}</h1>
              <p className="mt-1 max-w-2xl text-muted-foreground">{rom.shortDescription}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Badge tone="secondary">{rom.androidVersion ?? "Android ?"}</Badge>
                </span>
                <ChannelBadge channel={rom.channel} />
                {rom.isVerified && (
                  <Badge tone="info">
                    <ShieldCheck className="size-3.5" /> Admin verified
                  </Badge>
                )}
                {rom.isFeatured && (
                  <Badge tone="warning">
                    <Star className="size-3.5" /> Featured
                  </Badge>
                )}
                <span>Updated {formatDate(rom.updatedAt)}</span>
                <span className="inline-flex items-center gap-1">
                  <Download className="size-4" /> {formatNumber(rom.downloadCount)} downloads
                </span>
              </div>
            </div>
            {latest && latest.downloads.length > 0 && (
              <div className="sm:ml-auto">
                <ButtonLink href={`/api/download/${latest.downloads[0].id}`} size="lg" prefetch={false}>
                  <Download /> Download {latest.version}
                </ButtonLink>
              </div>
            )}
          </div>
        </div>
      </div>

      <ActiveSectionTracker ids={sectionIds} />

      <div className="mx-auto shell px-4 pb-16">
        <Alert tone="warning" className="mb-8">
          Always verify the SHA-256 checksum before flashing any file. ZitiHub is
          an information directory and does not host or validate ROM binaries.
        </Alert>

        {/* Overview */}
        <Section id="overview" title="Overview">
          <MarkdownHtml html={rom.description ?? ""} />
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <SpecTable
              rows={[
                ["ROM type", labelType(rom.romType)],
                ["Channel", channelLabel(rom.channel)],
                ["Android version", rom.androidVersion],
                ["API level", rom.androidApiLevel],
                ["Security patch", rom.securityPatch],
                ["Build date", formatDate(rom.buildDate)],
                ["Kernel", rom.kernelInfo],
                ["SELinux", rom.selinuxStatus],
                ["Encryption", rom.encryptionStatus],
                ["OTA support", rom.otaSupport],
                ["Root compatibility", rom.rootCompatibility],
                ["Play Integrity", rom.integrityInfo],
              ]}
            />
            <SpecTable
              rows={[
                ["Required firmware", rom.requiredFirmware],
                ["Bootloader state", rom.bootloaderState],
                ["Required recovery", rom.requiredRecovery],
                ["Vendor firmware", rom.vendorFirmware],
                ["GApps requirement", rom.gappsRequirement],
                ["Recommended recovery", rom.recommendedRecovery],
                ["Source code", rom.sourceRepo],
                ["Issue tracker", rom.issueTracker],
              ]}
            />
          </div>
          {(rom.sourceWebsite || rom.sourceCodeUrl || rom.communityLink || rom.issueTracker) && (
            <div className="mt-6 flex flex-wrap gap-2">
              {[
                { url: rom.sourceWebsite, label: "Website" },
                { url: rom.sourceCodeUrl, label: "Source code" },
                { url: rom.communityLink, label: "Community" },
                { url: rom.issueTracker, label: "Issues" },
              ]
                .filter((l) => l.url)
                .map((l) => (
                  <a
                    key={l.label}
                    href={l.url!}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors hover:bg-secondary"
                  >
                    {l.label} <ExternalLink className="size-3.5" />
                  </a>
                ))}
            </div>
          )}
        </Section>

        {/* Features */}
        {rom.featuresMarkdown && (
          <Section id="features" title="Features">
            <MarkdownHtml html={renderFeatures(rom.featuresMarkdown!)} />
          </Section>
        )}

        {/* Working / Known Issues */}
        <Section id="working" title="Working / Not Working">
          <WorkingSection workingList={rom.workingList} />
          {rom.knownIssues.length > 0 && (
            <>
              <h3 className="mb-3 mt-8 font-semibold">Known Issues</h3>
              <KnownIssuesSection issues={rom.knownIssues} />
            </>
          )}
        </Section>

        {/* Releases */}
        <Section id="releases" title="Releases">
          {latest ? (
            <Card className="mb-4 border-primary/40 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="success">Latest</Badge>
                <h3 className="text-lg font-semibold">{latest.version}</h3>
                <ChannelBadge
                  channel={
                    latest.releaseType === "STABLE"
                      ? "STABLE"
                      : latest.releaseType === "BETA"
                        ? "BETA"
                        : latest.releaseType === "EXPERIMENTAL"
                          ? "EXPERIMENTAL"
                          : "UNOFFICIAL"
                  }
                />
              </div>
              <div className="mt-3 grid gap-x-8 sm:grid-cols-[auto_1fr]">
                <SpecTable
                  rows={[
                    ["Android version", latest.androidVersion],
                    ["Security patch", latest.securityPatch],
                    ["Build date", formatDate(latest.buildDate)],
                    ["Build number", latest.buildNumber],
                    ["File size", latest.fileSize],
                    ["Firmware requirement", latest.firmwareRequirement],
                    ["Recovery requirement", latest.recoveryRequirement],
                  ]}
                />
              </div>
              {latest.notes && (
                <div className="mt-4 rounded-lg bg-secondary p-4">
                  <MarkdownHtml html={latest.notes} />
                </div>
              )}
            </Card>
          ) : (
            <p className="text-sm text-muted-foreground">No releases published yet.</p>
          )}

          {rom.versions.filter((v) => !v.isLatest).length > 0 && (
            <details className="rounded-lg border">
              <summary className="cursor-pointer select-none p-4 text-sm font-medium">
                Older releases ({rom.versions.length - 1})
              </summary>
              <div className="border-t p-4 pt-0">
                {rom.versions
                  .filter((v) => !v.isLatest)
                  .map((v) => (
                    <div key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                      <Badge tone="secondary">{v.version}</Badge>
                      <span>{v.releaseType}</span>
                      <span className="text-muted-foreground">{formatDate(v.buildDate ?? v.createdAt)}</span>
                      {v.fileSize && <span className="text-muted-foreground">{v.fileSize}</span>}
                    </div>
                  ))}
              </div>
            </details>
          )}
        </Section>

        {/* Screenshots */}
        {rom.screenshots.length > 0 && (
          <Section id="screenshots" title="Screenshots">
            <ScreenshotLightbox
              images={rom.screenshots.map((s) => ({
                id: s.id,
                url: s.url,
                caption: s.caption,
              }))}
            />
          </Section>
        )}

        {/* Downloads */}
        <Section id="downloads" title="Downloads">
          {rom.versions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No downloads available.</p>
          ) : (
            <div className="space-y-6">
              {rom.versions.map((version) =>
                version.downloads.length === 0 ? null : (
                  <div key={version.id}>
                    <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                      <Badge tone="secondary">{version.version}</Badge>
                      {version.isLatest && <Badge tone="success">Latest</Badge>}
                    </h3>
                    <div className="space-y-2">
                      {version.downloads.map((dl) => (
                        <Card key={dl.id} className="flex flex-wrap items-center gap-3 p-4">
                          <Download className="size-4 shrink-0 text-primary" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{dl.fileName}</p>
                            <p className="text-xs text-muted-foreground">
                              Added {formatDate(dl.createdAt)}
                              {dl.clickCount > 0 && ` · ${formatNumber(dl.clickCount)} downloads`}
                            </p>
                            {(dl.sha256 || dl.md5) && (
                              <div className="mt-2 space-y-1 overflow-hidden">
                                {dl.sha256 && (
                                  <ChecksumRow label="SHA-256" value={dl.sha256} />
                                )}
                                {dl.md5 && <ChecksumRow label="MD5" value={dl.md5} />}
                              </div>
                            )}
                          </div>
                          <ButtonLink href={`/api/download/${dl.id}`} prefetch={false} size="sm">
                            Download
                          </ButtonLink>
                          {dl.mirrorUrl && (
                            <a
                              href={dl.mirrorUrl}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              className="inline-flex h-8 items-center rounded-md border px-3 text-xs hover:bg-secondary"
                            >
                              Mirror
                            </a>
                          )}
                        </Card>
                      ))}
                    </div>
                  </div>
                ),
              )}
              <p className="text-xs leading-relaxed text-muted-foreground">
                Download links point to external hosts provided by the maintainer.
                ZitiHub cannot guarantee their safety or availability. Always
                verify the SHA-256 checksum before flashing.
              </p>
            </div>
          )}
        </Section>

        {/* Installation guide */}
        {rom.guide && rom.guide.steps.length > 0 && (
          <Section id="installation" title="Installation Guide">
            <GuideWarningBanner />
            {rom.guide.generalWarning && (
              <Alert tone="warning" title="Maintainer warning" className="mt-4">
                <MarkdownHtml html={renderMarkdown(rom.guide.generalWarning)} />
              </Alert>
            )}
            {rom.guide.prerequisitesMarkdown && (
              <Card className="mt-6 p-5">
                <h3 className="mb-2 font-semibold">Prerequisites</h3>
                <MarkdownHtml html={renderFeatures(rom.guide.prerequisitesMarkdown)} />
              </Card>
            )}
            <ol className="mt-6 space-y-4">
              {rom.guide.steps.map((step) => (
                <li key={step.id}>
                  <Card className="p-5">
                    <div className="flex items-start gap-4">
                      <span
                        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary"
                        aria-hidden
                      >
                        {step.stepNumber}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold">
                          Step {step.stepNumber}: {step.title}
                        </h3>
                        <span className="mt-1 inline-block">
                          <Badge tone="outline">{sectionLabel(step.section)}</Badge>
                        </span>
                        {step.description && (
                          <div className="mt-2">
                            <MarkdownHtml html={renderFeatures(step.description)} />
                          </div>
                        )}
                        {step.command && (
                          <div className="relative mt-3 overflow-hidden rounded-lg border bg-[oklch(0.12_0.015_262)]">
                            <pre className="overflow-x-auto p-4 pr-12 text-[13px] leading-relaxed text-[oklch(0.88_0.02_250)]">
                              <code>{step.command}</code>
                            </pre>
                            <CopyButton text={step.command} />
                          </div>
                        )}
                        {step.warning && (
                          <Alert tone="danger" className="mt-3" icon={<TriangleAlert />}>
                            {step.warning}
                          </Alert>
                        )}
                        {step.note && (
                          <Alert tone="info" className="mt-3" icon={<ShieldCheck />}>
                            <strong>Note:</strong> {step.note}
                          </Alert>
                        )}
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {/* Changelog */}
        {rom.changelogs.length > 0 && (
          <Section id="changelog" title="Changelog">
            <div className="space-y-4">
              {rom.changelogs.map((cl) => (
                <Card key={cl.id} className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="secondary">{cl.version}</Badge>
                    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                      <CalendarDays className="size-3.5" /> {formatDate(cl.date)}
                    </span>
                  </div>
                  <div className="mt-2">
                    <MarkdownHtml html={renderFeatures(cl.bodyMarkdown)} />
                  </div>
                </Card>
              ))}
            </div>
          </Section>
        )}

        {/* Maintainer */}
        <Section id="maintainer" title="Maintainer">
          <Card className="flex flex-wrap items-start gap-4 p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-lg font-bold text-primary">
              {rom.maintainer.displayName.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <Link
                href={`/maintainers/${rom.maintainer.username}`}
                className="font-semibold hover:text-primary"
              >
                {rom.maintainer.displayName}
              </Link>
              <p className="text-sm text-muted-foreground">@{rom.maintainer.username}</p>
              <div className="mt-2">
                <MaintainerBadgeChip badge={rom.maintainer.badge} />
              </div>
              {rom.maintainer.bio && (
                <p className="mt-3 max-w-xl text-sm text-muted-foreground">
                  {rom.maintainer.bio}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                {rom.maintainer.website && <ExternalChip href={`https://${rom.maintainer.website.replace(/^https?:\/\//, "")}`} label="Website" />}
                {rom.maintainer.github && <ExternalChip href={`https://github.com/${rom.maintainer.github}`} label={`GitHub @${rom.maintainer.github}`} />}
                {rom.maintainer.telegram && <ExternalChip href={`https://t.me/${rom.maintainer.telegram}`} label={`Telegram @${rom.maintainer.telegram}`} />}
              </div>
            </div>
          </Card>
          <ReportDialogTrigger romSlug={rom.slug} />
        </Section>

        {/* Comments */}
        <Section id="comments" title={`Comments${rom._count.comments > 0 ? ` (${rom._count.comments})` : ""}`}>
          <CommentSection romId={rom.id} />
        </Section>
      </div>
    </div>
  );
}

function ChecksumRow({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <code className="font-mono">{label}</code>
      <code className="break-all rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px]">
        {value}
      </code>
    </p>
  );
}

function ExternalChip({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs hover:bg-secondary"
    >
      {label} <ExternalLink className="size-3" />
    </a>
  );
}

function labelType(t: string): string {
  const map: Record<string, string> = {
    AOSP: "AOSP",
    LINEAGE_BASED: "LineageOS-based",
    PIXEL_BASED: "Pixel-based",
    HYPEROS_BASED: "HyperOS-based",
    ONEUI_BASED: "OneUI-based",
    OTHER: "Other",
  };
  return map[t] ?? t;
}

function channelLabel(c: string): string {
  const map: Record<string, string> = {
    STABLE: "Stable",
    BETA: "Beta",
    UNOFFICIAL: "Unofficial",
    EXPERIMENTAL: "Experimental",
    DISCONTINUED: "Discontinued",
  };
  return map[c] ?? c;
}

function sectionLabel(s: string): string {
  const map: Record<string, string> = {
    PREREQUISITES: "Prerequisites",
    BACKUP: "Backup",
    BOOTLOADER: "Bootloader",
    FIRMWARE: "Firmware",
    RECOVERY: "Recovery",
    INSTALLATION: "Installation",
    FIRST_BOOT: "First boot",
    POST_INSTALL: "Post-installation",
    TROUBLESHOOTING: "Troubleshooting",
    OPTIONAL: "Optional",
    WARNING: "Warning",
  };
  return map[s] ?? s;
}

function renderFeatures(md: string): string {
  return renderMarkdown(md);
}

import { z } from "zod";

export const romChannelEnum = z.enum([
  "STABLE",
  "BETA",
  "UNOFFICIAL",
  "EXPERIMENTAL",
  "DISCONTINUED",
]);

export const romTypeEnum = z.enum([
  "AOSP",
  "LINEAGE_BASED",
  "PIXEL_BASED",
  "HYPEROS_BASED",
  "ONEUI_BASED",
  "OTHER",
]);

const optionalUrl = z
  .string()
  .trim()
  .url()
  .max(400)
  .optional()
  .or(z.literal(""))
  .transform((v) => v || null);

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal("")).transform((v) => v || null);

export const workingListSchema = z.record(
  z.string(),
  z.object({
    working: z.boolean().default(false),
    note: z.string().max(300).optional().or(z.literal("")).transform((v) => v || undefined),
  }),
);

export const romBaseSchema = z.object({
  name: z.string().trim().min(2).max(80),
  shortDescription: z.string().trim().min(10).max(200),
  logoUrl: optionalUrl,
  descriptionMarkdown: z.string().trim().max(20000).optional().or(z.literal("")),
  featuresMarkdown: z.string().trim().max(20000).optional().or(z.literal("")),

  deviceId: z.string().cuid(),
  channel: romChannelEnum.default("BETA"),
  romType: romTypeEnum.default("AOSP"),

  androidVersion: optionalText(20),
  androidApiLevel: z.coerce.number().int().min(0).max(99).optional().nullable(),
  securityPatch: optionalText(30),
  buildDate: optionalText(40),

  requiredFirmware: optionalText(200),
  bootloaderState: optionalText(200),
  requiredRecovery: optionalText(200),
  vendorFirmware: optionalText(200),
  gappsRequirement: optionalText(200),
  recommendedRecovery: optionalText(200),
  kernelInfo: optionalText(300),

  selinuxStatus: optionalText(60),
  encryptionStatus: optionalText(60),
  otaSupport: optionalText(120),
  rootCompatibility: optionalText(200),
  integrityInfo: optionalText(300),

  sourceWebsite: optionalUrl,
  sourceCodeUrl: optionalUrl,
  sourceRepo: optionalText(200),
  issueTracker: optionalUrl,
  communityLink: optionalUrl,

  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
});

/** Working-list payload is submitted separately as JSON string in the form. */
export const workingListPayloadSchema = z.string().transform((s, ctx) => {
  try {
    return JSON.parse(s) as unknown;
  } catch {
    ctx.addIssue({ code: "custom", message: "Invalid working list data" });
    return z.NEVER;
  }
});

export const releaseSchema = z.object({
  versionId: z.string().cuid().optional(),
  version: z.string().trim().min(1).max(60),
  releaseType: z.enum(["STABLE", "BETA", "EXPERIMENTAL", "UNOFFICIAL"]),
  androidVersion: optionalText(20),
  securityPatch: optionalText(30),
  buildDate: optionalText(40),
  buildNumber: optionalText(60),
  fileSize: optionalText(40),
  notesMarkdown: z.string().trim().max(20000).optional().or(z.literal("")),
  firmwareRequirement: optionalText(200),
  recoveryRequirement: optionalText(200),
});

export const downloadLinkSchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  url: z.string().trim().url().max(600),
  mirrorUrl: optionalUrl,
  sha256: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{64}$/, "SHA-256 must be 64 hex characters")
    .optional()
    .or(z.literal(""))
    .transform((v) => v || null),
  md5: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{32}$/, "MD5 must be 32 hex characters")
    .optional()
    .or(z.literal(""))
    .transform((v) => v || null),
});

export const changelogSchema = z.object({
  version: z.string().trim().min(1).max(60),
  date: optionalText(40),
  bodyMarkdown: z.string().trim().min(1).max(20000),
});

export const knownIssueSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: optionalText(2000),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  status: z.enum(["OPEN", "FIXED", "WONT_FIX"]).default("OPEN"),
});

export const flashingStepSchema = z.object({
  section: z.enum([
    "PREREQUISITES",
    "BACKUP",
    "BOOTLOADER",
    "FIRMWARE",
    "RECOVERY",
    "INSTALLATION",
    "FIRST_BOOT",
    "POST_INSTALL",
    "TROUBLESHOOTING",
    "OPTIONAL",
    "WARNING",
  ]),
  title: z.string().trim().min(2).max(150),
  description: optionalText(5000),
  command: optionalText(20000),
  warning: optionalText(2000),
  note: optionalText(2000),
});

export const guideMetaSchema = z.object({
  generalWarning: optionalText(2000),
  prerequisitesMarkdown: z.string().trim().max(20000).optional().or(z.literal("")),
});

export const commentSchema = z.object({
  romId: z.string().cuid(),
  parentId: z.string().cuid().optional(),
  body: z.string().trim().min(2).max(2000),
});

export const reportSchema = z.object({
  romSlug: z.string().optional().or(z.literal("")),
  reason: z.enum([
    "BROKEN_DOWNLOAD",
    "INCORRECT_INFO",
    "FAKE_MAINTAINER",
    "MALICIOUS_FILE",
    "OUTDATED_ROM",
    "INCORRECT_GUIDE",
    "SPAM",
    "OTHER",
  ]),
  details: z
    .string()
    .trim()
    .min(5, "Please describe the issue (at least 5 characters)")
    .max(2000),
  contactEmail: z
    .string()
    .trim()
    .email()
    .optional()
    .or(z.literal(""))
    .transform((v) => v || null),
});

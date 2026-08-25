-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'MAINTAINER', 'ADMIN');

-- CreateEnum
CREATE TYPE "RomStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'PUBLISHED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RomChannel" AS ENUM ('STABLE', 'BETA', 'UNOFFICIAL', 'EXPERIMENTAL', 'DISCONTINUED');

-- CreateEnum
CREATE TYPE "RomType" AS ENUM ('AOSP', 'LINEAGE_BASED', 'PIXEL_BASED', 'HYPEROS_BASED', 'ONEUI_BASED', 'OTHER');

-- CreateEnum
CREATE TYPE "ReleaseType" AS ENUM ('STABLE', 'BETA', 'EXPERIMENTAL', 'UNOFFICIAL');

-- CreateEnum
CREATE TYPE "IssueSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "IssueStatus" AS ENUM ('OPEN', 'FIXED', 'WONT_FIX');

-- CreateEnum
CREATE TYPE "GuideSectionType" AS ENUM ('PREREQUISITES', 'BACKUP', 'BOOTLOADER', 'FIRMWARE', 'RECOVERY', 'INSTALLATION', 'FIRST_BOOT', 'POST_INSTALL', 'TROUBLESHOOTING', 'OPTIONAL', 'WARNING');

-- CreateEnum
CREATE TYPE "ReportReason" AS ENUM ('BROKEN_DOWNLOAD', 'INCORRECT_INFO', 'FAKE_MAINTAINER', 'MALICIOUS_FILE', 'OUTDATED_ROM', 'INCORRECT_GUIDE', 'SPAM', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "MaintainerBadge" AS ENUM ('COMMUNITY_MAINTAINER', 'VERIFIED_MAINTAINER', 'OFFICIAL_PROJECT', 'UNOFFICIAL_BUILD');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "bio" TEXT,
    "website" TEXT,
    "github" TEXT,
    "telegram" TEXT,
    "discord" TEXT,
    "avatarUrl" TEXT,
    "role" "Role" NOT NULL DEFAULT 'MAINTAINER',
    "badge" "MaintainerBadge" NOT NULL DEFAULT 'COMMUNITY_MAINTAINER',
    "isSuspended" BOOLEAN NOT NULL DEFAULT false,
    "suspendReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "codename" TEXT NOT NULL,
    "modelNumber" TEXT,
    "description" TEXT,
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Rom" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoUrl" TEXT,
    "shortDescription" TEXT NOT NULL,
    "description" TEXT,
    "featuresMarkdown" TEXT,
    "deviceId" TEXT NOT NULL,
    "maintainerId" TEXT NOT NULL,
    "channel" "RomChannel" NOT NULL DEFAULT 'BETA',
    "romType" "RomType" NOT NULL DEFAULT 'AOSP',
    "status" "RomStatus" NOT NULL DEFAULT 'DRAFT',
    "androidVersion" TEXT,
    "androidApiLevel" INTEGER,
    "securityPatch" TEXT,
    "buildDate" TIMESTAMP(3),
    "requiredFirmware" TEXT,
    "bootloaderState" TEXT,
    "requiredRecovery" TEXT,
    "vendorFirmware" TEXT,
    "gappsRequirement" TEXT,
    "recommendedRecovery" TEXT,
    "kernelInfo" TEXT,
    "selinuxStatus" TEXT,
    "encryptionStatus" TEXT,
    "otaSupport" TEXT,
    "rootCompatibility" TEXT,
    "integrityInfo" TEXT,
    "workingList" JSONB,
    "sourceWebsite" TEXT,
    "sourceCodeUrl" TEXT,
    "sourceRepo" TEXT,
    "issueTracker" TEXT,
    "communityLink" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "downloadCount" INTEGER NOT NULL DEFAULT 0,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "rejectionReason" TEXT,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Rom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RomVersion" (
    "id" TEXT NOT NULL,
    "romId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "releaseType" "ReleaseType" NOT NULL DEFAULT 'STABLE',
    "androidVersion" TEXT,
    "securityPatch" TEXT,
    "buildDate" TIMESTAMP(3),
    "buildNumber" TEXT,
    "fileSize" TEXT,
    "notes" TEXT,
    "firmwareRequirement" TEXT,
    "recoveryRequirement" TEXT,
    "isLatest" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RomVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RomScreenshot" (
    "id" TEXT NOT NULL,
    "romId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "position" INTEGER NOT NULL DEFAULT 0,
    "isCover" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RomScreenshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RomDownload" (
    "id" TEXT NOT NULL,
    "romId" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "mirrorUrl" TEXT,
    "sha256" TEXT,
    "md5" TEXT,
    "clickCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RomDownload_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashingGuide" (
    "id" TEXT NOT NULL,
    "romId" TEXT NOT NULL,
    "generalWarning" TEXT,
    "prerequisitesMarkdown" TEXT,

    CONSTRAINT "FlashingGuide_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlashingStep" (
    "id" TEXT NOT NULL,
    "guideId" TEXT NOT NULL,
    "section" "GuideSectionType" NOT NULL DEFAULT 'INSTALLATION',
    "stepNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "command" TEXT,
    "imageUrl" TEXT,
    "warning" TEXT,
    "note" TEXT,

    CONSTRAINT "FlashingStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Changelog" (
    "id" TEXT NOT NULL,
    "romId" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bodyMarkdown" TEXT NOT NULL,

    CONSTRAINT "Changelog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnownIssue" (
    "id" TEXT NOT NULL,
    "romId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "severity" "IssueSeverity" NOT NULL DEFAULT 'MEDIUM',
    "status" "IssueStatus" NOT NULL DEFAULT 'OPEN',

    CONSTRAINT "KnownIssue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comment" (
    "id" TEXT NOT NULL,
    "romId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "parentId" TEXT,
    "body" TEXT NOT NULL,
    "isHidden" BOOLEAN NOT NULL DEFAULT false,
    "editedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Report" (
    "id" TEXT NOT NULL,
    "reporterId" TEXT,
    "romId" TEXT,
    "commentId" TEXT,
    "reason" "ReportReason" NOT NULL,
    "details" TEXT,
    "contactEmail" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolutionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DownloadEvent" (
    "id" TEXT NOT NULL,
    "romId" TEXT NOT NULL,
    "downloadId" TEXT,
    "ipHash" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DownloadEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "User_username_idx" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "AuthSession_tokenHash_key" ON "AuthSession"("tokenHash");

-- CreateIndex
CREATE INDEX "AuthSession_userId_idx" ON "AuthSession"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordResetToken_userId_idx" ON "PasswordResetToken"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Device_name_key" ON "Device"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Device_codename_key" ON "Device"("codename");

-- CreateIndex
CREATE INDEX "Device_codename_idx" ON "Device"("codename");

-- CreateIndex
CREATE UNIQUE INDEX "Rom_slug_key" ON "Rom"("slug");

-- CreateIndex
CREATE INDEX "Rom_slug_idx" ON "Rom"("slug");

-- CreateIndex
CREATE INDEX "Rom_status_idx" ON "Rom"("status");

-- CreateIndex
CREATE INDEX "Rom_deviceId_idx" ON "Rom"("deviceId");

-- CreateIndex
CREATE INDEX "Rom_maintainerId_idx" ON "Rom"("maintainerId");

-- CreateIndex
CREATE INDEX "Rom_androidVersion_idx" ON "Rom"("androidVersion");

-- CreateIndex
CREATE INDEX "Rom_updatedAt_idx" ON "Rom"("updatedAt");

-- CreateIndex
CREATE INDEX "RomVersion_romId_idx" ON "RomVersion"("romId");

-- CreateIndex
CREATE INDEX "RomScreenshot_romId_idx" ON "RomScreenshot"("romId");

-- CreateIndex
CREATE INDEX "RomDownload_romId_idx" ON "RomDownload"("romId");

-- CreateIndex
CREATE INDEX "RomDownload_versionId_idx" ON "RomDownload"("versionId");

-- CreateIndex
CREATE UNIQUE INDEX "FlashingGuide_romId_key" ON "FlashingGuide"("romId");

-- CreateIndex
CREATE UNIQUE INDEX "FlashingStep_guideId_stepNumber_key" ON "FlashingStep"("guideId", "stepNumber");

-- CreateIndex
CREATE INDEX "Changelog_romId_idx" ON "Changelog"("romId");

-- CreateIndex
CREATE INDEX "KnownIssue_romId_idx" ON "KnownIssue"("romId");

-- CreateIndex
CREATE INDEX "Comment_romId_idx" ON "Comment"("romId");

-- CreateIndex
CREATE INDEX "Report_status_idx" ON "Report"("status");

-- CreateIndex
CREATE INDEX "DownloadEvent_romId_idx" ON "DownloadEvent"("romId");

-- AddForeignKey
ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rom" ADD CONSTRAINT "Rom_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Rom" ADD CONSTRAINT "Rom_maintainerId_fkey" FOREIGN KEY ("maintainerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RomVersion" ADD CONSTRAINT "RomVersion_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RomScreenshot" ADD CONSTRAINT "RomScreenshot_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RomDownload" ADD CONSTRAINT "RomDownload_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RomDownload" ADD CONSTRAINT "RomDownload_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "RomVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashingGuide" ADD CONSTRAINT "FlashingGuide_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlashingStep" ADD CONSTRAINT "FlashingStep_guideId_fkey" FOREIGN KEY ("guideId") REFERENCES "FlashingGuide"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Changelog" ADD CONSTRAINT "Changelog_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnownIssue" ADD CONSTRAINT "KnownIssue_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DownloadEvent" ADD CONSTRAINT "DownloadEvent_romId_fkey" FOREIGN KEY ("romId") REFERENCES "Rom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

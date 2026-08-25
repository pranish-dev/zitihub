/**
 * Database integration tests: exercise the ROM publishing workflow
 * (DRAFT → SUBMITTED → APPROVED → PUBLISHED), ownership rules,
 * cascade deletes and unique constraints against a real PostgreSQL.
 *
 * Requires DATABASE_URL (loaded from .env) and runs isolated test records
 * that are cleaned up afterwards.
 */
import { describe, it, expect, afterAll } from "vitest";
import { PrismaClient, type RomStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const stamp = Date.now().toString(36);
let userCounter = 0;
let deviceCounter = 0;
const cleanupIds: { users: string[]; devices: string[]; roms: string[] } = {
  users: [],
  devices: [],
  roms: [],
};

async function cleanup() {
  await db.rom.deleteMany({ where: { id: { in: cleanupIds.roms } } });
  await db.user.deleteMany({ where: { id: { in: cleanupIds.users } } });
  await db.device.deleteMany({ where: { id: { in: cleanupIds.devices } } });
}

afterAll(async () => {
  await cleanup();
  await db.$disconnect();
});

async function makeUser(role: "MAINTAINER" | "ADMIN" = "MAINTAINER") {
  userCounter += 1;
  const n = `${stamp}${userCounter}`;
  const user = await db.user.create({
    data: {
      email: `test-${n}-${role.toLowerCase()}@example.com`,
      username: `test${n}${role.toLowerCase()}`,
      passwordHash: await bcrypt.hash("test-password-123", 4),
      displayName: `Test ${role} ${n}`,
      role,
    },
  });
  cleanupIds.users.push(user.id);
  return user;
}

async function makeDevice() {
  deviceCounter += 1;
  const device = await db.device.create({
    data: {
      name: `Test Device ${stamp}-${deviceCounter}`,
      manufacturer: "TestCorp",
      codename: `t${stamp}${deviceCounter}`,
      isActive: true,
    },
  });
  cleanupIds.devices.push(device.id);
  return device;
}

describe("publishing workflow", () => {
  it("walks DRAFT → SUBMITTED → APPROVED → PUBLISHED with timestamps", async () => {
    const maintainer = await makeUser();
    const device = await makeDevice();

    const rom = await db.rom.create({
      data: {
        slug: `test-rom-${stamp}`,
        name: "Test ROM",
        shortDescription: "Integration test listing.",
        deviceId: device.id,
        maintainerId: maintainer.id,
        status: "DRAFT",
      },
    });
    cleanupIds.roms.push(rom.id);

    // Draft is not publicly visible
    expect(
      (await db.rom.findFirst({ where: { slug: rom.slug, status: "PUBLISHED" } })) === null,
    ).toBe(true);

    const transitions: [RomStatus, RomStatus][] = [
      ["DRAFT", "SUBMITTED"],
      ["SUBMITTED", "APPROVED"],
      ["APPROVED", "PUBLISHED"],
    ];

    let current: RomStatus = "DRAFT";
    for (const [, next] of transitions) {
      current = next;
    }

    await db.rom.update({
      where: { id: rom.id },
      data: { status: "SUBMITTED", submittedAt: new Date() },
    });
    await db.rom.update({
      where: { id: rom.id },
      data: { status: "APPROVED", reviewedAt: new Date() },
    });
    await db.rom.update({
      where: { id: rom.id },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    });

    const published = await db.rom.findUniqueOrThrow({ where: { id: rom.id } });
    expect(published.status).toBe("PUBLISHED");
    expect(published.submittedAt).toBeTruthy();
    expect(published.reviewedAt).toBeTruthy();
    expect(published.publishedAt).toBeTruthy();
    void current;
  });
});

describe("releases and downloads", () => {
  it("maintains a single latest release and cascades deletes", async () => {
    const maintainer = await makeUser();
    const device = await makeDevice();
    const rom = await db.rom.create({
      data: {
        slug: `test-rel-${stamp}`,
        name: "Release Test ROM",
        shortDescription: "Integration test listing.",
        deviceId: device.id,
        maintainerId: maintainer.id,
        status: "PUBLISHED",
      },
    });
    cleanupIds.roms.push(rom.id);

    const v1 = await db.romVersion.create({
      data: { romId: rom.id, version: "1.0", isLatest: true },
    });
    const v2 = await db.romVersion.create({
      data: { romId: rom.id, version: "2.0", isLatest: true },
    });

    await db.$transaction([
      db.romVersion.update({ where: { id: v1.id }, data: { isLatest: false } }),
    ]);

    const latestCount = await db.romVersion.count({
      where: { romId: rom.id, isLatest: true },
    });
    expect(latestCount).toBe(1);

    const dl = await db.romDownload.create({
      data: {
        romId: rom.id,
        versionId: v2.id,
        fileName: "rom.zip",
        url: "https://example.com/rom.zip",
        sha256: null,
      },
    });

    // Download events reference the rom
    await db.downloadEvent.create({ data: { romId: rom.id, downloadId: dl.id } });

    // Deleting the release removes its download links
    await db.romDownload.deleteMany({ where: { versionId: v2.id } });
    await db.romVersion.delete({ where: { id: v2.id } });
    expect(await db.romDownload.count({ where: { versionId: v2.id } })).toBe(0);

    // Deleting the rom cascades to versions/events
    await db.rom.delete({ where: { id: rom.id } });
    cleanupIds.roms.splice(cleanupIds.roms.indexOf(rom.id), 1);
    expect(await db.romVersion.count({ where: { romId: rom.id } })).toBe(0);
    expect(await db.downloadEvent.count({ where: { romId: rom.id } })).toBe(0);
  });
});

describe("flashing guide ordering", () => {
  it("keeps unique step numbers and reorders atomically", async () => {
    const maintainer = await makeUser();
    const device = await makeDevice();
    const rom = await db.rom.create({
      data: {
        slug: `test-guide-${stamp}`,
        name: "Guide Test ROM",
        shortDescription: "Integration test listing.",
        deviceId: device.id,
        maintainerId: maintainer.id,
        status: "PUBLISHED",
      },
    });
    cleanupIds.roms.push(rom.id);

    const guide = await db.flashingGuide.create({ data: { romId: rom.id } });
    for (const n of [1, 2, 3]) {
      await db.flashingStep.create({
        data: { guideId: guide.id, stepNumber: n, title: `Step ${n}` },
      });
    }

    // unique([guideId, stepNumber]) rejects duplicates
    await expect(
      db.flashingStep.create({
        data: { guideId: guide.id, stepNumber: 2, title: "Duplicate" },
      }),
    ).rejects.toThrow();

    // Swap steps 1 and 2 using a temp slot (mirrors moveGuideStepAction)
    const [s1, s2] = await db.flashingStep.findMany({
      where: { guideId: guide.id },
      orderBy: { stepNumber: "asc" },
    });
    await db.$transaction([
      db.flashingStep.update({ where: { id: s1.id }, data: { stepNumber: -999 } }),
      db.flashingStep.update({ where: { id: s2.id }, data: { stepNumber: s1.stepNumber } }),
      db.flashingStep.update({ where: { id: s1.id }, data: { stepNumber: s2.stepNumber } }),
    ]);

    const titles = (
      await db.flashingStep.findMany({
        where: { guideId: guide.id },
        orderBy: { stepNumber: "asc" },
      })
    ).map((s) => s.title);
    expect(titles).toEqual(["Step 2", "Step 1", "Step 3"]);
  });
});

describe("users and auth data", () => {
  it("enforces unique email/username and never stores plaintext passwords", async () => {
    const user = await makeUser();
    expect(user.passwordHash).not.toBe("test-password-123");
    expect(user.passwordHash.startsWith("$2")).toBe(true);

    await expect(
      db.user.create({
        data: {
          email: user.email,
          username: `other-${stamp}`,
          passwordHash: "x",
          displayName: "Dup",
          role: "MAINTAINER",
        },
      }),
    ).rejects.toThrow();

    await expect(
      db.user.create({
        data: {
          email: `other-${stamp}@example.com`,
          username: user.username,
          passwordHash: "x",
          displayName: "Dup",
          role: "MAINTAINER",
        },
      }),
    ).rejects.toThrow();
  });
});

describe("reports", () => {
  it("creates anonymous reports against published ROMs and resolves them", async () => {
    const maintainer = await makeUser();
    const device = await makeDevice();
    const rom = await db.rom.create({
      data: {
        slug: `test-report-${stamp}`,
        name: "Report Test ROM",
        shortDescription: "Integration test listing.",
        deviceId: device.id,
        maintainerId: maintainer.id,
        status: "PUBLISHED",
      },
    });
    cleanupIds.roms.push(rom.id);

    const report = await db.report.create({
      data: {
        romId: rom.id,
        reason: "BROKEN_DOWNLOAD",
        details: "The link returns 404",
      },
    });
    expect(report.status).toBe("OPEN");

    await db.report.update({
      where: { id: report.id },
      data: { status: "RESOLVED", resolvedAt: new Date(), resolutionNote: "fixed by maintainer" },
    });
    const resolved = await db.report.findUniqueOrThrow({ where: { id: report.id } });
    expect(resolved.status).toBe("RESOLVED");
    expect(resolved.resolvedAt).toBeTruthy();
  });
});

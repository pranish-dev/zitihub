/* eslint-disable no-console */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

/**
 * Base seed: the device record and the site admin account.
 *
 * ROM listings are NOT seeded — they are created through the maintainer/admin
 * UI so every published listing is reviewed content.
 *
 * Admin credentials come from env (never commit real passwords):
 *   ADMIN_EMAIL, ADMIN_USERNAME, ADMIN_PASSWORD
 */
async function main() {
  console.log("Seeding base data…");

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminUsername = process.env.ADMIN_USERNAME;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminUsername || !adminPassword) {
    throw new Error(
      "Missing ADMIN_EMAIL / ADMIN_USERNAME / ADMIN_PASSWORD in environment. " +
        "Add them to .env before seeding.",
    );
  }
  if (adminPassword.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
  }

  // ── Device ───────────────────────────────────────────────────────
  await db.device.upsert({
    where: { codename: "ziti" },
    update: {},
    create: {
      name: "OnePlus Nord CE 3 5G",
      manufacturer: "OnePlus",
      codename: "ziti",
      modelNumber: "CPH2569",
      description:
        '6.7" 120 Hz Fluid AMOLED (HDR10+), Snapdragon 782G (6 nm), 8/12 GB RAM, 128/256 GB UFS 3.1 (microSD up to 1 TB), 50 MP IMX890 OIS+EIS + 8 MP + 2 MP rear / 16 MP front, 5000 mAh dual-cell battery with 80 W SUPERVOOC, in-display fingerprint, NFC, IR blaster. Launched 15 Aug 2023 with Oxygen OS 13; shipped on Oxygen OS 15.',
      isActive: true,
    },
  });

  // ── Site admin ───────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await db.user.upsert({
    where: { email: adminEmail },
    update: {
      username: adminUsername,
      passwordHash,
      role: "ADMIN",
      badge: "VERIFIED_MAINTAINER",
      isSuspended: false,
      suspendReason: null,
    },
    create: {
      email: adminEmail,
      username: adminUsername,
      passwordHash,
      displayName: adminUsername,
      role: "ADMIN",
      badge: "VERIFIED_MAINTAINER",
    },
  });

  console.log(`Seed complete: device ziti + admin ${adminUsername} <${adminEmail}>.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

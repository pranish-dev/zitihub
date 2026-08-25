import { Prisma, type RomChannel, type RomType } from "@prisma/client";
import { db } from "@/lib/db";

export const romCardSelect = {
  id: true,
  slug: true,
  name: true,
  shortDescription: true,
  logoUrl: true,
  channel: true,
  romType: true,
  androidVersion: true,
  isVerified: true,
  isFeatured: true,
  downloadCount: true,
  updatedAt: true,
  createdAt: true,
  maintainer: {
    select: {
      username: true,
      displayName: true,
      badge: true,
      avatarUrl: true,
    },
  },
  screenshots: {
    where: { isCover: true },
    take: 1,
    select: { url: true, caption: true },
  },
} satisfies Prisma.RomSelect;

export type RomCardData = Prisma.RomGetPayload<{ select: typeof romCardSelect }>;

const publishedWhere = { status: "PUBLISHED" as const };

export async function listRoms(params: {
  q?: string;
  android?: string;
  channel?: string;
  type?: string;
  maintainer?: string;
  sort?: string;
  page?: number;
  perPage?: number;
}) {
  const perPage = params.perPage ?? 12;
  const page = Math.max(1, params.page ?? 1);

  const where: Prisma.RomWhereInput = { ...publishedWhere };

  if (params.q) {
    where.OR = [
      { name: { contains: params.q, mode: "insensitive" } },
      { shortDescription: { contains: params.q, mode: "insensitive" } },
      { description: { contains: params.q, mode: "insensitive" } },
      { featuresMarkdown: { contains: params.q, mode: "insensitive" } },
      { androidVersion: { contains: params.q, mode: "insensitive" } },
      { maintainer: { OR: [{ username: { contains: params.q, mode: "insensitive" } }, { displayName: { contains: params.q, mode: "insensitive" } }] } },
    ];
  }
  if (params.android) where.androidVersion = { equals: params.android };
  if (params.channel && ["STABLE", "BETA", "UNOFFICIAL", "EXPERIMENTAL", "DISCONTINUED"].includes(params.channel)) {
    where.channel = params.channel as RomChannel;
  }
  if (params.type && ["AOSP", "LINEAGE_BASED", "PIXEL_BASED", "HYPEROS_BASED", "ONEUI_BASED", "OTHER"].includes(params.type)) {
    where.romType = params.type as RomType;
  }
  if (params.maintainer) {
    where.maintainer = { username: params.maintainer };
  }

  const orderBy: Prisma.RomOrderByWithRelationInput =
    params.sort === "newest"
      ? { createdAt: "desc" }
      : params.sort === "downloads"
        ? { downloadCount: "desc" }
        : params.sort === "alpha"
          ? { name: "asc" }
          : { updatedAt: "desc" }; // default: recently updated

  const [total, roms] = await Promise.all([
    db.rom.count({ where }),
    db.rom.findMany({
      where,
      orderBy,
      skip: (page - 1) * perPage,
      take: perPage,
      select: romCardSelect,
    }),
  ]);

  return { roms, total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getFeaturedRoms(limit = 3): Promise<RomCardData[]> {
  return db.rom.findMany({
    where: { ...publishedWhere, isFeatured: true },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: romCardSelect,
  });
}

export async function getRecentlyUpdated(limit = 6): Promise<RomCardData[]> {
  return db.rom.findMany({
    where: publishedWhere,
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: romCardSelect,
  });
}

export async function getRecentlyAdded(limit = 6): Promise<RomCardData[]> {
  return db.rom.findMany({
    where: publishedWhere,
    orderBy: { createdAt: "desc" },
    take: limit,
    select: romCardSelect,
  });
}

export async function getPopularRoms(limit = 6): Promise<RomCardData[]> {
  return db.rom.findMany({
    where: publishedWhere,
    orderBy: { downloadCount: "desc" },
    take: limit,
    select: romCardSelect,
  });
}

export async function getLatestReleases(limit = 6) {
  return db.romVersion.findMany({
    where: { isLatest: true, rom: publishedWhere },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      version: true,
      releaseType: true,
      androidVersion: true,
      buildDate: true,
      createdAt: true,
      rom: {
        select: {
          slug: true,
          name: true,
          logoUrl: true,
          maintainer: { select: { username: true, displayName: true } },
        },
      },
    },
  });
}

export async function getSiteStats() {
  const [roms, maintainers, releases, downloads] = await Promise.all([
    db.rom.count({ where: publishedWhere }),
    db.user.count({
      where: { role: { in: ["MAINTAINER", "ADMIN"] }, isSuspended: false },
    }),
    db.romVersion.count(),
    db.downloadEvent.count().catch(() => 0),
  ]);
  return { roms, maintainers, releases, downloads };
}

export async function getRomBySlug(slug: string) {
  return db.rom.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      device: { select: { codename: true, name: true, manufacturer: true } },
      maintainer: {
        select: {
          username: true,
          displayName: true,
          bio: true,
          badge: true,
          avatarUrl: true,
          website: true,
          github: true,
          telegram: true,
          discord: true,
        },
      },
      versions: { orderBy: [{ isLatest: "desc" }, { createdAt: "desc" }], include: { downloads: true } },
      screenshots: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
      guide: { include: { steps: { orderBy: { stepNumber: "asc" } } } },
      changelogs: { orderBy: { date: "desc" } },
      knownIssues: { orderBy: [{ status: "asc" }, { severity: "desc" }] },
      _count: { select: { comments: { where: { isHidden: false } } } },
    },
  });
}

export async function getActiveDevices() {
  return db.device.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
}

export async function getMaintainerByUsername(username: string) {
  return db.user.findUnique({
    where: { username },
    select: {
      username: true,
      displayName: true,
      bio: true,
      website: true,
      github: true,
      telegram: true,
      discord: true,
      badge: true,
      avatarUrl: true,
      isSuspended: true,
      createdAt: true,
      roms: {
        where: publishedWhere,
        orderBy: { updatedAt: "desc" },
        select: romCardSelect,
      },
    },
  });
}

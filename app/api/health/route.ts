import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const prisma = await db
    .$queryRaw`SELECT 1`
    .then(() => "ok" as const)
    .catch((e: { errorCode?: string }) => `fail:${e?.errorCode ?? "unknown"}`);

  return NextResponse.json({
    env: {
      DATABASE_URL: Boolean(process.env.DATABASE_URL),
      AUTH_SECRET: Boolean(process.env.AUTH_SECRET),
      AUTH_URL: process.env.AUTH_URL ?? null,
      NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? null,
    },
    prismaQuery: prisma,
    nodeEnv: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
}

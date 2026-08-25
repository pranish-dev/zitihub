import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About",
  description:
    "ZitiHub is a community directory for custom ROMs targeting the OnePlus Nord CE 3 5G (codename ziti).",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">About ZitiHub</h1>

      <div className="mt-6 space-y-6 leading-relaxed text-muted-foreground [&_strong]:text-foreground">
        <p>
          ZitiHub is a dedicated ROM hub for the{" "}
          <strong>OnePlus Nord CE 3 5G</strong> (codename{" "}
          <code className="rounded bg-secondary px-1.5 py-0.5">ziti</code>). It
          helps you discover custom ROMs, compare releases, read flashing
          guides, and connect with maintainers.
        </p>

        <Card className="p-5">
          <h2 className="font-semibold text-foreground">What we are</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>A searchable directory of ROM listings for ziti</li>
            <li>A place where maintainers publish releases, changelogs and known issues</li>
            <li>A source of structured, maintainer-written installation guides</li>
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold text-foreground">What we are not</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>We never host ROM files — downloads link to external hosts chosen by maintainers</li>
            <li>We do not guarantee that any listing, checksum or guide is correct or safe</li>
            <li>We do not provide official support — ask in each ROM&apos;s community channel</li>
          </ul>
        </Card>

        <p>
          Flashing third-party software always carries risk. Make backups,
          verify checksums, and follow device-specific instructions carefully.
        </p>

        <p>
          Are you a developer maintaining a ROM for ziti?{" "}
          <Link href="/register" className="text-primary hover:underline">
            Create a maintainer account
          </Link>{" "}
          and publish your project.
        </p>
      </div>
    </div>
  );
}

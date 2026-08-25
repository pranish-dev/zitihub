import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth-guards";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { NoticeBar } from "@/components/site/notice-bar";
import { ThemeScript } from "@/components/site/theme-toggle";

// Every route is session-aware (SiteHeader in this layout) and reads live data
// from Postgres. Render on demand so builds never touch the database.
export const dynamic = "force-dynamic";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "ZitiHub — Custom ROMs for OnePlus Nord CE 3 5G (ziti)",
    template: "%s — ZitiHub",
  },
  description:
    "Discover custom ROMs, releases, screenshots, installation guides, and maintainers for the OnePlus Nord CE 3 5G (ziti).",
  openGraph: {
    siteName: "ZitiHub",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} ${mono.variable} flex min-h-screen flex-col antialiased`}>
        <ThemeScript />
        <SiteHeader user={user} />
        <NoticeBar />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}

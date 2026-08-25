import type { Metadata } from "next";
import { requireUser } from "@/lib/auth-guards";
import { MaintainerNav } from "@/components/maintainer/maintainer-nav";

export const metadata: Metadata = {
  title: "Maintainer Dashboard",
  robots: { index: false },
};

export default async function MaintainerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <div className="mx-auto shell px-4 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Maintainer Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Signed in as {user.name} (@{user.username})
        </p>
      </header>
      <MaintainerNav isAdmin={user.role === "ADMIN"} />
      <div className="pt-8">{children}</div>
    </div>
  );
}

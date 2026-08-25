import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth-guards";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();

  return (
    <div className="mx-auto shell px-4 py-10">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Admin Panel</h1>
        <p className="text-sm text-muted-foreground">Signed in as {admin.name ?? admin.username}</p>
      </header>
      <AdminNav />
      <div className="pt-8">{children}</div>
    </div>
  );
}

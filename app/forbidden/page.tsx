import Link from "next/link";
import { getCurrentUser } from "@/lib/auth-guards";

export default async function ForbiddenPage() {
  const user = await getCurrentUser();
  const pendingApproval = user?.role === "USER";

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-7xl font-bold text-warning">403</p>
      <h1 className="mt-4 text-2xl font-semibold">
        {pendingApproval ? "Awaiting approval" : "Access denied"}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {pendingApproval
          ? "Your account has been created, but an admin needs to approve your maintainer access before you can publish ROMs. You'll be able to open the dashboard once approved."
          : "Your account does not have permission to view this page."}
      </p>
      <Link href="/" className="mt-6 rounded-md border px-4 py-2 text-sm hover:bg-secondary">
        Go home
      </Link>
    </div>
  );
}

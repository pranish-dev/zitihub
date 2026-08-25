import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-7xl font-bold text-warning">403</p>
      <h1 className="mt-4 text-2xl font-semibold">Access denied</h1>
      <p className="mt-2 text-muted-foreground">
        Your account does not have permission to view this page.
      </p>
      <Link href="/" className="mt-6 rounded-md border px-4 py-2 text-sm hover:bg-secondary">
        Go home
      </Link>
    </div>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-7xl font-bold text-primary">404</p>
      <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted-foreground">
        This ROM, device or page does not exist — it may have been removed or
        unpublished.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/roms"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Browse ROMs
        </Link>
        <Link href="/" className="rounded-md border px-4 py-2 text-sm hover:bg-secondary">
          Go home
        </Link>
      </div>
    </div>
  );
}

import Link from "next/link";
import { Smartphone } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto grid shell gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 font-semibold">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Smartphone className="size-4" />
            </span>
            Ziti<span className="-ml-1.5 text-primary">Hub</span>
          </div>
          <p className="mt-3 max-w-xs text-muted-foreground">
            Community ROM hub for the OnePlus Nord CE 3 5G (codename{" "}
            <code className="rounded bg-secondary px-1 py-0.5">ziti</code>).
          </p>
        </div>
        <nav aria-label="Site" className="grid gap-2 text-muted-foreground">
          <p className="font-medium text-foreground">Site</p>
          <Link href="/roms" className="hover:text-foreground">ROM directory</Link>
          <Link href="/search" className="hover:text-foreground">Search</Link>
          <Link href="/about" className="hover:text-foreground">About</Link>
          <Link href="/contact" className="hover:text-foreground">Contact</Link>
        </nav>
        <div className="grid gap-2 text-muted-foreground">
          <p className="font-medium text-foreground">Maintainers</p>
          <Link href="/register" className="hover:text-foreground">Become a maintainer</Link>
          <Link href="/login" className="hover:text-foreground">Log in</Link>
          <Link href="/forgot-password" className="hover:text-foreground">Forgot password</Link>
        </div>
      </div>
      <div className="border-t px-4 py-4">
        <p className="mx-auto shell text-xs leading-relaxed text-muted-foreground">
          ZitiHub is an independent community directory. We host information only —
          never ROM binaries — and do not guarantee that listings, downloads or
          flashing guides are correct or safe. Always verify checksums and
          device-specific instructions before flashing.
        </p>
      </div>
    </footer>
  );
}

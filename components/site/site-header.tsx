"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Smartphone, X, LayoutDashboard, Search } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { signOutAction } from "@/server/actions/signout";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/roms", label: "ROMs" },
  { href: "/search", label: "Search" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

type SessionUser = {
  id?: string;
  username?: string;
  displayName?: string | null;
  role?: string;
};

export function SiteHeader({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-[60px] shell items-center gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-[0_0_18px_-4px_var(--primary)]">
            <Smartphone className="size-4" />
          </span>
          <span>
            Ziti<span className="text-primary">Hub</span>
          </span>
        </Link>

        <form
          action="/search"
          role="search"
          className="ml-2 hidden min-w-0 flex-1 items-center lg:flex"
        >
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              name="q"
              placeholder="Search ROMs, maintainers…"
              aria-label="Search ROMs"
              className="h-9 w-full rounded-full border border-input bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </form>

        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Main">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
                pathname.startsWith(item.href) && item.href !== "/" &&
                  "text-foreground font-medium",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-2">
          <ThemeToggle />
          {user ? (
            <>
              {user.role !== "USER" && (
                <Link
                  href="/maintainer"
                  className="hidden items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors hover:bg-secondary sm:inline-flex"
                >
                  <LayoutDashboard className="size-4" /> Dashboard
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="hidden rounded-md border px-3 py-1.5 text-sm transition-colors hover:bg-secondary sm:inline-block"
                >
                  Admin
                </Link>
              )}
              <form action={signOutAction} className="hidden sm:block">
                <button
                  type="submit"
                  className="cursor-pointer rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
              >
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Become a Maintainer
              </Link>
            </div>
          )}

          <button
            className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="border-t px-4 pb-4 pt-2 md:hidden"
          aria-label="Mobile navigation"
        >
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-md px-3 py-2 text-sm hover:bg-secondary"
            >
              {item.label}
            </Link>
          ))}
          <div className="mt-2 flex flex-col gap-2 border-t pt-3">
            {user ? (
              <>
                {user.role !== "USER" && (
                  <Link href="/maintainer" className="rounded-md px-3 py-2 text-sm hover:bg-secondary">
                    Dashboard
                  </Link>
                )}
                {user.role === "ADMIN" && (
                  <Link href="/admin" className="rounded-md px-3 py-2 text-sm hover:bg-secondary">
                    Admin panel
                  </Link>
                )}
                <SignoutButton full />
              </>
            ) : (
              <>
                <Link href="/login" className="rounded-md px-3 py-2 text-sm hover:bg-secondary">
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="rounded-md bg-primary px-3 py-2 text-center text-sm font-medium text-primary-foreground"
                >
                  Become a Maintainer
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

function SignoutButton({ full }: { full?: boolean }) {
  return (
    <form action={signOutAction}>
      <button
        type="submit"
        className={cn(
          "cursor-pointer rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground",
          full && "block w-full text-left hover:bg-secondary hover:text-foreground",
        )}
      >
        Sign out
      </button>
    </form>
  );
}

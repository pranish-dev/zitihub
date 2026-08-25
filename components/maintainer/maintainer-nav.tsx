"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/maintainer", label: "Overview" },
  { href: "/maintainer/roms", label: "My ROMs" },
  { href: "/maintainer/profile", label: "Profile" },
];

export function MaintainerNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto border-b pb-2" aria-label="Dashboard">
      {[...items, ...(isAdmin ? [{ href: "/admin", label: "Admin panel" }] : [])].map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-secondary ${
            (pathname === item.href || (item.href !== "/maintainer" && pathname.startsWith(item.href)))
              ? "bg-secondary font-medium text-foreground"
              : "text-muted-foreground"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

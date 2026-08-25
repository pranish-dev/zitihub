"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** Accessible client-side tab switcher (scrolls to section anchors on mobile). */
export function TabNav({
  tabs,
  active,
}: {
  tabs: { id: string; label: string; badge?: number }[];
  active: string;
}) {
  return (
    <nav
      className="sticky top-[60px] z-30 mb-8 border-b bg-background/90 backdrop-blur"
      aria-label="ROM sections"
    >
      <div className="mx-auto shell overflow-x-auto px-4">
        <div className="flex gap-1 py-2" role="tablist">
          {tabs.map((tab) => (
            <a
              key={tab.id}
              href={`#${tab.id}`}
              role="tab"
              aria-selected={active === tab.id}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-secondary",
                active === tab.id
                  ? "bg-secondary font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {tab.label}
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs text-muted-foreground">
                  {tab.badge}
                </span>
              )}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}

export function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 border-t py-10 first:border-t-0 first:pt-0">
      <h2 className="mb-4 text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

export function ActiveSectionTracker({ ids }: { ids: string[] }) {
  const [active, setActive] = React.useState(ids[0] ?? "");

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);

  return <TabNav active={active} tabs={ids.map((id) => ({ id, label: labelFor(id) }))} />;
}

function labelFor(id: string): string {
  const labels: Record<string, string> = {
    overview: "Overview",
    features: "Features",
    working: "Working / Known Issues",
    releases: "Releases",
    screenshots: "Screenshots",
    downloads: "Downloads",
    installation: "Installation Guide",
    changelog: "Changelog",
    maintainer: "Maintainer",
    comments: "Comments",
  };
  return labels[id] ?? id;
}

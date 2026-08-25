import type { Metadata } from "next";
import Link from "next/link";
import { listRoms } from "@/server/queries";
import { RomCard } from "@/components/rom/rom-card";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";

export const metadata: Metadata = {
  title: "ROM Directory",
  description:
    "Browse and filter custom ROMs for the OnePlus Nord CE 3 5G (ziti) — by Android version, status, type and maintainer.",
  alternates: { canonical: "/roms" },
};

const SORTS = [
  { value: "updated", label: "Recently updated" },
  { value: "newest", label: "Recently added" },
  { value: "downloads", label: "Most downloaded" },
  { value: "alpha", label: "Alphabetical" },
];

type SearchParams = Promise<{
  q?: string;
  android?: string;
  channel?: string;
  type?: string;
  maintainer?: string;
  sort?: string;
  page?: string;
}>;

export default async function RomsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const { roms, total, pages } = await listRoms({
    q: sp.q,
    android: sp.android,
    channel: sp.channel,
    type: sp.type,
    maintainer: sp.maintainer,
    sort: sp.sort,
    page,
    perPage: 12,
  });

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      if (v && k !== "page") params.set(k, v);
    }
    params.set("page", String(p));
    return `/roms?${params.toString()}`;
  };

  return (
    <div className="mx-auto shell px-4 py-12">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">ROM Directory</h1>
          <p className="mt-1 text-muted-foreground">
            Custom ROMs for the OnePlus Nord CE 3 5G (codename{" "}
            <code className="rounded bg-secondary px-1 py-0.5">ziti</code>)
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {total} ROM{total === 1 ? "" : "s"} found
        </p>
      </header>

      {/* Filters */}
      <form method="GET" action="/roms" className="mt-6 grid gap-3 rounded-lg border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
        <FilterField label="Search">
          <Input
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Name, maintainer, features…"
            aria-label="Search ROMs"
          />
        </FilterField>
        <FilterField label="Android version">
          <Select name="android" defaultValue={sp.android ?? ""} aria-label="Android version">
            <option value="">Any</option>
            {["16", "15", "14", "13", "12"].map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </Select>
        </FilterField>
        <FilterField label="Status">
          <Select name="channel" defaultValue={sp.channel ?? ""} aria-label="Status">
            <option value="">Any</option>
            <option value="STABLE">Stable</option>
            <option value="BETA">Beta</option>
            <option value="UNOFFICIAL">Unofficial</option>
            <option value="EXPERIMENTAL">Experimental</option>
            <option value="DISCONTINUED">Discontinued</option>
          </Select>
        </FilterField>
        <FilterField label="Type">
          <Select name="type" defaultValue={sp.type ?? ""} aria-label="ROM type">
            <option value="">Any</option>
            <option value="AOSP">AOSP</option>
            <option value="LINEAGE_BASED">LineageOS-based</option>
            <option value="PIXEL_BASED">Pixel-based</option>
            <option value="HYPEROS_BASED">HyperOS-based</option>
            <option value="ONEUI_BASED">OneUI-based</option>
            <option value="OTHER">Other</option>
          </Select>
        </FilterField>
        <FilterField label="Sort by">
          <Select name="sort" defaultValue={sp.sort ?? "updated"} aria-label="Sort by">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </Select>
        </FilterField>
        <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-5 lg:justify-end">
          <button
            type="submit"
            className="h-9 cursor-pointer rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Apply filters
          </button>
          <Link
            href="/roms"
            className="inline-flex h-9 items-center rounded-md border px-4 text-sm hover:bg-secondary"
          >
            Reset
          </Link>
        </div>
      </form>

      {/* Results */}
      {roms.length === 0 ? (
        <Card className="mt-8 p-12 text-center">
          <p className="font-medium">No ROMs found{sp.android ? ` for Android ${sp.android}` : ""}.</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Try adjusting or resetting your filters. New ROMs are added regularly
            by community maintainers.
          </p>
          <Link
            href="/roms"
            className="mt-4 inline-block rounded-md border px-4 py-2 text-sm hover:bg-secondary"
          >
            Clear all filters
          </Link>
        </Card>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {roms.map((rom) => (
              <RomCard key={rom.id} rom={rom} />
            ))}
          </div>

          {pages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
              {page > 1 && (
                <Link href={pageHref(page - 1)} className="rounded-md border px-3 py-2 text-sm hover:bg-secondary" rel="prev">
                  ← Previous
                </Link>
              )}
              <span className="px-3 py-2 text-sm text-muted-foreground">
                Page {page} of {pages}
              </span>
              {page < pages && (
                <Link href={pageHref(page + 1)} className="rounded-md border px-3 py-2 text-sm hover:bg-secondary" rel="next">
                  Next →
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

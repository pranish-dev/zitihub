import type { Metadata } from "next";
import { Search } from "lucide-react";
import { listRoms } from "@/server/queries";
import { RomCard } from "@/components/rom/rom-card";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const metadata: Metadata = {
  title: "Search",
  description: "Search custom ROMs, maintainers, Android versions and features for the OnePlus Nord CE 3 5G (ziti).",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const results = query
    ? await listRoms({ q: query, perPage: 24 })
    : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Search</h1>
      <p className="mt-1 text-muted-foreground">
        Search ROM names, descriptions, maintainers, Android versions and features.
      </p>

      <form method="GET" action="/search" className="mt-6 flex gap-2">
        <Input
          name="q"
          defaultValue={query}
          placeholder="e.g. lineage, camera fix, android 15…"
          aria-label="Search query"
          autoFocus
        />
        <button
          type="submit"
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Search className="size-4" /> Search
        </button>
      </form>

      {results === null ? (
        <Card className="mt-8 p-10 text-center text-muted-foreground">
          Type a query above to search the ROM directory.
        </Card>
      ) : results.total === 0 ? (
        <Card className="mt-8 p-12 text-center">
          <p className="font-medium">
            No ROMs found{query ? ` for \u201c${query}\u201d` : ""}.
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Try a shorter or different keyword — for example a ROM name
            (&ldquo;lineage&rdquo;), a maintainer username, or an Android
            version (&ldquo;15&rdquo;).
          </p>
        </Card>
      ) : (
        <>
          <p className="mt-8 text-sm text-muted-foreground">
            {results.total} result{results.total === 1 ? "" : "s"} for{" "}
            <strong>&ldquo;{query}&rdquo;</strong>
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {results.roms.map((rom) => (
              <RomCard key={rom.id} rom={rom} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

import { Layers } from "lucide-react";

function ShimmerBar({ className }: { className: string }) {
  return (
    <div
      aria-hidden
      className={`shimmer relative overflow-hidden rounded-md bg-muted ${className}`}
    />
  );
}

export default function Loading() {
  return (
    <div className="mx-auto shell px-4 py-20" role="status" aria-label="Loading page">
      <div className="fade-up flex flex-col items-center">
        {/* Spinner: rotating arc around a glowing brand mark */}
        <div className="relative flex size-16 items-center justify-center">
          <span
            aria-hidden
            className="loader-glow absolute inset-0 rounded-full bg-primary/25 blur-xl"
          />
          <svg
            aria-hidden
            viewBox="0 0 50 50"
            className="loader-ring absolute inset-0 size-16"
          >
            <circle
              cx="25"
              cy="25"
              r="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="70 130"
              className="text-primary"
            />
          </svg>
          <span className="relative flex size-9 items-center justify-center rounded-xl border bg-card shadow-sm">
            <Layers className="size-4.5 text-primary" aria-hidden />
          </span>
        </div>

        <p className="mt-5 text-sm font-medium tracking-wide text-muted-foreground">
          Loading…
        </p>
      </div>

      {/* Skeleton preview of the page that is coming */}
      <div className="mx-auto mt-12 max-w-3xl space-y-3" aria-hidden>
        <ShimmerBar className="h-8 w-2/5 max-w-xs" />
        <div className="grid gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border bg-card p-4">
              <ShimmerBar className="aspect-video w-full rounded-lg" />
              <ShimmerBar className="mt-3 h-4 w-3/4" />
              <ShimmerBar className="mt-2 h-3 w-full" />
              <ShimmerBar className="mt-1.5 h-3 w-5/6" />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">Loading, please wait…</span>
    </div>
  );
}

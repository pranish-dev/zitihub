"use client";

import * as React from "react";
import { X } from "lucide-react";

export type GalleryImage = {
  id: string;
  url: string;
  caption?: string | null;
};

/**
 * Fullscreen lightbox with keyboard navigation.
 *
 * Screenshot URLs are maintainer-provided and may point at arbitrary
 * external hosts, so we render plain <img> tags (no next/image optimizer,
 * which requires per-host allowlisting). URLs come from our own database
 * after server-side validation; rendering is sandboxed by the browser.
 */
export function ScreenshotLightbox({ images }: { images: GalleryImage[] }) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);

  const close = () => setOpenIndex(null);

  React.useEffect(() => {
    if (openIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight")
        setOpenIndex((i) => (i === null ? i : (i + 1) % images.length));
      if (e.key === "ArrowLeft")
        setOpenIndex((i) =>
          i === null ? i : (i - 1 + images.length) % images.length,
        );
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [openIndex, images.length]);

  if (images.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No screenshots provided yet.
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((img, i) => (
          <button
            key={img.id}
            onClick={() => setOpenIndex(i)}
            className="group relative aspect-[9/19] overflow-hidden rounded-lg border bg-muted"
            aria-label={`Open screenshot ${i + 1}${img.caption ? `: ${img.caption}` : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- external maintainer-hosted URLs */}
            <img
              src={img.url}
              alt={img.caption ?? `Screenshot ${i + 1}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform group-hover:scale-[1.03]"
            />
          </button>
        ))}
      </div>

      {openIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot viewer"
          onClick={close}
        >
          <button
            className="absolute right-4 top-4 rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white"
            onClick={close}
            aria-label="Close viewer"
          >
            <X className="size-6" />
          </button>
          <div
            className="relative h-full w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- external maintainer-hosted URLs */}
            <img
              src={images[openIndex].url}
              alt={images[openIndex].caption ?? `Screenshot ${openIndex + 1}`}
              referrerPolicy="no-referrer"
              className="mx-auto h-full w-auto object-contain"
            />
          </div>
          {images[openIndex].caption && (
            <p className="mt-3 max-w-lg text-center text-sm text-white/80">
              {images[openIndex].caption}
            </p>
          )}
        </div>
      )}
    </>
  );
}

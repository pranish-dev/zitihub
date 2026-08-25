"use client";

import * as React from "react";
import { Megaphone, X } from "lucide-react";

const STORAGE_KEY = "zitihub-notice-dismissed-v1";

/**
 * Site-wide announcement bar. Shows the current firmware advisory.
 */
export function NoticeBar() {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) !== "1") setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      /* private mode */
    }
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Announcement"
      className="border-b border-primary/25 bg-primary/10"
    >
      <div className="mx-auto flex shell items-start gap-3 px-4 py-2 text-[13px] leading-relaxed">
        <Megaphone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <p className="min-w-0 flex-1">
          <strong className="font-semibold">Firmware advisory:</strong> all ROM
          updates (from 14 Nov 2025) are pushed without firmware.{" "}
          <span className="text-muted-foreground">
            1301-firmware users can&apos;t go back to older stock/custom ROMs;
            non-1301 users shouldn&apos;t revert to these builds.
          </span>
        </p>
        <button
          onClick={dismiss}
          aria-label="Dismiss announcement"
          className="-m-1 cursor-pointer rounded p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

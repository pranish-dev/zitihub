"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <button
      onClick={copy}
      aria-label="Copy command"
      title="Copy command"
      className="absolute right-2 top-2 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border bg-background/80 text-muted-foreground opacity-80 transition hover:text-foreground hover:opacity-100"
    >
      {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
    </button>
  );
}

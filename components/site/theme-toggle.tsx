"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [dark, setDark] = React.useState<boolean | null>(null);

  React.useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  };

  return (
    <button
      onClick={toggle}
      className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      aria-label="Toggle dark mode"
      suppressHydrationWarning
    >
      {dark === null ? (
        <Moon className="size-4 opacity-0" />
      ) : dark ? (
        <Sun className="size-4" />
      ) : (
        <Moon className="size-4" />
      )}
    </button>
  );
}

/** Injected before paint to prevent flash of wrong theme. */
export function ThemeScript() {
  const code = `try{const t=localStorage.getItem("theme");const d=t? t==="dark" : true;document.documentElement.classList.toggle("dark",d)}catch(e){document.documentElement.classList.add("dark")}`;
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}

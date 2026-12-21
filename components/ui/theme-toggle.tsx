"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

// The inline script in app/layout.tsx sets data-theme before paint (system theme unless a
// manual choice is stored). This toggle flips it and remembers the choice.

const KEY = "buzzer:theme";
const listeners = new Set<() => void>();
const current = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};

export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${KEY}");if(t!=="dark"&&t!=="light")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;}catch(e){}})();`;

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, current, () => "light");
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      aria-label={`Switch to ${next} theme`}
      onClick={() => {
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem(KEY, next);
        } catch {
          /* storage blocked: the switch lasts for this page */
        }
        listeners.forEach((l) => l());
      }}
      className={cn(
        "inline-flex h-36 w-36 items-center justify-center rounded-full text-primary-label transition-[opacity,transform] hover:opacity-80 active:scale-[0.96] sm:h-32 sm:w-32",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-primary-background",
        className,
      )}
    >
      {theme === "dark" ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  );
}

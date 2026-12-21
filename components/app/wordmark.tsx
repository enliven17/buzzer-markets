"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/** `[buzzer]` in super-title; collapses to `[b]` once the page scrolls (DESIGN §5.2). */
export function Wordmark({ className, collapse = true }: { className?: string; collapse?: boolean }) {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    if (!collapse) return;
    const on = () => setSmall(window.scrollY > 48);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [collapse]);

  return (
    <Link href="/" aria-label="buzzer home" className={cn("super-title inline-flex rounded-8 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2", className)}>
      <span aria-hidden>[</span>
      <span aria-hidden>b</span>
      <span aria-hidden className={cn("inline-block overflow-hidden whitespace-nowrap transition-[max-width] duration-300", small ? "max-w-0" : "max-w-[5em]")}>
        uzzer
      </span>
      <span aria-hidden>]</span>
    </Link>
  );
}

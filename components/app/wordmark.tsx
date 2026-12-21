"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

/** The [buzzer] lockup; collapses to the [b] mark once the page scrolls (DESIGN §5.2). Hover turns the record. */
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
    <Link
      href="/"
      aria-label="buzzer home"
      className={cn(
        "super-title inline-flex items-center rounded-8 py-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2",
        className,
      )}
    >
      <Logo collapsed={small} detail="small" />
    </Link>
  );
}

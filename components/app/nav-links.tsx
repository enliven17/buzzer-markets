"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export const NAV = [
  { href: "/live", label: "live" },
  { href: "/portfolio", label: "portfolio" },
  { href: "/membership", label: "membership" },
] as const;

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`) || (href === "/live" && pathname.startsWith("/market/"));
}

/** `[live] [portfolio] [membership]`, body-semibold, gap-24. */
export function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={cn("flex items-center gap-24", className)}>
      {NAV.map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "body-semibold rounded-8 transition-opacity duration-300 ease-in-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2",
              active ? "text-primary-label" : "text-secondary-label-aa",
            )}
          >
            [{label}]
          </Link>
        );
      })}
    </nav>
  );
}

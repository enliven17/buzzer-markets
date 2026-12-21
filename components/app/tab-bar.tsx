"use client";

import { Broadcast, ChartPieSlice, Ticket } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { isActive, NAV } from "./nav-links";

const ICONS = { "/live": Broadcast, "/portfolio": ChartPieSlice, "/membership": Ticket } as const;

/** Mobile bottom tab bar (below sm). Height is --tabbar-h so playbars can sit above it. */
export function TabBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-[6] border-t border-black/5 bg-primary-background pb-[env(safe-area-inset-bottom)] dark:border-white/5 sm:hidden">
      <ul className="flex h-[56px] items-stretch">
        {NAV.map(({ href, label }) => {
          const Icon = ICONS[href];
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "footnote-semibold flex h-full flex-col items-center justify-center gap-2 capitalize transition-opacity active:opacity-60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-current",
                  active ? "text-primary-label" : "text-secondary-label-aa",
                )}
              >
                <Icon size={22} weight={active ? "fill" : "regular"} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

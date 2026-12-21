import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * CSS marquee: two copies of the strip translate by half their width. Pauses on hover and
 * focus, stops under reduced motion. The duplicate is hidden from assistive tech.
 */
export function Marquee({ children, seconds = 40, className }: { children: ReactNode; seconds?: number; className?: string }) {
  return (
    <div className={cn("group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_64px,#000_calc(100%-64px),transparent)]", className)}>
      <div
        className="flex w-max animate-marquee gap-12 group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:animate-none"
        style={{ animationDuration: `${seconds}s` }}
      >
        <div className="flex shrink-0 gap-12">{children}</div>
        <div className="flex shrink-0 gap-12" aria-hidden inert>
          {children}
        </div>
      </div>
    </div>
  );
}

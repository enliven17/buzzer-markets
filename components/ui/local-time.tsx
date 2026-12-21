"use client";

import { useMounted } from "@/hooks/use-sports";

const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });

/** "7:42 PM" in the viewer's timezone. Empty during SSR so server and client markup agree. */
export function LocalTime({ t, className }: { t: number; className?: string }) {
  const mounted = useMounted();
  return (
    <time dateTime={new Date(t * 1000).toISOString()} className={className}>
      {mounted ? fmt.format(new Date(t * 1000)) : ""}
    </time>
  );
}

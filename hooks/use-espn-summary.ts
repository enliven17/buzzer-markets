"use client";

import { useEffect, useState } from "react";

import { type EspnSummary, espnEventId } from "@/lib/espn";
import type { Game } from "@/lib/games";

export type { EspnSummary, MarginPoint, StatPair } from "@/lib/espn";

const REFRESH_MS = 30_000;

/** Through /api/espn (the CSP keeps the browser on our origin). undefined while loading, null when ESPN has nothing. */
export function useEspnSummary(game: Pick<Game, "key" | "sport" | "league" | "state"> | null): EspnSummary | null | undefined {
  const [data, setData] = useState<EspnSummary | null | undefined>(undefined);
  const id = game ? espnEventId(game.key) : null;
  const url = game && id && game.sport !== "tennis" ? `/api/espn?sport=${game.sport}&league=${encodeURIComponent(game.league)}&event=${id}` : null;
  const live = game?.state === "in";

  useEffect(() => {
    if (!url) return;
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(String(res.status));
        const parsed = (await res.json()) as EspnSummary;
        if (alive) setData(parsed.stats.length || parsed.margin.length > 1 || parsed.leaders.length ? parsed : null);
      } catch {
        if (alive) setData((d) => d ?? null);
      }
    };
    void load();
    const t = live ? window.setInterval(() => document.visibilityState === "visible" && void load(), REFRESH_MS) : 0;
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [url, live]);

  return url ? data : null;
}

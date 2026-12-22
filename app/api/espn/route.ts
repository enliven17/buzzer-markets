import { NextResponse } from "next/server";

import { ESPN_BASE, parseSummary, type RawSummary, SPORT_PATH } from "@/lib/espn";
import type { Game } from "@/lib/games";

// Same-origin proxy for ESPN's public game summary: validated params, parsed down to the few stats the page draws.

const SPORTS = new Set<Game["sport"]>(["basketball", "football", "soccer"]);

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const sport = q.get("sport") as Game["sport"] | null;
  const league = q.get("league") ?? "";
  const event = q.get("event") ?? "";
  if (!sport || !SPORTS.has(sport) || !/^[a-z0-9.]{2,24}$/.test(league) || !/^\d{6,12}$/.test(event)) {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  try {
    const res = await fetch(`${ESPN_BASE}/${SPORT_PATH[sport]}/${league}/summary?event=${event}`, { next: { revalidate: 15 }, signal: AbortSignal.timeout(6_000) });
    if (!res.ok) return NextResponse.json({ error: "upstream" }, { status: 502 });
    return NextResponse.json(parseSummary((await res.json()) as RawSummary, sport), { headers: { "cache-control": "public, max-age=15, s-maxage=30" } });
  } catch {
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }
}

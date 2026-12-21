"use client";

import { useMemo } from "react";

import type { Id } from "@/convex/_generated/dataModel";
import { useLiveQuery } from "@/hooks/use-convex-live";
import { api, toMarket } from "@/lib/convex";
import { type Game, type Pulse, toGame } from "@/lib/games";
import type { Market } from "@/lib/types";

// Reactive Convex reads seeded with the server render. Without a deployment they return the seed.

const docId = (id: string) => !/^\d+$/.test(id) && /^[a-z0-9]+$/i.test(id);

export function useBoardGames(initial: Game[]): Game[] {
  const rows = useLiveQuery(api.liveData.board, {});
  return useMemo(() => (rows ? rows.flatMap((r) => toGame(r) ?? []) : initial), [rows, initial]);
}

/** Full market (history, trail) kept live. */
export function useMarketDetail(id: string, initial: Market | null): Market | null {
  const row = useLiveQuery(api.markets.get, { id });
  return useMemo(() => (row ? toMarket(row) : initial), [row, initial]);
}

export function useGame(marketId: string, initial: Game | null): Game | null {
  const row = useLiveQuery(api.liveData.game, docId(marketId) ? { marketId: marketId as Id<"markets"> } : "skip");
  return useMemo(() => (row ? toGame(row) : initial), [row, initial]);
}

export function usePulses(marketId: string, initial: Pulse[]): Pulse[] {
  const rows = useLiveQuery(api.liveData.pulses, docId(marketId) ? { marketId: marketId as Id<"markets"> } : "skip");
  return useMemo(() => (rows ? rows.map(({ t, from, to, note }) => ({ t, from, to, note })) : initial), [rows, initial]);
}

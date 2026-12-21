// Live oracle tick: game stats -> fair price -> `reanchor` inside the rollup.
// Called in a short loop while games are in play. Pure chain + feed logic;
// persistence (game snapshots, price ticks) is the caller's job.

import type { Keypair } from "@solana/web3.js";
import { ix } from "../../lib/buzzer";
import { cdf } from "../../lib/buzzer/math";
import { erConnection, fetchMarket, sendIxs } from "../../lib/buzzer/server";
import { Game, LEAGUES, feedWinProbability, scoreboard } from "./feed";
import { addedTimeProbability, fairProbability, targetZ } from "./model";
import { replayData, replayGameAt } from "./replay";

export interface TickMarket {
  chainId: number;
  league: string;
  eventId: string;
  /** Set for replays: the game plays back from `start` over `duration` seconds. */
  replay?: { start: number; duration: number };
  /** Unset: P(home wins), halts when regulation ends. Late markets halt at the final whistle. */
  market?: "added-time" | "overtime";
  /** The market's rules promise a halt when regulation ends. Unset for markets created before that rule. */
  regulationHalt?: boolean;
}

export interface TickResult {
  chainId: number;
  game?: Game;
  fair?: number;
  from?: number;
  to?: number;
  halted?: boolean;
  skipped?: string;
}

/** Smallest move worth a transaction, in probability points. */
const MIN_MOVE = 0.004;
/** Re-send even without a move so the price never sits stale for long. */
const HEARTBEAT_SECS = 60;

/** Main markets halt when regulation ends (added time and OT are their own bet); late markets at the final whistle. */
export const shouldHalt = (m: Pick<TickMarket, "market" | "regulationHalt">, g: Game) => g.state === "post" || (!m.market && !!m.regulationHalt && !!g.regulationOver);

const gameKey = (m: TickMarket) => (m.replay ? `replay:${m.league}:${m.eventId}:${m.replay.start}` : `${m.league}:${m.eventId}`);

export async function gamesFor(markets: TickMarket[], now: number): Promise<Map<string, Game>> {
  const out = new Map<string, Game>();
  for (const m of markets.filter((x) => x.replay)) {
    const lg = LEAGUES.find((x) => x.league === m.league);
    const data = lg ? await replayData(lg, m.eventId).catch(() => null) : null;
    if (data) out.set(gameKey(m), { ...replayGameAt(data.base, data.timeline, m.replay!.start, now, m.replay!.duration), key: gameKey(m) });
  }
  const leagues = [...new Set(markets.filter((x) => !x.replay).map((m) => m.league))];
  const boards = await Promise.all(
    leagues.map((l) => {
      const lg = LEAGUES.find((x) => x.league === l);
      return lg ? scoreboard(lg).catch(() => [] as Game[]) : Promise.resolve([] as Game[]);
    }),
  );
  for (const g of boards.flat()) out.set(g.key, g);
  return out;
}

export async function tickMarkets(oracle: Keypair, markets: TickMarket[], now = Math.floor(Date.now() / 1000)): Promise<TickResult[]> {
  const games = await gamesFor(markets, now);
  const er = erConnection();
  const out: TickResult[] = [];
  for (const m of markets) {
    const game = games.get(gameKey(m));
    if (!game) {
      out.push({ chainId: m.chainId, skipped: "game not on scoreboard" });
      continue;
    }
    try {
      const live = await fetchMarket(BigInt(m.chainId), undefined, er);
      if (!live?.delegated || live.account.state !== 0 || now >= Number(live.account.close_time)) {
        out.push({ chainId: m.chainId, game, skipped: "not tradable" });
        continue;
      }
      const from = cdf(live.account.z);
      const halt = shouldHalt(m, game);
      if (game.state === "pre" && !halt) {
        out.push({ chainId: m.chainId, game, from, skipped: "pre-game" });
        continue;
      }
      const feedP = m.replay ? game.live.feedHomeWin : game.state === "in" && m.market !== "added-time" ? await feedWinProbability(game) : undefined;
      const fair = m.market === "added-time" ? addedTimeProbability(game.live, m.league) : fairProbability({ ...game.live, feedHomeWin: feedP });
      // On a halt pin the price to the model: ~0/1 at the final whistle, the live fair value when regulation ends.
      const z = targetZ(fair, from, halt ? 1 : 0.7);
      const to = cdf(z);
      const stale = now - Number(live.account.live_ts) > HEARTBEAT_SECS;
      if (!halt && Math.abs(to - from) < MIN_MOVE && !stale) {
        out.push({ chainId: m.chainId, game, fair, from, skipped: "no move" });
        continue;
      }
      const seq = BigInt(Math.max(now, Number(live.account.live_seq) + 1));
      await sendIxs(er, oracle, [ix.reanchor({ oracle: oracle.publicKey, marketId: BigInt(m.chainId), z, seq, halt })], { er: true });
      out.push({ chainId: m.chainId, game, fair, from, to, halted: halt });
    } catch (e) {
      out.push({ chainId: m.chainId, game, skipped: String(e).slice(0, 160) });
    }
  }
  return out;
}

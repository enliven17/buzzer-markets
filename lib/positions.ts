// Chain positions to UI rows: valuation, settlement and claimability. Pure, shared by the portfolio.

import { OUTCOME, type PositionData, STATE } from "./buzzer";
import { valuePosition, type PositionView } from "./leverage";
import type { LiveMarket } from "./live";
import type { Market, Position } from "./types";

const BPS = 10_000;
const usd = (micro: bigint) => Number(micro) / 1e6;

export interface PositionRow {
  key: string;
  position: Position;
  market: Market;
  view: PositionView;
  /** USD claimable once resolved, null while trading. */
  claimable: number | null;
  /** Trading has ended but the result is not final yet. */
  settling: boolean;
  demo: boolean;
}

/** Chain position (micro units) to the UI position (whole USD). */
export function toPosition(p: PositionData, feeBps: number): Position {
  const margin = usd(p.margin);
  const debt = usd(p.debt);
  const shares = usd(p.shares);
  const spent = (margin + debt) * (1 - feeBps / BPS);
  return {
    marketId: String(p.market_id),
    side: p.side === 0 ? "yes" : "no",
    shares,
    margin,
    debt,
    accrued: usd(p.accrued),
    entryPrice: shares > 0 ? spent / shares : 0,
    leverage: margin > 0 ? (margin + debt) / margin : 1,
    openedAt: Number(p.opened_at),
  };
}

/** Payout per share once resolved, from the chain account when known. */
function settledMark(position: Position, market: Market, live: LiveMarket | undefined): number | null {
  if (live && live.account.state === STATE.RESOLVED) {
    const o = live.account.outcome;
    if (o === OUTCOME.INVALID) return position.side === "yes" ? live.account.final_price_yes : 1 - live.account.final_price_yes;
    return (o === OUTCOME.YES) === (position.side === "yes") ? 1 : 0;
  }
  if (market.state !== "resolved") return null;
  const o = market.outcome ?? "invalid";
  if (o === "invalid") return position.side === "yes" ? market.yesPrice : 1 - market.yesPrice;
  return o === position.side ? 1 : 0;
}

export function toRow(position: Position, market: Market, live: LiveMarket | undefined, demo: boolean): PositionRow {
  const key = `${position.marketId}:${position.side}`;
  const mark = settledMark(position, market, live);
  if (mark !== null) {
    const value = position.shares * mark;
    const pnl = value - position.margin;
    return {
      key,
      position,
      market,
      demo,
      settling: false,
      claimable: value,
      view: { mark, value, equity: value, pnl, pnlPct: position.margin > 0 ? pnl / position.margin : 0, health: 1, liqPrice: null },
    };
  }
  const open = live ? live.account.state === STATE.OPEN : market.state === "open";
  const priced = live ? { ...market, yesPrice: live.priceYes } : market;
  return { key, position, market, demo, claimable: null, settling: !open, view: valuePosition(position, priced, live?.pool) };
}

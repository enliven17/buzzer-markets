"use node";
// Indexer helper (called from tick.ts): mirrors on-chain market state into
// Convex and turns ER program events into the activity feed.
// Budget: one query and one batched mutation per run, plus trade inserts only
// for markets whose on-chain trade count changed.

import { internal } from "./_generated/api";
import { ActionCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { Connection } from "@solana/web3.js";
import { DELEGATION_PROGRAM_ID, amm, decodeMarket, eventsFromLogs, marketPda } from "../lib/buzzer";
import { baseConnection, erConnection } from "../lib/buzzer/server";

const TICK_EVERY = 15 * 60;

/** A backfill walk in progress: older signatures still to read, and the newest one seen when it started. */
type Gap = { before: string; head: string };

/**
 * Reads up to 100 signatures newer than the cursor. More than that in one tick opens a gap: the
 * cursor stays put and later ticks keep paging backwards from the oldest read until they reach it,
 * then jump to the head the walk started at. Inserts dedupe by signature, so rereads are safe.
 */
export async function newEvents(conn: Connection, chainId: number, cursor: string | null, gap: Gap | null) {
  const pda = marketPda(BigInt(chainId));
  const allSigs: Awaited<ReturnType<Connection["getSignaturesForAddress"]>> = [];
  let before = gap?.before;
  let complete = false;
  for (let page = 0; page < 4; page++) {
    const batch = await conn.getSignaturesForAddress(pda, { limit: 25, ...(cursor ? { until: cursor } : {}), ...(before ? { before } : {}) });
    allSigs.push(...batch);
    if (batch.length < 25) {
      complete = true;
      break;
    }
    before = batch[batch.length - 1].signature;
  }
  const out: { sig: string; events: ReturnType<typeof eventsFromLogs> }[] = [];
  let head = cursor;
  let allRead = true;
  for (const s of [...allSigs].reverse()) {
    if (s.err) {
      head = s.signature;
      continue;
    }
    const tx = await conn.getTransaction(s.signature, { maxSupportedTransactionVersion: 0 }).catch(() => null);
    if (!tx) {
      allRead = false;
      break; // Stop advancing on a transient RPC miss so we retry next tick without losing trades.
    }
    out.push({ sig: s.signature, events: eventsFromLogs(tx.meta?.logMessages ?? []) });
    head = s.signature;
  }
  if (!allRead && (gap || !complete)) return { out, cursor, gap }; // Retry this window next tick.
  if (!complete) return { out, cursor, gap: { before: allSigs[allSigs.length - 1].signature, head: gap?.head ?? allSigs[0].signature } };
  if (gap) return { out, cursor: gap.head, gap: null };
  return { out, cursor: head, gap: null };
}

export async function runIndexer(ctx: ActionCtx): Promise<string> {
  const base = baseConnection();
  const er = erConnection();
  const rows = await ctx.runQuery(internal.markets.syncState, {});
  if (!rows.length) return "no markets";
  const now = Math.floor(Date.now() / 1000);
  const updates: {
    id: Id<"markets">;
    priceYes: number;
    volume: number;
    liquidity: number;
    trades: number;
    tick: boolean;
    tickVolume: number;
  }[] = [];
  const changed: { row: (typeof rows)[number]; delegated: boolean }[] = [];
  const gaps = new Map((await ctx.runQuery(internal.markets.gapCursors, {})).map((c) => [c.name, c.value]));
  const gapOf = (name: string): Gap | null => {
    const [before, head] = gaps.get(`gap:${name}`)?.split(":") ?? [];
    return before && head ? { before, head } : null;
  };

  for (let i = 0; i < rows.length; i += 90) {
    const chunk = rows.slice(i, i + 90);
    const keys = chunk.map((m) => marketPda(BigInt(m.chainId)));
    const baseInfos = await base.getMultipleAccountsInfo(keys);
    const delegated = keys.filter((_, j) => baseInfos[j]?.owner.equals(DELEGATION_PROGRAM_ID));
    const erInfos = delegated.length ? await er.getMultipleAccountsInfo(delegated) : [];
    const erByKey = new Map(delegated.map((k, j) => [k.toBase58(), erInfos[j]]));
    chunk.forEach((m, j) => {
      const isDelegated = erByKey.has(keys[j].toBase58());
      const info = (isDelegated ? erByKey.get(keys[j].toBase58()) : null) ?? baseInfos[j];
      if (!info) return;
      const a = decodeMarket(info.data);
      const priceYes = amm.cdf(a.z);
      const volume = Number(a.volume) / 1e6;
      const trades = Number(a.trades);
      const moved = Math.abs(m.lastP - priceYes) > 0.001;
      const due = now - m.lastT >= TICK_EVERY;
      // An open backfill walk keeps going even once the trade count has caught up.
      const walking = !!gapOf(`sig:${isDelegated ? "er" : "base"}:${m.chainId}`);
      if (!moved && !due && trades === m.trades) {
        if (walking) changed.push({ row: m, delegated: isDelegated });
        return;
      }
      updates.push({
        id: m.id,
        priceYes,
        volume,
        liquidity: Number(a.cash) / 1e6,
        trades,
        tick: moved || due,
        tickVolume: Math.max(0, volume - m.volume),
      });
      if (trades !== m.trades || walking) changed.push({ row: m, delegated: isDelegated });
    });
  }
  if (updates.length) await ctx.runMutation(internal.markets.recordSyncBatch, { rows: updates });

  let traded = 0;
  for (const { row: m, delegated } of changed) {
    const cursorName = `sig:${delegated ? "er" : "base"}:${m.chainId}`;
    const cursor = await ctx.runQuery(internal.markets.getCursor, { name: cursorName });
    const gap = gapOf(cursorName);
    const next = await newEvents(delegated ? er : base, m.chainId, cursor, gap);
    const { out } = next;
    const tradeRows = out.flatMap(({ sig, events }) =>
      events
        .filter((e) => (e.name === "PositionOpened" || e.name === "PositionClosed") && Number(e.data.market_id) === m.chainId)
        .map((e) => {
          const d = e.data as Record<string, unknown>;
          const opened = e.name === "PositionOpened";
          return {
            marketId: m.id,
            chainId: m.chainId,
            owner: (d.owner as { toBase58(): string }).toBase58(),
            side: Number(d.side) === 0 ? "yes" : "no",
            kind: opened ? "open" : d.liquidation ? "liquidation" : "close",
            leverage: opened ? Number(d.lev_bps) / 10_000 : 0,
            amount: Number(opened ? d.margin : d.to_user) / 1e6,
            shares: Number(d.shares) / 1e6,
            priceYes: Number(d.price_yes),
            t: Number(d.ts),
            sig,
          };
        }),
    );
    const gapValue = next.gap ? `${next.gap.before}:${next.gap.head}` : "";
    const gapChanged = gapValue !== (gap ? `${gap.before}:${gap.head}` : "");
    if (tradeRows.length || next.cursor !== cursor || gapChanged) {
      traded += await ctx.runMutation(internal.markets.insertTradesAndCursor, {
        rows: tradeRows,
        cursorName,
        cursor: next.cursor ?? "",
        ...(gapChanged ? { gap: gapValue } : {}),
      });
    }
  }
  return `synced ${updates.length}/${rows.length}, trades ${traded}`;
}

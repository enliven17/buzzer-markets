"use client";

import { useMemo, useState } from "react";

import { Action } from "@/components/portfolio/position-row";
import { TxLink } from "@/components/ui/tx-link";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { activePositions } from "@/lib/buzzer";
import { formatCents, formatNumber, formatUsd, formatUsdSigned } from "@/lib/format";
import type { LiveMarket } from "@/lib/live";
import { toPosition, toRow } from "@/lib/positions";
import type { TradeResult } from "@/lib/trade";
import { claimPosition, closePosition } from "@/lib/trade-lazy";
import type { Market } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The wallet's positions in this market: value, P&L and sell or claim. Renders nothing without one. */
export function PositionCard({ market, live }: { market: Market; live: LiveMarket | null }) {
  const { wallet, snap, reload } = useBuzzerAccount();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; error: boolean; tx?: TradeResult["tx"] } | null>(null);
  const chain = useMemo(() => (snap?.user ? activePositions(snap.user).filter((p) => String(p.market_id) === market.id) : []), [snap, market.id]);
  const rows = chain.map((p) => ({ data: p, row: toRow(toPosition(p, live?.account.params.fee_bps ?? 50), market, live ?? undefined, false) }));
  if (rows.length === 0) return null;

  const act = async (r: (typeof rows)[number]) => {
    if (!wallet || !snap) return;
    setBusy(r.row.key);
    setMsg(null);
    const res: TradeResult =
      r.row.claimable !== null
        ? await claimPosition({ wallet, snap, marketId: BigInt(market.id) })
        : live
          ? await closePosition({ wallet, snap, live, position: r.data })
          : { ok: false, error: "The pool is still loading. Try again in a moment." };
    setBusy(null);
    void reload();
    setMsg(res.ok ? { text: "Done", error: false, tx: res.tx } : { text: res.error, error: true, tx: res.tx });
  };

  return (
    <section aria-labelledby="position-title" className="flex flex-col gap-12 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
      <h2 id="position-title" className="body-semibold">
        Your position
      </h2>
      {rows.map(({ data, row }) => (
        <div key={row.key} className="flex items-center gap-12 rounded-16 bg-primary-background p-12">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="title tabular">{formatUsd(row.claimable ?? Math.max(0, row.view.equity))}</span>
            <span className="footnote tabular text-secondary-label-aa">
              {formatNumber(row.position.shares)} {row.position.side === "yes" ? "Yes" : "No"} at {formatCents(row.position.entryPrice)}
            </span>
          </div>
          <span className={cn("subhead-semibold tabular", row.view.pnl >= 0 ? "text-up-text" : "text-down-text")}>{formatUsdSigned(row.view.pnl)}</span>
          <div className="w-[76px] shrink-0">
            <Action row={row} busy={busy === row.key} onClose={() => act({ data, row })} onClaim={() => act({ data, row })} />
          </div>
        </div>
      ))}
      <div aria-live="polite" className={msg ? "flex flex-col gap-4" : "sr-only"}>
        {msg && <p className={msg.error ? "footnote text-down-text" : "footnote text-up-text"}>{msg.text}</p>}
        {msg?.tx && <TxLink tx={msg.tx} />}
      </div>
    </section>
  );
}

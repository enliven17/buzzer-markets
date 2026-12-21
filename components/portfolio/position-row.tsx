import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Disc } from "@/components/ui/disc";
import { formatCents, formatLeverage, formatNumber, formatUsd, formatUsdSigned } from "@/lib/format";
import type { Game } from "@/lib/games";
import type { PositionRow as Row } from "@/lib/positions";
import { cn } from "@/lib/utils";

/** Disc, title, "31 Yes at avg 58¢", live value and P&L, then close or claim. */
export function PositionRow({ row, game, busy, onClose, onClaim }: { row: Row; game?: Game; busy: boolean; onClose: () => void; onClaim: () => void }) {
  const { position: p, market, view } = row;
  const up = view.pnl >= 0;
  return (
    <li className="flex items-center gap-12 rounded-24 border border-shading p-8 sm:gap-16">
      <Disc home={game?.home} away={game?.away} className="w-[48px] xs:w-[56px] sm:w-[64px]" />
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <Link
          href={`/market/${game?.marketId ?? market.id}`}
          className="body-semibold line-clamp-1 rounded-4 hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
        >
          {market.question}
        </Link>
        <p className="subhead tabular truncate text-secondary-label-aa">
          {formatNumber(p.shares)} {p.side === "yes" ? "Yes" : "No"} at avg {formatCents(p.entryPrice)}
          {p.leverage > 1.05 ? `, ${formatLeverage(p.leverage)}` : ""}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2 text-right">
        <p className="body-semibold tabular">{formatUsd(row.claimable ?? Math.max(0, view.equity))}</p>
        <p className={cn("footnote-semibold tabular", up ? "text-up-text" : "text-down-text")}>{formatUsdSigned(view.pnl)}</p>
      </div>
      <div className="w-[64px] shrink-0 sm:w-[76px]">
        <Action row={row} busy={busy} onClose={onClose} onClaim={onClaim} />
      </div>
    </li>
  );
}

export function Action({ row, busy, onClose, onClaim }: { row: Row; busy: boolean; onClose: () => void; onClaim: () => void }) {
  if (row.claimable !== null) {
    return (
      <Button size="small" className="w-full" onClick={onClaim} loading={busy} disabled={row.demo || row.claimable <= 0} aria-label={`Claim ${row.market.question}`}>
        Claim
      </Button>
    );
  }
  if (row.settling) return <span className="footnote block text-center text-secondary-label-aa">Settling</span>;
  return (
    <Button variant="secondary" size="small" className="w-full" onClick={onClose} loading={busy} disabled={row.demo} aria-label={`Sell ${row.market.question}`}>
      Sell
    </Button>
  );
}

import { formatUsdCompact } from "@/lib/format";
import type { LiveMarket } from "@/lib/live";
import type { Market } from "@/lib/types";

/** Volume, liquidity, traders and open interest (outstanding Yes plus No shares, from the pool when on chain). */
export function MarketStats({ market, live }: { market: Market; live: LiveMarket | null }) {
  const oi = live ? Number(live.account.q_yes + live.account.q_no) / 1e6 : null;
  const tiles = [
    { label: "Volume", value: formatUsdCompact(market.volume) },
    { label: "Liquidity", value: formatUsdCompact(market.liquidity) },
    { label: "Traders", value: Math.round(market.traders).toLocaleString("en-US") },
    { label: "Shares", value: oi === null ? "" : Math.round(oi).toLocaleString("en-US") },
  ];
  return (
    <dl className="grid grid-cols-2 gap-8 sm:grid-cols-4 sm:gap-12">
      {tiles.map((t) => (
        <div key={t.label} className="flex flex-col gap-4 rounded-20 bg-secondary-background-dark px-16 py-12">
          <dt className="footnote text-secondary-label-aa">{t.label}</dt>
          <dd className="font-mono text-[22px] leading-tight tracking-[-0.02em]">{t.value || <span className="block h-[26px] w-[64px] animate-pulse rounded-8 bg-shading" />}</dd>
        </div>
      ))}
    </dl>
  );
}

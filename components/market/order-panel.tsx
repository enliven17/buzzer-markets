"use client";

import { useMemo, useState } from "react";

import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { useNow } from "@/hooks/use-now";
import { useUrlQuery } from "@/hooks/use-url-query";
import { formatCents, formatNumber, formatUsd } from "@/lib/format";
import { type CapParams, leverageCap, maxFeasibleLeverage, maxFeasibleMargin, quoteBet } from "@/lib/leverage";
import type { LiveMarket } from "@/lib/live";
import type { Market, Side } from "@/lib/types";
import { cn } from "@/lib/utils";

import { OrderAction } from "./order-action";

const MAX_LEV = 3;
const CHIPS = [5, 20, 100] as const;
const BPS = 10_000;
const usd = (micro: bigint) => Number(micro) / 1e6;

export interface OrderPanelProps {
  market: Market;
  live: LiveMarket | null;
  /** Live YES price shown on the page. */
  price: number;
  serverNow: number;
  initialSide?: Side;
  className?: string;
}

/** Yes/No, amount, leverage 1x to 3x, the quote, and the gated buy button. */
export function OrderPanel({ market, live, price, serverNow, initialSide, className }: OrderPanelProps) {
  // Price links carry ?side until the user picks one.
  const linkedSide: Side = useUrlQuery().get("side") === "no" ? "no" : "yes";
  const [pickedSide, setSide] = useState<Side | null>(initialSide ?? null);
  const side = pickedSide ?? linkedSide;
  const [amountText, setAmountText] = useState("20");
  const [leverage, setLeverage] = useState<"1" | "2" | "3">("1");
  const { snap, ready } = useBuzzerAccount();
  const now = useNow(15_000) ?? serverNow;

  const params = live?.account.params;
  const view = useMemo(() => ({ yesPrice: price, liquidity: market.liquidity }), [price, market.liquidity]);
  const capParams = useMemo<CapParams | undefined>(
    () => (params ? { maxLevBps: params.max_lev_bps, tau0: Number(params.tau0), reduceOnlySecs: Number(params.reduce_only_secs) } : undefined),
    [params],
  );
  const maxSide = params ? params.max_price_bps / BPS : undefined;
  const args = useMemo<Parameters<typeof maxFeasibleLeverage>[0]>(() => [view, side, live?.pool, maxSide, live?.floorL], [view, side, live?.pool, maxSide, live?.floorL]);

  const margin = Number.parseFloat(amountText) || 0;
  const cap = Math.min(MAX_LEV, leverageCap(price, market.closeTime, now, capParams).cap);
  const feasible = maxFeasibleLeverage(args, margin, cap);
  const lev = Math.max(1, Math.min(Number(leverage), Math.floor(feasible || 1)));
  const quote = quoteBet(view, side, margin, lev, live?.pool, maxSide, live?.floorL);
  const balance = ready && snap?.user ? usd(snap.user.balance) : null;
  const minTrade = params ? usd(params.min_trade) : 1;
  const tooLarge = margin > 0 && (feasible === 0 || quote.priceLimitHit || quote.unhealthy);

  const blocked = !(margin > 0)
    ? "Enter an amount"
    : margin < minTrade
      ? `Minimum ${formatUsd(minTrade)}`
      : balance !== null && margin > balance
        ? "Not enough balance"
        : tooLarge
          ? "Too large for this pool"
          : null;

  const sidePrice = side === "yes" ? price : 1 - price;

  const setMax = () => {
    const poolMax = maxFeasibleMargin(args, lev, balance ?? 1_000);
    setAmountText(String(Math.floor(Math.min(poolMax, balance ?? poolMax))));
  };

  return (
    <section aria-labelledby="order-title" className={cn("flex flex-col gap-20", className)}>
      <h2 id="order-title" className="sr-only">
        Place an order
      </h2>
      <Segmented
        label="Side"
        value={side}
        onChange={setSide}
        className="grid grid-cols-2"
        itemClassName="w-full"
        options={[
          { value: "yes", label: <span className="tabular">Yes {formatCents(price)}</span>, tint: "up" },
          { value: "no", label: <span className="tabular">No {formatCents(1 - price)}</span>, tint: "down" },
        ]}
      />

      <div className="flex flex-col gap-8">
        <AmountField label="Amount" value={amountText} onChange={setAmountText} invalid={balance !== null && margin > balance} hint={balance !== null ? `Balance ${formatUsd(balance)}` : undefined} />
        <div className="flex flex-wrap gap-8">
          {CHIPS.map((c) => (
            <Button key={c} variant="secondary" size="small" className="tabular" onClick={() => setAmountText(String(Math.round((margin + c) * 100) / 100))}>
              +${c}
            </Button>
          ))}
          <Button variant="secondary" size="small" onClick={setMax}>
            Max
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-12">
        <span className="subhead-semibold" id="lev-label">
          Leverage
        </span>
        <Segmented
          label="Leverage"
          size="small"
          value={String(lev) as "1" | "2" | "3"}
          onChange={setLeverage}
          options={(["1", "2", "3"] as const).map((v) => ({ value: v, label: `${v}x`, disabled: Number(v) > Math.max(1, Math.floor(cap)) }))}
        />
      </div>

      <dl className="subhead flex flex-col gap-12" aria-live="polite">
        <Row label="Avg price" value={formatCents(quote.avgPrice)} />
        <Row label="Price after" value={formatCents(quote.priceAfter)} />
        <Row label="Shares" value={formatNumber(quote.shares)} />
        {quote.liqPrice !== null && <Row label="Liquidated at" value={`${side === "yes" ? "Yes" : "No"} ${formatCents(quote.liqPrice)}`} />}
        <Row label="Potential payout" value={formatUsd(quote.payoutIfWin)} valueClass="text-up-text" />
      </dl>
      {/* Thin pools move a lot; say so before the button instead of letting the avg price surprise. */}
      {margin > 0 && quote.avgPrice - sidePrice > 0.05 && (
        <p className="footnote rounded-12 bg-shading px-12 py-10 text-secondary-label-aa">
          This pool is small, so your order moves the price from {formatCents(sidePrice)} to {formatCents(quote.priceAfter)}. A smaller amount gets a better price.
        </p>
      )}

      <OrderAction market={market} live={live} side={side} margin={margin} leverage={lev} quote={quote} blocked={blocked} closed={market.state !== "open" || now >= market.closeTime} />
    </section>
  );
}

function Row({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-12">
      <dt className="text-secondary-label-aa">{label}</dt>
      <dd className={cn("tabular text-right font-medium", valueClass)}>{value}</dd>
    </div>
  );
}

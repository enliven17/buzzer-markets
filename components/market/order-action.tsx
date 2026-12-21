"use client";

import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import Link from "next/link";
import { useState } from "react";

import { SetupTrading } from "@/components/onboarding/setup-trading";
import { Button, buttonClass } from "@/components/ui/button";
import { SlideToConfirm } from "@/components/ui/slide-to-confirm";
import { TxLink } from "@/components/ui/tx-link";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { useFeedback } from "@/hooks/use-feedback";
import { useMounted } from "@/hooks/use-sports";
import { hasPass } from "@/lib/account";
import { formatUsd } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import type { BetQuote } from "@/lib/leverage";
import type { LiveMarket } from "@/lib/live";
import type { TxLink as TxLinkData } from "@/lib/trade";
import { placeBet } from "@/lib/trade-lazy";
import type { Market, Side } from "@/lib/types";

import { type PlacedOrder, OrderSuccess } from "./order-success";

/** Above this, the order is a slide-to-confirm instead of a tap. */
const SLIDE_FROM = 100;

export interface OrderActionProps {
  market: Market;
  live: LiveMarket | null;
  side: Side;
  margin: number;
  leverage: number;
  quote: BetQuote;
  blocked: string | null;
  closed: boolean;
}

/** The gate in order: wallet, membership, trading setup, then the buy button. */
export function OrderAction({ market, live, side, margin, leverage, quote, blocked, closed }: OrderActionProps) {
  const mounted = useMounted();
  const { snap, wallet, ready, reload, connected, error: readError } = useBuzzerAccount();
  const { setVisible } = useWalletModal();
  const { success } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; tx?: TxLinkData } | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const sideWord = side === "yes" ? "Yes" : "No";
  const onChain = /^\d+$/.test(market.id);

  if (closed) return <Button size="large" className="w-full" disabled>Trading closed</Button>;
  if (!mounted || !connected) {
    return (
      <Button size="large" className="w-full" onClick={() => setVisible(true)}>
        Connect wallet
      </Button>
    );
  }
  if (!snap) {
    return (
      <Button size="large" variant="secondary" className="w-full" loading={!readError} loadingLabel="Reading your account" disabled>
        {readError ?? "Reading your account"}
      </Button>
    );
  }
  if (!hasPass(snap)) {
    return (
      <div className="flex flex-col gap-8">
        <Link href="/membership" className={buttonClass({ size: "large", className: "w-full" })}>
          Get membership
        </Link>
        <p className="footnote text-center text-secondary-label-aa">A [membership] is required to open positions. Watching is free.</p>
      </div>
    );
  }
  if (!ready) return <SetupTrading key={snap.owner.toBase58()} snap={snap} wallet={wallet} onDone={() => void reload()} />;

  const submit = async () => {
    if (blocked || busy || !wallet || !live) return;
    setBusy(true);
    setError(null);
    const r = await placeBet({ wallet, snap, live, side, margin, leverage });
    setBusy(false);
    void reload();
    if (!r.ok) {
      haptic("error");
      return setError({ text: r.error, tx: r.tx });
    }
    success();
    const shares = r.shares ?? quote.shares;
    setPlaced({ side, shares, avgPrice: shares > 0 ? (margin * leverage) / shares : quote.avgPrice, tx: r.tx });
  };

  const label = !live ? (onChain ? "Loading pool" : "Demo market") : (blocked ?? `Buy ${sideWord} · ${formatUsd(margin).replace(".00", "")}`);
  const disabled = Boolean(blocked) || !live;

  return (
    <div className="flex flex-col gap-8">
      {margin >= SLIDE_FROM && !disabled && !busy ? (
        <SlideToConfirm key={`${side}-${margin}`} label={`Slide to buy ${sideWord} · ${formatUsd(margin)}`} onConfirm={submit} />
      ) : (
        <Button size="large" className="w-full" onClick={submit} disabled={disabled} loading={busy} loadingLabel={snap.session ? "Placing" : "Approve in your wallet"}>
          {label}
        </Button>
      )}
      <div aria-live="polite" className="flex flex-col items-center gap-4 text-center">
        {error && (
          <p role="alert" className="footnote text-down-text">
            {error.text}
          </p>
        )}
        {error?.tx && <TxLink tx={error.tx} />}
        {blocked === "Not enough balance" && (
          <p className="footnote text-down-text">
            Your trading balance is short.{" "}
            <Link href="/portfolio" className="text-primary-label underline underline-offset-4">
              Add funds
            </Link>
          </p>
        )}
        {!live && !onChain && <p className="footnote text-secondary-label-aa">Sample data. Trading opens once this market is on chain.</p>}
        {live && !error && blocked !== "Not enough balance" && (
          <p className="footnote text-secondary-label-aa">{snap.session ? "Signed by your session key. No wallet popup." : "Your session key expired, so your wallet signs this one."}</p>
        )}
      </div>
      <OrderSuccess order={placed} question={market.question} onClose={() => setPlaced(null)} />
    </div>
  );
}

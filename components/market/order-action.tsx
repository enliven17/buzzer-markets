"use client";

import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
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

import { BetSheet } from "./bet-sheet";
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

/** The buy button. Anything missing (wallet, pass, funds, setup) is handled in the bet sheet, then the order goes through. */
export function OrderAction({ market, live, side, margin, leverage, quote, blocked, closed }: OrderActionProps) {
  const mounted = useMounted();
  const { snap, wallet, ready, reload, connected } = useBuzzerAccount();
  const { setVisible } = useWalletModal();
  const { success } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; tx?: TxLinkData } | null>(null);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [sheet, setSheet] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const submitRef = useRef<() => Promise<void>>(async () => {});
  // Connected after pressing Buy: carry on into the sheet without a second press.
  const sheetOpen = sheet || (waiting && connected);
  const closeSheet = useCallback(() => {
    setSheet(false);
    setWaiting(false);
  }, []);
  const sideWord = side === "yes" ? "Yes" : "No";
  const onChain = /^\d+$/.test(market.id);

  const prepared = mounted && connected && Boolean(snap) && hasPass(snap) && ready;

  const submit = async () => {
    if (blocked || busy || !wallet || !live || !snap) return;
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

  useEffect(() => {
    submitRef.current = submit;
  });
  // Browsing is free: the pass, funds and setup are asked for only here, in the sheet, with the order kept.
  const press = () => {
    if (prepared) return void submit();
    if (!connected) {
      setWaiting(true);
      return setVisible(true);
    }
    setSheet(true);
  };
  const onReady = useCallback(() => {
    closeSheet();
    void submitRef.current();
  }, [closeSheet]);

  if (closed)
    return (
      <Button size="large" className="w-full" disabled>
        Trading closed
      </Button>
    );

  const amount = formatUsd(margin).replace(".00", "");
  const order = `Buy ${sideWord} ${amount}`;
  const label = !live ? (onChain ? "Loading pool" : "Demo market") : (blocked ?? order);
  const disabled = Boolean(blocked) || !live;

  return (
    <div className="flex flex-col gap-8">
      {prepared && margin >= SLIDE_FROM && !disabled && !busy ? (
        <SlideToConfirm key={`${side}-${margin}`} label={`Slide to buy ${sideWord} ${amount}`} onConfirm={submit} />
      ) : (
        <Button size="large" className="w-full" onClick={press} disabled={disabled} loading={busy} loadingLabel={snap?.session ? "Placing" : "Approve in your wallet"}>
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
            <Link href="/portfolio" className="font-medium text-primary-label hover:opacity-70">
              Add funds
            </Link>
          </p>
        )}
        {!live && !onChain && <p className="footnote text-secondary-label-aa">Sample data. Trading opens once this market is on chain.</p>}
        {live && prepared && snap && !error && blocked !== "Not enough balance" && (
          <p className="footnote text-secondary-label-aa">{snap.session ? "Signed by your session key. No wallet popup." : "Your session key expired, so your wallet signs this one."}</p>
        )}
      </div>
      <BetSheet open={sheetOpen} onClose={closeSheet} order={order} question={market.question} onReady={onReady} />
      <OrderSuccess order={placed} question={market.question} onClose={() => setPlaced(null)} />
    </div>
  );
}

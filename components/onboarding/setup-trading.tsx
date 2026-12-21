"use client";

import { Check } from "@phosphor-icons/react";
import { useState } from "react";

import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { TxLink } from "@/components/ui/tx-link";
import { useFeedback } from "@/hooks/use-feedback";
import type { AccountSnapshot } from "@/lib/account";
import { formatUsd } from "@/lib/format";
import type { TradeWallet, TxLink as TxLinkData } from "@/lib/trade";
import { enableTrading } from "@/lib/trade-lazy";
import { cn } from "@/lib/utils";

import { FaucetButton } from "./faucet-button";

const usd = (micro: bigint) => Number(micro) / 1e6;
/** Rent for the account, session token and delegation, plus the session top-up. */
const MIN_SOL_LAMPORTS = 15_000_000;

function Step({ done, label, note }: { done: boolean; label: string; note: string }) {
  return (
    <li className="flex items-center gap-12">
      <span aria-hidden className={cn("flex h-24 w-24 items-center justify-center rounded-full", done ? "bg-up-tint text-up-text" : "bg-shading text-secondary-label-aa")}>
        {done && <Check size={14} weight="bold" />}
      </span>
      <span className="subhead flex-1">{label}</span>
      <span className={cn("footnote", done ? "text-up-text" : "text-secondary-label-aa")}>{done ? "Done" : note}</span>
    </li>
  );
}

/**
 * Create the account, deposit, issue a 24h session key and move into the rollup, in one approval.
 * After this, trades are signed by the session key with no wallet popup.
 */
export function SetupTrading({ snap, wallet, onDone }: { snap: AccountSnapshot; wallet: TradeWallet | null; onDone: () => void }) {
  const walletUsd = usd(snap.usdc);
  const balance = usd(snap.user?.balance ?? 0n);
  const [amount, setAmount] = useState(() => String(Math.floor(Math.min(walletUsd, 50))));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; tx?: TxLinkData } | null>(null);
  const { success } = useFeedback();

  const deposit = Number.parseFloat(amount) || 0;
  const lowSol = snap.lamports < MIN_SOL_LAMPORTS;
  const noFunds = walletUsd <= 0 && balance <= 0;
  const over = deposit > walletUsd;
  const blocked = lowSol ? "Needs test SOL" : over ? "Above your wallet" : deposit <= 0 && balance <= 0 ? "Enter a deposit" : null;

  const submit = async () => {
    if (!wallet || blocked) return;
    setBusy(true);
    setError(null);
    const r = await enableTrading({ wallet, snap, deposit });
    setBusy(false);
    onDone();
    if (!r.ok) return setError({ text: r.error, tx: r.tx });
    success();
  };

  return (
    <section aria-labelledby="setup-title" className="flex flex-col gap-20">
      <div className="flex flex-col gap-4">
        <h3 id="setup-title" className="title">
          Set up trading
        </h3>
        <p className="subhead text-secondary-label-aa">One approval. After this, trades go through in milliseconds with no wallet popups.</p>
      </div>
      <ul className="flex flex-col gap-12">
        <Step done={snap.exists} label="Trading account" note="Create" />
        <Step done={Boolean(snap.session)} label="Session key" note="24 hours" />
        <Step done={snap.delegated} label="Fast lane" note="Move in" />
      </ul>
      <AmountField label="Deposit" value={amount} onChange={setAmount} invalid={over} hint={`Wallet ${formatUsd(walletUsd)}`} />
      {(noFunds || lowSol) && <FaucetButton owner={snap.owner.toBase58()} onDone={onDone} size="default" />}
      <Button size="large" className="w-full" onClick={submit} loading={busy} loadingLabel="Approve in your wallet" disabled={!wallet || Boolean(blocked)}>
        {blocked ?? "Set up trading"}
      </Button>
      <div aria-live="polite" className="flex flex-col gap-4">
        {error && (
          <p role="alert" className="footnote text-down-text">
            {error.text}
          </p>
        )}
        {error?.tx && <TxLink tx={error.tx} />}
      </div>
    </section>
  );
}

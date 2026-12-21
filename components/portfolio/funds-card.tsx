"use client";

import { useState } from "react";

import { FaucetButton } from "@/components/onboarding/faucet-button";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { TxLink } from "@/components/ui/tx-link";
import type { AccountSnapshot } from "@/lib/account";
import { formatUsd } from "@/lib/format";
import type { TradeResult, TradeWallet, TxLink as TxLinkData } from "@/lib/trade";
import { enableTrading, withdraw } from "@/lib/trade-lazy";

const usd = (micro: bigint) => Number(micro) / 1e6;
type Busy = "deposit" | "withdraw" | null;

/** Move test USD between the wallet and the trading account. */
export function FundsCard({ snap, wallet, onDone }: { snap: AccountSnapshot; wallet: TradeWallet | null; onDone: () => void }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [msg, setMsg] = useState<{ text: string; error: boolean; tx?: TxLinkData } | null>(null);
  const walletUsd = usd(snap.usdc);
  const balance = usd(snap.user?.balance ?? 0n);
  const value = Number.parseFloat(amount) || 0;

  const run = async (kind: Exclude<Busy, null>) => {
    if (!wallet || busy || value <= 0) return;
    setBusy(kind);
    setMsg(null);
    const r: TradeResult = kind === "deposit" ? await enableTrading({ wallet, snap, deposit: value }) : await withdraw({ wallet, snap, amount: value });
    setBusy(null);
    onDone();
    if (!r.ok) return setMsg({ text: r.error, error: true, tx: r.tx });
    setAmount("");
    setMsg({ text: kind === "deposit" ? `Deposited ${formatUsd(value)}.` : `Withdrew ${formatUsd(value)} to your wallet.`, error: false, tx: r.tx });
  };

  return (
    <section aria-labelledby="funds-title" className="flex flex-col gap-16 rounded-20 bg-secondary-background-dark p-24">
      <h2 id="funds-title" className="title">
        Funds
      </h2>
      <dl className="grid grid-cols-2 gap-12">
        <div>
          <dt className="footnote text-secondary-label-aa">Wallet</dt>
          <dd className="body-semibold tabular">{formatUsd(walletUsd)}</dd>
        </div>
        <div>
          <dt className="footnote text-secondary-label-aa">Trading balance</dt>
          <dd className="body-semibold tabular">{formatUsd(balance)}</dd>
        </div>
      </dl>
      <AmountField label="Amount" value={amount} onChange={setAmount} />
      <div className="grid grid-cols-2 gap-12">
        <Button onClick={() => run("deposit")} loading={busy === "deposit"} disabled={!wallet || Boolean(busy) || value <= 0 || value > walletUsd}>
          {value > walletUsd ? "Above wallet" : "Deposit"}
        </Button>
        <Button variant="secondary" onClick={() => run("withdraw")} loading={busy === "withdraw"} disabled={!wallet || Boolean(busy) || value <= 0 || value > balance}>
          {value > balance ? "Above balance" : "Withdraw"}
        </Button>
      </div>
      <p className="footnote text-secondary-label-aa">Moving funds steps your account out of the fast lane and back, so expect two approvals and about 20 seconds.</p>
      {walletUsd <= 0 && <FaucetButton owner={snap.owner.toBase58()} onDone={onDone} size="default" />}
      <div aria-live="polite" className="flex flex-col gap-4">
        {msg && (
          <p role={msg.error ? "alert" : undefined} className={msg.error ? "footnote text-down-text" : "footnote text-up-text"}>
            {msg.text}
          </p>
        )}
        {msg?.tx && <TxLink tx={msg.tx} />}
      </div>
    </section>
  );
}

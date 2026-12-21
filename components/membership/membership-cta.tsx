"use client";

import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import Link from "next/link";
import { motion } from "motion/react";
import { useState } from "react";

import { FaucetButton } from "@/components/onboarding/faucet-button";
import { Button } from "@/components/ui/button";
import { TxLink } from "@/components/ui/tx-link";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { useFeedback } from "@/hooks/use-feedback";
import { useMounted } from "@/hooks/use-sports";
import { type AccountSnapshot, hasPass } from "@/lib/account";
import { type PassTerms, passTotal } from "@/lib/pass";
import type { TxLink as TxLinkData } from "@/lib/trade";
import { buyPass } from "@/lib/trade-lazy";

export type BuyPhase = "idle" | "pending" | "done";

/** "Start membership": connect, then buy `periods` of the pass from wallet test USD. */
export function MembershipCta({ snap, terms, periods, onPhase }: { snap: AccountSnapshot | null; terms: PassTerms | null; periods: number; onPhase?: (p: BuyPhase) => void }) {
  const mounted = useMounted();
  const { wallet, connected, reload } = useBuzzerAccount();
  const { setVisible } = useWalletModal();
  const { success } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; tx?: TxLinkData } | null>(null);
  const [done, setDone] = useState(false);
  const active = hasPass(snap);
  const cost = terms ? passTotal(terms.price, periods) : 0n;
  const short = Boolean(snap && terms && snap.usdc < cost);

  const buy = async () => {
    if (!wallet || !snap || !terms) return;
    setBusy(true);
    setError(null);
    onPhase?.("pending");
    const r = await buyPass({ wallet, snap, periods, price: terms.price });
    setBusy(false);
    await reload();
    if (!r.ok) {
      onPhase?.("idle");
      return setError({ text: r.error, tx: r.tx });
    }
    success();
    onPhase?.("done");
    setDone(true);
  };

  if (!mounted || !connected) {
    return (
      <Button size="large" className="w-full" onClick={() => setVisible(true)}>
        Connect wallet
      </Button>
    );
  }

  return (
    <>
      <motion.div whileTap={{ scale: 0.97 }} whileHover={{ scale: 1.01 }} transition={{ type: "spring", stiffness: 500, damping: 26 }}>
        <Button size="large" className="w-full" onClick={buy} loading={busy} loadingLabel="Approve in wallet" disabled={!snap || !terms || short}>
          {short ? "Need test USD" : active ? "Extend" : "Start membership"}
        </Button>
      </motion.div>
      {short && snap && <FaucetButton owner={snap.owner.toBase58()} onDone={() => void reload()} size="default" />}
      <div aria-live="polite" className="flex flex-col gap-4">
        {error && (
          <p role="alert" className="footnote text-down-text">
            {error.text}
          </p>
        )}
        {error?.tx && <TxLink tx={error.tx} />}
      </div>
      {done && (
        <Link href="/live" className="subhead-semibold self-center rounded-12 px-16 py-10 text-primary-label transition-colors hover:bg-shading">
          Go live
        </Link>
      )}
    </>
  );
}

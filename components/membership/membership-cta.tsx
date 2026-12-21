"use client";

import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { FaucetButton } from "@/components/onboarding/faucet-button";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TxLink } from "@/components/ui/tx-link";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { useFeedback } from "@/hooks/use-feedback";
import { useMounted } from "@/hooks/use-sports";
import { type AccountSnapshot, hasPass } from "@/lib/account";
import type { PassTerms } from "@/lib/pass";
import type { TxLink as TxLinkData } from "@/lib/trade";
import { buyPass } from "@/lib/trade-lazy";

const date = (t: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(t * 1000));

/** "Start membership": connect, then buy `periods` of the pass from wallet test USD. */
export function MembershipCta({ snap, terms, periods }: { snap: AccountSnapshot | null; terms: PassTerms | null; periods: number }) {
  const mounted = useMounted();
  const { wallet, connected, reload } = useBuzzerAccount();
  const { setVisible } = useWalletModal();
  const { success } = useFeedback();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; tx?: TxLinkData } | null>(null);
  const [done, setDone] = useState(false);
  const active = hasPass(snap);
  const cost = terms ? terms.price * BigInt(periods) : 0n;
  const short = Boolean(snap && terms && snap.usdc < cost);

  const buy = async () => {
    if (!wallet || !snap || !terms) return;
    setBusy(true);
    setError(null);
    const r = await buyPass({ wallet, snap, periods, price: terms.price });
    setBusy(false);
    await reload();
    if (!r.ok) return setError({ text: r.error, tx: r.tx });
    success();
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
      {snap?.passExpires && <p className="subhead text-secondary-label-aa">{active ? `Active until ${date(snap.passExpires)}. Buying adds to the end.` : `Ended ${date(snap.passExpires)}.`}</p>}
      <Button size="large" className="w-full" onClick={buy} loading={busy} loadingLabel="Approve in your wallet" disabled={!snap || !terms || short}>
        {short ? "Not enough test USD" : active ? "Extend membership" : "Start membership"}
      </Button>
      {short && snap && <FaucetButton owner={snap.owner.toBase58()} onDone={() => void reload()} size="default" />}
      <Link href="/live" className="subhead-semibold self-center rounded-full px-16 py-8 text-secondary-label-aa transition-colors hover:bg-shading">
        Not now
      </Link>
      <div aria-live="polite" className="flex flex-col gap-4">
        {error && (
          <p role="alert" className="footnote text-down-text">
            {error.text}
          </p>
        )}
        {error?.tx && <TxLink tx={error.tx} />}
      </div>
      <Dialog open={done} onClose={() => setDone(false)} labelledBy="member-title">
        <h2 id="member-title" className="super-title max-w-[322px] pb-8 pt-12">
          You are a member
        </h2>
        <p className="body mb-20 max-w-sm text-secondary-label-aa">{snap?.passExpires ? `Your membership runs until ${date(snap.passExpires)}.` : "Your membership is active."}</p>
        <div className="flex w-full flex-col gap-12">
          <Button size="large" className="w-full" autoFocus onClick={() => router.push("/live")}>
            Go to live
          </Button>
          <Button size="large" variant="secondary" className="w-full" onClick={() => setDone(false)}>
            Done
          </Button>
        </div>
      </Dialog>
    </>
  );
}

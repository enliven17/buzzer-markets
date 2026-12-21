"use client";

import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Disc } from "@/components/ui/disc";
import { Spinner } from "@/components/ui/spinner";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { useMounted, useSports } from "@/hooks/use-sports";
import { hasPass } from "@/lib/account";
import { formatUsd } from "@/lib/format";

import { FaucetButton } from "./faucet-button";
import { SetupTrading } from "./setup-trading";
import { SportPicker } from "./sport-picker";

const usd = (micro: bigint) => Number(micro) / 1e6;

/** Welcome: pick sports, connect, get test funds and set up trading, then on to membership or live. */
export function WelcomeFlow() {
  const mounted = useMounted();
  const router = useRouter();
  const { sports, setSports } = useSports();
  const [picked, setPicked] = useState(false);
  const { snap, wallet, ready, reload, connected } = useBuzzerAccount();
  const { setVisible } = useWalletModal();

  const step = !mounted ? "loading" : !picked ? "sports" : !connected ? "connect" : !snap ? "reading" : !ready ? "setup" : "done";
  const headline = { loading: "A sharper way to watch the game", sports: "What do you watch", connect: "Connect your wallet", reading: "Connect your wallet", setup: "Get set up to trade", done: "You are ready" }[step];

  return (
    <div className="flex flex-col items-center gap-32 text-center">
      <div aria-hidden className="bg-amulet flex h-[160px] w-[160px] items-center justify-center rounded-[40px] sm:h-[220px] sm:w-[220px] sm:rounded-[50px]">
        <Disc spinning className="w-[124px] sm:w-[188px]" />
      </div>
      <div className="flex flex-col gap-8">
        <h1 className="super-title">{headline}</h1>
        {step === "sports" && <p className="body text-secondary-label-aa">Pick your sports. The board opens on them first.</p>}
        {step === "connect" && <p className="body text-secondary-label-aa">Phantom or Solflare on Solana devnet. Test funds only.</p>}
        {step === "setup" && <p className="body text-secondary-label-aa">Grab free test USD, then one approval sets up popup-free trading.</p>}
        {step === "done" && <p className="body text-secondary-label-aa">{hasPass(snap) ? "Your membership is active. The board is live." : "One last step: a membership opens trading on every league."}</p>}
      </div>

      <div className="flex w-full max-w-[342px] flex-col gap-12">
        {step === "loading" || step === "reading" ? (
          <Spinner label="Loading" className="mx-auto" />
        ) : step === "sports" ? (
          <>
            <SportPicker value={sports} onChange={setSports} />
            <Button size="large" className="mt-12 w-full" disabled={sports.length === 0} onClick={() => setPicked(true)}>
              Continue
            </Button>
          </>
        ) : step === "connect" ? (
          <Button size="large" className="w-full" onClick={() => setVisible(true)}>
            Connect wallet
          </Button>
        ) : step === "setup" && snap ? (
          <div className="flex flex-col gap-24 text-left">
            <p className="subhead tabular text-center text-secondary-label-aa">
              Wallet {formatUsd(usd(snap.usdc))} · {(snap.lamports / 1e9).toFixed(3)} SOL
            </p>
            <FaucetButton owner={snap.owner.toBase58()} onDone={() => void reload()} />
            <SetupTrading key={snap.owner.toBase58()} snap={snap} wallet={wallet} onDone={() => void reload()} />
          </div>
        ) : (
          <Button size="large" className="w-full" onClick={() => router.push(hasPass(snap) ? "/live" : "/membership")}>
            {hasPass(snap) ? "Go to live" : "See membership"}
          </Button>
        )}
      </div>

      <p className="footnote text-secondary-label-aa">Use of [buzzer] is subject to its terms. Devnet only, no real money.</p>
    </div>
  );
}

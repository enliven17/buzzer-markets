"use client";

import { useEffect, useRef } from "react";

import { MembershipCta } from "@/components/membership/membership-cta";
import { PassCard } from "@/components/membership/pass-card";
import { SetupRail } from "@/components/membership/setup-rail";
import { SetupTrading } from "@/components/onboarding/setup-trading";
import { Dialog } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { usePassTerms } from "@/hooks/use-pass-terms";
import { hasPass } from "@/lib/account";
import { formatUsd } from "@/lib/format";

/**
 * Opens when someone presses Buy without everything in place. Their order stays on top, the rail shows
 * what is left (wallet, funds, deposit, pass, rollup), and the moment all of it is ready, onReady places
 * the original order. Wallet connect happens before this opens: the adapter modal cannot sit over a dialog.
 */
export function BetSheet({ open, onClose, order, question, onReady }: { open: boolean; onClose: () => void; order: string; question: string; onReady: () => void }) {
  const { snap, wallet, ready, reload } = useBuzzerAccount();
  const terms = usePassTerms();
  const fired = useRef(false);
  const step = !snap ? "loading" : !hasPass(snap) ? "pass" : !ready ? "setup" : "go";

  useEffect(() => {
    if (!open) fired.current = false;
    else if (step === "go" && !fired.current) {
      fired.current = true;
      onReady();
    }
  }, [open, step, onReady]);

  return (
    <Dialog open={open} onClose={onClose} labelledBy="bet-sheet-title" variant="sheet" className="sm:max-w-[480px]">
      <div className="flex flex-col gap-20 p-20 sm:p-24">
        <div className="flex flex-col gap-4">
          <h2 id="bet-sheet-title" className="title-2">
            {order}
          </h2>
          <p className="subhead truncate text-secondary-label-aa">{question}</p>
        </div>
        <SetupRail snap={snap} withWallet />
        {step === "loading" || step === "go" ? (
          <div className="flex min-h-[120px] items-center justify-center gap-8 text-secondary-label-aa">
            <Spinner />
            <span className="subhead">{step === "go" ? "Placing" : "Reading your account"}</span>
          </div>
        ) : step === "pass" ? (
          <div className="flex flex-col gap-16">
            <div className="mx-auto w-full max-w-[320px]">
              <PassCard state="idle" owner={snap?.owner.toBase58()} period="Monthly" celebrate={0} periodSecs={terms?.secs} />
            </div>
            <p className="subhead-semibold tabular text-center">{terms ? `${formatUsd(Number(terms.price) / 1e6).replace(".00", "")} / ${Math.round(terms.secs / 86_400)} days` : " "}</p>
            <MembershipCta snap={snap} terms={terms ?? null} periods={1} />
          </div>
        ) : (
          snap && <SetupTrading key={snap.owner.toBase58()} snap={snap} wallet={wallet} onDone={() => void reload()} />
        )}
      </div>
    </Dialog>
  );
}

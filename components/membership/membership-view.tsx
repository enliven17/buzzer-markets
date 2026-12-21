"use client";

import { useState } from "react";

import { SplitHeading } from "@/components/motion/split-heading";
import { AuraCanvas } from "@/components/ui/aura-canvas";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { usePassTerms } from "@/hooks/use-pass-terms";
import { hasPass } from "@/lib/account";

import { Benefits } from "./benefits";
import { type BuyPhase, MembershipCta } from "./membership-cta";
import { PassCard } from "./pass-card";
import { PERIODS, PlanSelector } from "./plan-selector";
import { SetupRail } from "./setup-rail";

/** The pass on a calm stage, then plan, price, one CTA and three tiles. Setup shows only once a wallet is connected. */
export function MembershipView() {
  const [periods, setPeriods] = useState(1);
  const [phase, setPhase] = useState<BuyPhase>("idle");
  const [celebrate, setCelebrate] = useState(0);
  const terms = usePassTerms();
  const { snap } = useBuzzerAccount();
  const days = terms ? Math.round(terms.secs / 86_400) : 30;
  const unit = terms === undefined ? undefined : terms === null ? null : Number(terms.price) / 1e6;
  const label = PERIODS.find((p) => p.n === periods)?.label ?? "Monthly";
  const active = hasPass(snap);

  const onPhase = (p: BuyPhase) => {
    setPhase(p);
    if (p === "done") setCelebrate((c) => c + 1);
  };

  return (
    <section aria-labelledby="member-hero" className="mx-auto flex w-full max-w-[960px] flex-col items-center gap-40 pb-48 text-center sm:gap-48">
      <SplitHeading as="h1" id="member-hero" trigger="reveal" text="One pass, every league" className="text-[clamp(32px,5vw,56px)] font-medium leading-[0.98] tracking-[-0.05em]" />
      <div className="relative isolate w-full max-w-[560px] px-8 py-24 sm:py-40">
        <AuraCanvas className="absolute inset-[-20%] -z-10 opacity-40 dark:opacity-25" speed={0.6} />
        <PassCard
          state={phase === "pending" ? "pending" : active ? "active" : "idle"}
          owner={snap?.owner.toBase58()}
          expires={snap?.passExpires}
          period={label}
          celebrate={celebrate}
          periodSecs={terms?.secs}
        />
      </div>
      <div className="flex w-full max-w-[420px] flex-col items-center gap-24">
        <PlanSelector periods={periods} onChange={setPeriods} unit={unit} days={days} />
        <div className="flex w-full flex-col gap-12">
          <MembershipCta snap={snap} terms={terms ?? null} periods={periods} onPhase={onPhase} />
        </div>
        {snap && <SetupRail snap={snap} />}
      </div>
      <Benefits />
    </section>
  );
}

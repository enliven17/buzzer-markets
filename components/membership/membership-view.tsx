"use client";

import { Broadcast, ChartLineUp, Lightning, ListChecks, Scales, Sparkle } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";

import { buttonClass } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { usePassTerms } from "@/hooks/use-pass-terms";
import { periodNoun } from "@/lib/pass";

import { MembershipCta } from "./membership-cta";
import { type Feature, PlanBackdrop, PlanCard } from "./plan-card";

const PERIODS = [
  { value: "1", label: "Monthly" },
  { value: "3", label: "3 months" },
  { value: "12", label: "Yearly" },
] as const;
type Periods = (typeof PERIODS)[number]["value"];

const STARTER: Feature[] = [
  { icon: Broadcast, title: "Live prices", body: "Every game on the board, moving with each play." },
  { icon: Sparkle, title: "Why it moved", body: "A one-line read on every big swing." },
  { icon: ChartLineUp, title: "Full charts", body: "Price history from tip-off to the final whistle." },
];
const MEMBER: Feature[] = [
  { icon: Lightning, title: "Trade in milliseconds", body: "A session key signs for you. No wallet popups." },
  { icon: Scales, title: "Up to 3x leverage", body: "Size up when you read the game early." },
  { icon: ListChecks, title: "Every league", body: "Football, NBA, NFL and tennis, one pass." },
];

const money = (micro: bigint) => {
  const v = Number(micro) / 1e6;
  return `$${v % 1 === 0 ? v.toFixed(0) : v.toFixed(2)}`;
};

export function MembershipView() {
  const [periods, setPeriods] = useState<Periods>("1");
  const terms = usePassTerms();
  const { snap } = useBuzzerAccount();
  const n = Number(periods);
  const noun = terms ? periodNoun(terms.secs) : "month";
  const span = n === 1 ? noun : noun === "month" && n === 12 ? "year" : `${n} ${noun}s`;
  const price = terms === undefined ? "Reading price" : terms === null ? "Price unavailable" : `${money(terms.price * BigInt(n))} / ${span}`;

  return (
    <div className="flex flex-col gap-48">
      <div className="flex max-w-[600px] flex-col gap-8">
        <h1 className="super-title">One membership, every league</h1>
        <p className="body text-secondary-label-aa">[buzzer] is free to watch. Our [membership] opens trading on every live game, with prices that move as the game is played.</p>
      </div>
      <div className="flex flex-col gap-24 md:flex-row md:gap-40">
        <Segmented label="Billing period" value={periods} onChange={setPeriods} options={PERIODS} orientation="horizontal" className="md:hidden" />
        <Segmented label="Billing period" value={periods} onChange={setPeriods} options={PERIODS} orientation="vertical" className="max-md:hidden" />
        <div className="grid flex-1 grid-cols-1 gap-12 lg:grid-cols-[minmax(350px,1fr)_2fr]">
          <PlanCard name="[starter]" description="Watch every game with live prices and the story behind each move." price="Free" lead="Get started with..." features={STARTER}>
            <Link href="/live" className={buttonClass({ variant: "secondary", size: "large", className: "w-full" })}>
              Watch live
            </Link>
          </PlanCard>
          <PlanCard
            name="[membership]"
            description="Open positions on any game, settled by an AI oracle with on-chain evidence."
            price={price}
            lead="Everything in the free plan, and:"
            features={MEMBER}
            backdrop={<PlanBackdrop />}
            className="lg:pl-[40%]"
          >
            <MembershipCta snap={snap} terms={terms ?? null} periods={n} />
          </PlanCard>
        </div>
      </div>
    </div>
  );
}

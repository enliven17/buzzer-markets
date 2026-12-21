"use client";

import { Lightning, SealCheck, Sparkle } from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { type PointerEvent, useState } from "react";

import { PassCard } from "@/components/membership/pass-card";
import { Magnetic } from "@/components/motion/magnetic";
import { SplitHeading } from "@/components/motion/split-heading";
import { AuraCanvas } from "@/components/ui/aura-canvas";
import { buttonClass } from "@/components/ui/button";
import type { PassSummary } from "@/lib/data";

const LINES = [
  { icon: Lightning, text: "One tap trades, no popups" },
  { icon: Sparkle, text: "Live AI read on every swing" },
  { icon: SealCheck, text: "Payouts settled for you" },
];
// A sample active pass for the back of the card: illustrative, not a real wallet.
const SAMPLE_OWNER = "7xKpQm4hQ2r8Vb1nLz9sYcWtJd6EuGk2NvR8Hb3fQa";
const SAMPLE_EXPIRY = 1_798_761_600; // Jan 1 2027

/** The landing's membership card: the flagship pass (flips on hover or tap), the chain price, three lines, one CTA. */
export function MemberTeaser({ pass }: { pass: PassSummary | null }) {
  const [flipped, setFlipped] = useState(false);
  const hover = (on: boolean) => (e: PointerEvent) => e.pointerType === "mouse" && setFlipped(on);
  const price = pass ? `$${pass.price % 1 === 0 ? pass.price : pass.price.toFixed(2)}` : null;
  return (
    <section aria-labelledby="member-title" className="mx-auto max-w-page px-16 py-64 xs:px-24 sm:px-64 sm:py-112">
      <div className="relative isolate grid items-center gap-40 overflow-hidden rounded-32 bg-secondary-background-dark px-20 py-40 sm:px-48 sm:py-64 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-64">
        <AuraCanvas className="absolute inset-0 -z-10 opacity-30 dark:opacity-25" />
        <div className="flex flex-col gap-24">
          <span className="note-mono text-secondary-label-aa">[membership]</span>
          <SplitHeading id="member-title" text="One pass, every league" className="text-[clamp(30px,4.6vw,60px)] font-medium leading-[0.98] tracking-[-0.05em]" />
          {price && (
            <p className="flex items-baseline gap-12">
              <span className="text-[clamp(56px,8vw,96px)] font-medium leading-none tracking-[-0.06em]">{price}</span>
              <span className="subhead text-secondary-label-aa">per {pass!.days} days</span>
            </p>
          )}
          <motion.ul
            className="flex flex-col gap-12"
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, margin: "-10% 0px" }}
            variants={{ shown: { transition: { staggerChildren: 0.09, delayChildren: 0.2 } } }}
          >
            {LINES.map(({ icon: I, text }) => (
              <motion.li
                key={text}
                className="body flex items-center gap-12"
                variants={{ hidden: { opacity: 0, x: -12 }, shown: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 200, damping: 22 } } }}
              >
                <span className="flex h-32 w-32 items-center justify-center rounded-12 bg-primary-background">
                  <I size={16} aria-hidden />
                </span>
                {text}
              </motion.li>
            ))}
          </motion.ul>
          <Magnetic className="self-start">
            <Link href="/membership" data-cursor="Join" className={buttonClass({ size: "large", className: "min-w-[180px]" })}>
              Get membership
            </Link>
          </Magnetic>
        </div>
        <button
          type="button"
          aria-pressed={flipped}
          aria-label={flipped ? "Show the front of the pass" : "Show a sample active pass"}
          onPointerEnter={hover(true)}
          onPointerLeave={hover(false)}
          onClick={() => setFlipped((f) => !f)}
          className="block w-full rounded-24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4"
        >
          <PassCard state={flipped ? "active" : "idle"} owner={SAMPLE_OWNER} expires={SAMPLE_EXPIRY} period={pass ? `${pass.days} days` : "Monthly"} celebrate={0} copyable={false} />
        </button>
      </div>
    </section>
  );
}

"use client";

import { Plus } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";

const QA = [
  { q: "Is this real money?", a: "No. [buzzer] runs on Solana devnet with test USD from the faucet. Nothing here has cash value." },
  { q: "What does the membership unlock?", a: "Opening positions on any game, with up to 3x leverage. Watching prices, charts and pulses stays free." },
  { q: "Why are there no wallet popups?", a: "Setup creates a 24 hour session key that signs trades inside the rollup for you. Your wallet only signs setup, deposits and withdrawals." },
  { q: "How is a market settled?", a: "When the game ends, an AI oracle reads the final result, seals its evidence on chain and proposes the outcome. Winning shares pay $1." },
  { q: "What happens when I extend?", a: "The new period is added to the end of your current one, so you never lose days." },
];

const OPEN = { type: "spring", stiffness: 260, damping: 30 } as const;

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();
  return (
    <div className="flex flex-col gap-8">
      {QA.map(({ q, a }, i) => {
        const on = open === i;
        return (
          <div key={q} className="rounded-16 bg-secondary-background-dark px-16">
            <h3>
              <button
                type="button"
                aria-expanded={on}
                aria-controls={`${base}-${i}`}
                onClick={() => setOpen(on ? null : i)}
                className="body-semibold flex min-h-[56px] w-full items-center justify-between gap-16 py-12 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
              >
                {q}
                <motion.span animate={{ rotate: on ? 45 : 0 }} transition={OPEN} className="shrink-0">
                  <Plus size={18} aria-hidden />
                </motion.span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div
                  id={`${base}-${i}`}
                  key="a"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={OPEN}
                  className="overflow-hidden"
                >
                  <p className="subhead max-w-[620px] pb-16 text-secondary-label-aa">{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

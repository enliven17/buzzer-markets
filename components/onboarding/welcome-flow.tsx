"use client";

import { Check } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Disc } from "@/components/ui/disc";
import { NumberTicker } from "@/components/ui/number-ticker";
import type { Team } from "@/lib/games";
import { cn } from "@/lib/utils";

const team = (abbr: string, name: string, color: string): Team => ({ id: abbr, abbr, name, color, score: 0, logo: `https://a.espncdn.com/i/teamlogos/nba/500/${abbr.toLowerCase()}.png` });
const LAL = team("LAL", "Los Angeles Lakers", "#552583");
const BOS = team("BOS", "Boston Celtics", "#007a33");

const STEPS = ["The disc is a game", "Every play moves it", "Tap Yes or No", "The AI settles it"] as const;
const PRICES = [62, 64, 61, 66, 71, 68];

function useDrift(on: boolean) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!on) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % PRICES.length), 1200);
    return () => window.clearInterval(t);
  }, [on]);
  return { now: PRICES[i]!, prev: PRICES[(i + PRICES.length - 1) % PRICES.length]! };
}

/** The picture for each step. Everything sits around the same disc so the four read as one story. */
function Scene({ step }: { step: number }) {
  const { now, prev } = useDrift(step === 1);
  const d = now - prev;
  return (
    <div className="relative flex h-[300px] w-full items-center justify-center sm:h-[360px]">
      <Disc home={LAL} away={BOS} spinning sizes="280px" priority className={cn("w-[220px] transition-transform duration-700 sm:w-[280px]", step > 0 && "scale-[0.82]")} />
      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div
            key="p"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-0 flex items-baseline gap-8 rounded-20 bg-secondary-background-dark px-16 py-8"
          >
            <NumberTicker value={now} suffix="%" className="text-[44px] font-medium leading-none tracking-[-0.05em]" />
            <span className={cn("title tabular", d >= 0 ? "text-up-text" : "text-down-text")}>{d >= 0 ? `+${d}` : d}</span>
          </motion.div>
        )}
        {step === 2 && (
          <motion.div key="b" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute bottom-0 grid w-[280px] grid-cols-2 gap-8">
            <motion.span animate={{ scale: [1, 0.94, 1] }} transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1.4 }} className="body-semibold rounded-16 bg-up py-16 text-center text-white">
              Yes 64%
            </motion.span>
            <span className="body-semibold rounded-16 bg-down py-16 text-center text-white">No 36%</span>
          </motion.div>
        )}
        {step === 3 && (
          <motion.div
            key="s"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-0 flex items-center gap-12 rounded-20 bg-secondary-background-dark px-16 py-12"
          >
            <span className="flex h-32 w-32 items-center justify-center rounded-12 bg-up-tint text-up-text">
              <Check size={18} weight="bold" aria-hidden />
            </span>
            <span className="body-semibold tabular">Paid $31.25</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Welcome teaches the app in four pictures, then opens the board. No wallet, no pass: those come at bet time. */
export function WelcomeFlow() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  return (
    <div className="mx-auto flex max-w-[420px] flex-col items-center gap-24 text-center">
      <Scene step={step} />
      <AnimatePresence mode="wait">
        <motion.h1 key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }} className="super-title" aria-live="polite">
          {STEPS[step]}
        </motion.h1>
      </AnimatePresence>
      <span className="note-mono tabular text-secondary-label-aa">
        {step + 1} of {STEPS.length}
      </span>
      <div className="flex w-full flex-col gap-8">
        <Button size="large" className="w-full" onClick={() => (last ? router.push("/live") : setStep(step + 1))}>
          {last ? "Go live" : "Next"}
        </Button>
        {!last && (
          <Button size="large" variant="secondary" className="w-full" onClick={() => router.push("/live")}>
            Skip
          </Button>
        )}
      </div>
    </div>
  );
}

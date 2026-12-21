"use client";

import { AnimatePresence, type MotionValue, motion, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";

import { Disc } from "@/components/ui/disc";
import { NumberTicker } from "@/components/ui/number-ticker";
import { formatSignedPts } from "@/lib/format";
import { cn } from "@/lib/utils";

import { FRAMES, STORY_AWAY, STORY_HOME } from "./story-data";

const W = 600;
const H = 200;
const LAST = FRAMES.length - 1;
const pts = FRAMES.map((f, i) => [(i / LAST) * W, (1 - f.p) * H] as const);
const LINE = pts.map(([x, y], i) => (i ? `C${(pts[i - 1][0] + x) / 2},${pts[i - 1][1]} ${(pts[i - 1][0] + x) / 2},${y} ${x},${y}` : `M${x},${y}`)).join(" ");
const AREA = `${LINE} L${W},${H} L0,${H} Z`;

// Three key plays, each shown for a short stretch of the scroll after its frame.
const MOMENTS = [
  { at: FRAMES.findIndex((f) => f.note?.startsWith("Corner three")), text: "Corner three. MIA +3" },
  { at: FRAMES.findIndex((f) => f.note?.startsWith("Steal")), text: "Steal, then a three" },
  { at: FRAMES.findIndex((f) => f.note?.startsWith("Two free throws")), text: "Free throws. Iced." },
];

/** One record for the game: it turns with the scroll and settles with the favoured half on top. */
function GameDisc({ progress, p }: { progress: MotionValue<number>; p: number }) {
  const favour = useSpring(0, { stiffness: 60, damping: 16 });
  useEffect(() => favour.set((p - 0.5) * 180), [favour, p]);
  const spin = useTransform(progress, [0, 1], [0, 1440]);
  const rotate = useTransform(() => spin.get() + favour.get());
  return (
    <motion.div style={{ rotate }} className="w-full">
      <Disc home={STORY_HOME} away={STORY_AWAY} className="w-full drop-shadow-[0_40px_60px_rgb(0_0_0/.25)]" />
    </motion.div>
  );
}

/** The replayed quarter as a single stage: disc, rolling chance, score, and one play at a time. */
export function StoryPanel({ idx, progress }: { idx: number; progress: MotionValue<number> }) {
  const f = FRAMES[idx];
  const delta = f.p - FRAMES[0].p;
  const moment = MOMENTS.find((m) => m.at >= 0 && idx >= m.at && idx <= m.at + 2);
  return (
    <div className="relative grid w-full items-center gap-24 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:gap-64">
      <div className="relative mx-auto w-[min(72vw,320px)] md:w-full md:max-w-[520px]">
        <svg
          aria-hidden
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute left-[-40%] top-[20%] -z-10 h-[60%] w-[180%] text-primary-label opacity-[.07] [mask-image:radial-gradient(closest-side,#000_40%,transparent)]"
        >
          <path d={AREA} fill="currentColor" />
        </svg>
        <GameDisc progress={progress} p={f.p} />
      </div>
      <div className="flex flex-col gap-16 max-md:items-center max-md:text-center">
        <div className="flex items-baseline gap-12">
          <NumberTicker value={f.p * 100} suffix="%" className="text-[clamp(72px,11vw,168px)] font-medium leading-[0.85] tracking-[-0.06em]" />
          <span className={cn("title tabular", delta > 0.0005 ? "text-up-text" : delta < -0.0005 ? "text-down-text" : "text-secondary-label-aa")}>{formatSignedPts(delta)}</span>
        </div>
        <p className="flex items-baseline gap-16 font-mono text-[clamp(28px,3.4vw,48px)] leading-none tracking-[-0.04em]">
          <span>
            <span className="footnote mr-8 font-sans text-secondary-label-aa">{STORY_AWAY.abbr}</span>
            <NumberTicker value={f.away} />
          </span>
          <span>
            <span className="footnote mr-8 font-sans text-secondary-label-aa">{STORY_HOME.abbr}</span>
            <NumberTicker value={f.home} />
          </span>
        </p>
        <span className="note-mono text-secondary-label-aa">{f.clock}</span>
        <div className="h-40">
          <AnimatePresence mode="wait">
            {moment && (
              <motion.p key={moment.text} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="title">
                {moment.text}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

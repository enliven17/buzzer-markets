"use client";

import { useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { useRef, useState } from "react";

import { SplitHeading } from "@/components/motion/split-heading";

import { FRAMES } from "./story-data";
import { StoryPanel } from "./story-panel";

const LAST = FRAMES.length - 1;

/** Pinned scroll story: scrolling plays a replayed fourth quarter on one record. */
export function Story() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  const [idx, setIdx] = useState(0);
  useMotionValueEvent(progress, "change", (v) => setIdx(Math.min(LAST, Math.max(0, Math.round(v * LAST)))));

  return (
    <section ref={ref} id="story" aria-labelledby="story-title" className="relative h-[300vh] sm:h-[400vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center gap-32 overflow-hidden md:gap-48">
        <div className="mx-auto flex w-full max-w-page flex-col gap-32 px-16 xs:px-24 sm:px-64 md:gap-48">
          <SplitHeading id="story-title" text="Every play moves it" className="text-[clamp(28px,4vw,56px)] font-medium leading-none tracking-[-0.05em] max-md:text-center" />
          <StoryPanel idx={idx} progress={progress} />
        </div>
      </div>
    </section>
  );
}

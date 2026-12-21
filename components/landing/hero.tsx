"use client";

import { AndroidLogo } from "@phosphor-icons/react";
import { type MotionValue, motion, useMotionValue, useSpring } from "motion/react";
import Link from "next/link";
import { type CSSProperties, type PointerEvent, useEffect, useState } from "react";

import { Magnetic } from "@/components/motion/magnetic";
import { onReveal } from "@/components/motion/reveal";
import { SplitHeading } from "@/components/motion/split-heading";
import { buttonClass } from "@/components/ui/button";
import type { BoardItem } from "@/lib/data";

import { HeroDisc } from "./hero-disc";
import { APK_URL } from "./phone-section";
import { useShowcasePrice } from "./use-showcase-price";

// Slots in the row, in disc widths from the centre: [desktop, mobile]. The featured game sits centre left on
// desktop (centred on mobile), the outer two are cropped by the viewport edges.
const SLOTS = [
  [-0.5, 0],
  [0.5, 1],
  [-1.5, -1],
  [1.5, 2],
] as const;
const SPRING = { stiffness: 80, damping: 20, mass: 0.8 };

function Slot({ item, demo, i, px, py, shown }: { item: BoardItem; demo: boolean; i: number; px: MotionValue<number>; py: MotionValue<number>; shown: boolean }) {
  const { price } = useShowcasePrice(item, demo || !item.market);
  const [kd, km] = SLOTS[i]!;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={shown ? { opacity: 1, scale: 1 } : undefined}
      transition={{ type: "spring", stiffness: 90, damping: 20, delay: i === 0 ? 0 : 0.12 + i * 0.08 }}
      style={{ "--kd": kd, "--km": km } as CSSProperties}
      className={`absolute top-0 aspect-square w-[var(--d)]${i === 3 ? " max-md:hidden" : ""} [--k:var(--km)] [left:calc(50%_+_var(--k)*(var(--d)_+_var(--g))_-_var(--d)/2)] md:[--k:var(--kd)]`}
    >
      <HeroDisc item={item} price={price} demo={demo} depth={0} px={px} py={py} className="inset-0 w-full" splashTarget={i === 0} />
    </motion.div>
  );
}

/** A full-bleed row of NBA discs, the two-tone line above, the actions below. Nothing sits on the discs. */
export function Hero({ items, demo }: { items: BoardItem[]; demo: boolean }) {
  const [shown, setShown] = useState(false);
  const px = useSpring(useMotionValue(0), SPRING);
  const py = useSpring(useMotionValue(0), SPRING);
  useEffect(() => onReveal(() => setShown(true)), []);

  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    px.set((e.clientX / window.innerWidth) * 2 - 1);
    py.set((e.clientY / window.innerHeight) * 2 - 1);
  };

  return (
    <section
      onPointerMove={move}
      aria-labelledby="hero-title"
      className="relative flex flex-col justify-between gap-24 overflow-x-clip pb-40 pt-8 [--d:min(78vw,calc(100svh-330px))] [--g:16px] min-h-[max(560px,calc(100svh-84px))] sm:min-h-[max(560px,calc(100svh-108px))] md:[--d:min(41.7vw,calc(100svh-350px))] md:[--g:28px]"
    >
      <SplitHeading
        as="h1"
        id="hero-title"
        trigger="reveal"
        delay={0.1}
        text="Trade every play"
        tail="while the game is live"
        tailBreak
        className="px-24 text-[clamp(22px,2.1vw,30px)] font-medium leading-[1.15] tracking-[-0.03em] max-md:mx-auto max-md:text-center sm:px-64"
      />
      <div className="relative h-[var(--d)] w-full shrink-0">
        {items.slice(0, SLOTS.length).map((it, i) => (
          <Slot key={it.game.key} item={it} demo={demo} i={i} px={px} py={py} shown={shown} />
        ))}
      </div>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={shown ? { opacity: 1, y: 0 } : undefined}
        transition={{ type: "spring", stiffness: 160, damping: 22, delay: 0.4 }}
        className="flex flex-wrap items-center justify-between gap-12 px-24 max-md:justify-center sm:px-64"
      >
        <div className="flex items-center gap-8">
          <Magnetic>
            <Link href="/live" data-cursor="Go" className={buttonClass({ size: "large", className: "min-w-[140px]" })}>
              Enter app
            </Link>
          </Magnetic>
          <a href="#story" className={buttonClass({ variant: "secondary", size: "large" })}>
            Learn more
          </a>
        </div>
        <a href={APK_URL} className={buttonClass({ variant: "secondary", size: "large", className: "gap-8 max-md:hidden" })}>
          <AndroidLogo size={18} weight="fill" aria-hidden />
          Download for Android
        </a>
      </motion.div>
    </section>
  );
}

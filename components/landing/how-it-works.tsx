"use client";

import { motion } from "motion/react";
import { type ReactNode, useRef } from "react";

import { gsap, ScrollTrigger, useGSAP } from "@/components/motion/gsap";
import { SplitHeading } from "@/components/motion/split-heading";
import { usePlayInView } from "@/components/motion/use-play-in-view";

import { IlloConnect, IlloPass, IlloSettle, IlloTrade } from "./how-illos";

const STEPS: { n: string; title: string; body: string; illo: ReactNode }[] = [
  {
    n: "01",
    title: "Connect a wallet",
    body: "Free test funds",
    illo: <IlloConnect />,
  },
  {
    n: "02",
    title: "Get a membership",
    body: "Every league, one pass",
    illo: <IlloPass />,
  },
  {
    n: "03",
    title: "Trade in one tap",
    body: "No wallet popups",
    illo: <IlloTrade />,
  },
  {
    n: "04",
    title: "AI settles it",
    body: "Winners get $1 a share",
    illo: <IlloSettle />,
  },
];

function Card({ step, index }: { step: (typeof STEPS)[number]; index: number }) {
  const ref = useRef<HTMLLIElement>(null);
  const play = usePlayInView(ref);
  return (
    <motion.li
      ref={ref}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{
        type: "spring",
        stiffness: 120,
        damping: 20,
        delay: index * 0.06,
      }}
      className="flex w-full shrink-0 flex-col gap-16 rounded-32 bg-secondary-background-dark p-16 sm:w-[min(460px,42vw)] sm:p-20"
    >
      <div className="illo aspect-[4/3] w-full" {...play}>
        {step.illo}
      </div>
      <div className="flex flex-col gap-6 px-4 pb-4">
        <span className="note-mono text-secondary-label-aa">{step.n}</span>
        <h3 className="large-title">{step.title}</h3>
        <p className="subhead text-secondary-label-aa">{step.body}</p>
      </div>
    </motion.li>
  );
}

/**
 * Four steps. From 768px up the section pins and vertical scroll drives the track sideways
 * (GSAP ScrollTrigger, scrubbed); on phones and under reduced motion the cards simply stack.
 */
export function HowItWorks() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        const el = track.current;
        if (!el) return;
        const distance = () => Math.max(0, el.scrollWidth - el.clientWidth);
        gsap.to(el, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });
      });
      // Images and fonts change the track width after first layout.
      const id = window.setTimeout(() => ScrollTrigger.refresh(), 600);
      return () => {
        window.clearTimeout(id);
        mm.revert();
      };
    },
    { scope: section },
  );

  return (
    <section ref={section} id="how" aria-labelledby="how-title" className="relative sm:h-[280vh] motion-reduce:sm:h-auto">
      <div className="flex flex-col justify-center gap-32 py-64 sm:sticky sm:top-0 sm:h-[100svh] sm:overflow-hidden sm:py-0 motion-reduce:sm:static motion-reduce:sm:h-auto">
        <div className="mx-auto flex w-full max-w-page flex-col gap-8 px-24 sm:flex-row sm:items-end sm:justify-between sm:px-64">
          <SplitHeading id="how-title" text="How it works" className="text-[clamp(30px,4.6vw,64px)] font-medium leading-[0.98] tracking-[-0.05em]" />
        </div>
        <ol ref={track} className="flex flex-col gap-12 px-24 will-change-transform sm:w-full sm:flex-row sm:gap-16 sm:px-64 motion-reduce:sm:flex-wrap">
          {STEPS.map((s, i) => (
            <Card key={s.n} step={s} index={i} />
          ))}
        </ol>
      </div>
    </section>
  );
}

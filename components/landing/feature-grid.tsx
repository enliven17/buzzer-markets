"use client";

import { ArrowsClockwise, ChartLineUp, ClockCounterClockwise, Lightning, Scales, SealCheck } from "@phosphor-icons/react";
import { animate, motion, useInView } from "motion/react";
import { useEffect, useRef } from "react";

import { SplitHeading } from "@/components/motion/split-heading";

const FEATURES = [
  {
    icon: Lightning,
    title: "One tap, no popups",
    body: "Fills in milliseconds",
  },
  {
    icon: ArrowsClockwise,
    title: "A live oracle",
    body: "Priced from the score",
  },
  {
    icon: ChartLineUp,
    title: "Why it moved",
    body: "A read on every swing",
  },
  {
    icon: Scales,
    title: "Up to 3x leverage",
    body: "Size up early",
  },
  {
    icon: SealCheck,
    title: "AI settled payouts",
    body: "Sealed evidence on chain",
  },
  {
    icon: ClockCounterClockwise,
    title: "Replays",
    body: "Real games, played back",
  },
];

/** Counts up from zero the first time it scrolls into view. */
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  useEffect(() => {
    const el = ref.current;
    if (!el || !inView) return;
    const c = animate(0, to, {
      type: "spring",
      stiffness: 40,
      damping: 18,
      onUpdate: (v) => (el.textContent = `${Math.round(v)}${suffix}`),
    });
    return () => c.stop();
  }, [inView, to, suffix]);
  return (
    <span ref={ref} className="tabular">
      {`${to}${suffix}`}
    </span>
  );
}

export interface Stat {
  value: number;
  suffix?: string;
  label: string;
}

/** Headline numbers, then six features revealed in a staggered grid. */
export function FeatureGrid({ stats }: { stats: Stat[] }) {
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto flex max-w-page scroll-mt-[108px] flex-col gap-48 px-24 py-64 sm:px-64 sm:py-112">
      <dl className="grid grid-cols-2 gap-x-24 gap-y-32 rounded-32 bg-secondary-background-dark p-24 sm:p-32 md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-4">
            <dt className="footnote order-2 text-secondary-label-aa">{s.label}</dt>
            <dd className="order-1 text-[clamp(40px,5vw,72px)] font-medium leading-none tracking-[-0.05em]">
              <Counter to={s.value} suffix={s.suffix} />
            </dd>
          </div>
        ))}
      </dl>
      <SplitHeading id="features-title" text="Built for live play" className="max-w-[18ch] text-[clamp(30px,4.6vw,64px)] font-medium leading-[0.98] tracking-[-0.05em]" />
      <motion.ul
        className="grid grid-cols-1 gap-12 xs:grid-cols-2 md:grid-cols-3"
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, margin: "-10% 0px" }}
        variants={{ shown: { transition: { staggerChildren: 0.07 } } }}
      >
        {FEATURES.map(({ icon: I, title, body }) => (
          <motion.li
            key={title}
            variants={{
              hidden: { opacity: 0, y: 28 },
              shown: {
                opacity: 1,
                y: 0,
                transition: { type: "spring", stiffness: 140, damping: 20 },
              },
            }}
            className="group flex flex-col gap-24 rounded-32 bg-secondary-background-dark p-24 transition-[transform,box-shadow] duration-500 [transition-timing-function:cubic-bezier(.22,1,.36,1)] hover:-translate-y-4 hover:shadow-long"
          >
            <span className="flex h-48 w-48 items-center justify-center rounded-12 bg-primary-background transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110">
              <I size={24} aria-hidden />
            </span>
            <div className="flex flex-col gap-6">
              <h3 className="title">{title}</h3>
              <p className="subhead text-secondary-label-aa">{body}</p>
            </div>
          </motion.li>
        ))}
      </motion.ul>
    </section>
  );
}

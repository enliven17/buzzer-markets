"use client";

import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useRef } from "react";

import { Magnetic } from "@/components/motion/magnetic";
import { SplitHeading } from "@/components/motion/split-heading";
import { buttonClass } from "@/components/ui/button";
import { Disc } from "@/components/ui/disc";

// A dark, label-less record: the band stays achromatic.

/** Closing band: one line, one squircle button, a dark record rolling in from the edge as you scroll. */
export function CtaBand() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], ["30%", "-10%"]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-120, 220]);
  return (
    <section ref={ref} aria-labelledby="cta-title" className="mx-auto max-w-page px-16 pb-64 xs:px-24 sm:px-64 sm:pb-112">
      <div className="relative isolate overflow-hidden rounded-32 bg-[linear-gradient(160deg,#2a2a2a,#191919_45%,#0f0f0f)] px-24 py-56 text-white sm:px-64 sm:py-96">
        <motion.div style={{ x, rotate }} aria-hidden className="absolute -right-[18%] top-1/2 -z-10 w-[min(560px,90vw)] -translate-y-1/2 max-sm:-bottom-[45%] max-sm:top-auto max-sm:translate-y-0">
          <Disc spinning className="w-full" />
        </motion.div>
        <div className="flex max-w-[560px] flex-col items-start gap-32">
          <SplitHeading id="cta-title" text="The next play is yours" className="text-[clamp(36px,6vw,88px)] font-medium leading-[0.92] tracking-[-0.055em]" />
          <Magnetic>
            <Link href="/welcome" data-cursor="Go" className={buttonClass({ variant: "secondary", size: "large", className: "bg-white text-black hover:bg-white/90" })}>
              Get started
            </Link>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}

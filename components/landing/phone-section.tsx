"use client";

import { DownloadSimple } from "@phosphor-icons/react";
import { AnimatePresence, motion, type MotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, useState } from "react";

import { Magnetic } from "@/components/motion/magnetic";
import { SplitHeading } from "@/components/motion/split-heading";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";


export const APK_URL = "https://github.com/enliven17/buzzer-markets/releases/latest/download/buzzer-0.1.0-devnet.apk";
export const RELEASE_URL = "https://github.com/enliven17/buzzer-markets/releases/latest";

const LAYERS = 10; // stacked slabs give the body its thickness
// Real captures of the Android app (dark, demo status bar), refreshed from public/app/raw.
const STEPS: { tab: string; title: string; body: string; src: string }[] = [
  { tab: "Live", title: "Every game, spinning", body: "Each record turns with its market.", src: "/app/live.webp" },
  { tab: "Market", title: "One tap, one side", body: "Price, chart and why it moved.", src: "/app/market.webp" },
  { tab: "Pass", title: "One pass to trade", body: "Thirty days, every league.", src: "/app/bet.webp" },
];

function Device({ screen, motionStyle, className }: { screen: number; motionStyle?: Record<string, MotionValue<number> | MotionValue<string>>; className?: string }) {
  return (
    <motion.div className={cn("p3", className)} style={motionStyle}>
      {Array.from({ length: LAYERS }, (_, i) => (
        <span key={i} className="p3-slab" style={{ transform: `translateZ(${-1.2 * (i + 1)}px)` }} />
      ))}
      <div className="p3-face">
        <div className="p3-screen">
          {STEPS.map(({ tab, src }, i) => (
            <motion.div
              key={tab}
              aria-hidden
              className="absolute inset-0"
              initial={false}
              animate={{ opacity: i === screen ? 1 : 0, x: i === screen ? "0%" : i < screen ? "-18%" : "18%", scale: i === screen ? 1 : 0.96 }}
              transition={{ type: "spring", stiffness: 240, damping: 30 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- static capture, already sized webp */}
              <img src={src} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover object-top" />
            </motion.div>
          ))}
          <span aria-hidden className="p3-island" />
          <span aria-hidden className="p3-glass" />
        </div>
      </div>
      <span className="p3-btn a" />
      <span className="p3-btn b" />
      <span className="p3-btn c" />
      <span className="p3-btn r" />
    </motion.div>
  );
}

/** The Android section: a phone that rotates in and steps Live, Market, Pass with the scroll (tabs on mobile). */
export function PhoneSection() {
  const stage = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start end", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6 });
  const rx = useTransform(p, [0, 0.35], [48, 0]);
  const ry = useTransform(p, [0, 0.35, 1], [-24, -8, 6]);
  const rz = useTransform(p, [0, 0.35], [-16, 0]);
  const scale = useTransform(p, [0, 0.35], [1.25, 1]);
  const backY = useTransform(p, [0, 1], ["10%", "-6%"]);
  const [screen, setScreen] = useState(0);
  useMotionValueEvent(p, "change", (v) => {
    if (!window.matchMedia("(min-width: 768px)").matches) return; // mobile switches with the tabs
    setScreen(v < 0.55 ? 0 : v < 0.8 ? 1 : 2);
  });
  const step = STEPS[screen];

  return (
    <section aria-labelledby="android-title" className="relative overflow-x-clip">
      <div ref={stage} className="relative md:h-[300vh]">
        <div className="flex flex-col items-center gap-32 px-16 py-64 xs:px-24 md:sticky md:top-0 md:h-[100svh] md:flex-row md:justify-center md:gap-96 md:overflow-hidden md:py-0">
          <div className="flex w-full max-w-[420px] flex-col gap-24 max-md:items-center max-md:text-center">
            <span className="note-mono text-secondary-label-aa">[android]</span>
            <SplitHeading id="android-title" text="Buzzer in your pocket" className="text-[clamp(32px,4.6vw,64px)] font-medium leading-[0.98] tracking-[-0.05em]" />
            <div className="relative hidden min-h-[96px] md:block">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={screen} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}>
                  <span className="note-mono text-secondary-label-aa">{`0${screen + 1} / 03`}</span>
                  <h3 className="title mt-4">{step.title}</h3>
                  <p className="subhead mt-4 text-secondary-label-aa">{step.body}</p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-16 max-md:hidden">
              <Magnetic>
                <a href={APK_URL} className={buttonClass({ size: "large", className: "gap-8" })}>
                  <DownloadSimple size={18} aria-hidden />
                  Download for Android
                </a>
              </Magnetic>
              <a href={RELEASE_URL} aria-label="Release page, scan to install" className="rounded-16 bg-white p-8 shadow-long">
                {/* eslint-disable-next-line @next/next/no-img-element -- static svg */}
                <img src="/android-qr.svg" alt="" width={72} height={72} className="h-[72px] w-[72px]" />
              </a>
            </div>
          </div>

          <div className="relative [perspective:1500px]">
            {/* A second handset behind and out of focus, for depth */}
            <motion.div
              aria-hidden
              style={reduced ? undefined : { y: backY }}
              className="pointer-events-none absolute -left-[46%] top-[6%] -z-10 opacity-60 blur-[6px] max-md:-left-[34%] max-md:scale-90"
            >
              <Device screen={1} className="rotate-[-10deg]" />
            </motion.div>
            <Device screen={screen} motionStyle={reduced ? undefined : { rotateX: rx, rotateY: ry, rotateZ: rz, scale }} />
            <span aria-hidden className="p3-contact" />
          </div>

          <div className="flex w-full max-w-[360px] flex-col gap-16 md:hidden">
            <div role="tablist" aria-label="App screens" className="grid grid-cols-3 gap-4 rounded-16 bg-shading p-4">
              {STEPS.map((s, i) => (
                <button
                  key={s.tab}
                  role="tab"
                  type="button"
                  aria-selected={i === screen}
                  onClick={() => setScreen(i)}
                  className={cn("subhead-semibold relative h-44 rounded-12 transition-colors", i === screen ? "text-primary-label" : "text-secondary-label-aa")}
                >
                  {i === screen && (
                    <motion.span layoutId="phone-tab" className="absolute inset-0 rounded-12 bg-primary-background shadow-long" transition={{ type: "spring", stiffness: 420, damping: 34 }} />
                  )}
                  <span className="relative">{s.tab}</span>
                </button>
              ))}
            </div>
            <div role="tabpanel" className="text-center">
              <h3 className="body-semibold">{step.title}</h3>
              <p className="subhead text-secondary-label-aa">{step.body}</p>
            </div>
            <a href={APK_URL} className={buttonClass({ size: "large", className: "w-full gap-8" })}>
              <DownloadSimple size={18} aria-hidden />
              Download for Android
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { type PointerEvent, useEffect } from "react";

import { Disc } from "@/components/ui/disc";
import { Logo } from "@/components/ui/logo";

import { Burst } from "./burst";
import { PassBack } from "./pass-back";

const TILT = { stiffness: 160, damping: 18, mass: 0.6 };
const FLIP_SPRING = { stiffness: 120, damping: 16, mass: 1 };

// The inlay record wears the brand label colours, up green over down red.

export type PassState = "idle" | "pending" | "active";

/** Pointer tilt on desktop; on phones the device's orientation when the browser offers it without a prompt. */
function useTilt() {
  const rx = useSpring(useMotionValue(0), TILT);
  const ry = useSpring(useMotionValue(0), TILT);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || !window.matchMedia("(pointer: coarse)").matches) return;
    const on = (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      rx.set(Math.max(-12, Math.min(12, (e.beta - 45) / 3)));
      ry.set(Math.max(-14, Math.min(14, e.gamma / 3)));
    };
    window.addEventListener("deviceorientation", on);
    return () => window.removeEventListener("deviceorientation", on);
  }, [reduced, rx, ry]);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 22);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 18);
  };
  const leave = () => {
    rx.set(0);
    ry.set(0);
  };
  return { rx, ry, move, leave };
}

const face = "absolute inset-0 overflow-hidden rounded-[22px] [backface-visibility:hidden] [corner-shape:superellipse(1.5)]";

/**
 * The membership pass: an embossed [buzzer] mark, a record inlay and an iridescent sheen that
 * follows the tilt. Pending shows a shimmer; active flips it to the back with the wallet and
 * expiry, and a burst plays once when the purchase lands.
 */
export function PassCard({
  state,
  owner,
  expires,
  period,
  celebrate,
  periodSecs = 30 * 86_400,
  copyable = true,
}: {
  state: PassState;
  owner?: string;
  expires?: number | null;
  period: string;
  celebrate: number;
  periodSecs?: number;
  copyable?: boolean;
}) {
  const { rx, ry, move, leave } = useTilt();
  const sheenX = useTransform(ry, [-14, 14], [0, 100]);
  const sheenY = useTransform(rx, [-12, 12], [100, 0]);
  // Silver specular sweep that follows the tilt: white on grey, never a rainbow.
  const bandA = useTransform(sheenX, (v) => v - 22);
  const bandB = useTransform(sheenX, (v) => v + 22);
  const sheen = useMotionTemplate`radial-gradient(120% 80% at ${sheenX}% ${sheenY}%, rgb(255 255 255 / .22), transparent 55%), linear-gradient(105deg, transparent ${bandA}%, rgb(255 255 255 / .28) ${sheenX}%, transparent ${bandB}%)`;
  const flipped = state === "active";
  const flip = useSpring(0, FLIP_SPRING);
  useEffect(() => flip.set(flipped ? 180 : 0), [flip, flipped]);
  // Belt and braces for backface-visibility: the front is fully hidden past the edge-on point.
  const frontOpacity = useTransform(flip, (v) => (v < 90 ? 1 : 0));

  return (
    <div className="relative mx-auto w-full max-w-[520px] [perspective:1400px]" onPointerMove={move} onPointerLeave={leave}>
      <motion.div style={{ rotateX: rx, rotateY: ry }} className="relative aspect-[1.586] w-full [transform-style:preserve-3d]">
        <motion.div style={{ rotateY: flip }} className="absolute inset-0 [transform-style:preserve-3d]">
          {/* Front */}
          <motion.div
            style={{ opacity: frontOpacity }}
            className={`${face} bg-[linear-gradient(150deg,#2a2a2a,#191919_40%,#0f0f0f)] text-white shadow-[0_40px_80px_-30px_rgb(0_0_0/.6)] [transform:translateZ(1px)]`}
          >
            <div className="absolute -right-[14%] -top-[30%] w-[66%] opacity-90">
              <Disc spinning className="w-full" />
            </div>
            <motion.div aria-hidden className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: sheen }} />
            <div className="relative flex h-full flex-col justify-between p-[7%]">
              <Logo className="text-[clamp(26px,7vw,36px)] text-white/90 [filter:drop-shadow(0_1px_0_rgb(255_255_255/.22))_drop-shadow(0_-1px_0_rgb(0_0_0/.6))]" />
              <div className="flex items-end justify-between gap-12">
                <div className="flex flex-col gap-2">
                  <span className="footnote text-white/55">Membership pass</span>
                  <span className="body-semibold">{period}</span>
                </div>
                <span className="note-mono text-white/55">Solana devnet</span>
              </div>
            </div>
            <AnimatePresence>
              {state === "pending" && (
                <motion.div key="shimmer" aria-hidden className="absolute inset-0 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <motion.span
                    className="absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                    initial={{ x: "-120%" }}
                    animate={{ x: "260%" }}
                    transition={{ duration: 1.3, repeat: Infinity, ease: [0.65, 0, 0.35, 1] }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          {/* Back: the credential. Its own flat layer, rotated, so nothing from the front can show through. */}
          <div className={`${face} [transform:rotateY(180deg)_translateZ(1px)]`}>
            <PassBack owner={owner} expires={expires} periodSecs={periodSecs} sheen={sheen} shift={sheenX} copyable={copyable} />
          </div>
        </motion.div>
      </motion.div>
      <Burst play={celebrate} />
    </div>
  );
}

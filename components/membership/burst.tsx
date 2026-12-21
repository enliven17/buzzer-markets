"use client";

import { motion, useReducedMotion } from "motion/react";

// Brand-neutral confetti: greys, white, and the up green, flung out on a spring and faded.
const COLORS = ["#191919", "#6e6e6e", "#b3b3b3", "#ffffff", "#2ee565"];
const COUNT = 28;
// Fixed pseudo-random spread so server and client render the same particles.
const PARTS = Array.from({ length: COUNT }, (_, i) => {
  const a = (i / COUNT) * Math.PI * 2 + ((i * 37) % 10) / 20;
  const r = 140 + ((i * 53) % 90);
  return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7 - 40, rot: ((i * 71) % 360) - 180, c: COLORS[i % COLORS.length], w: 6 + (i % 3) * 2, round: i % 4 === 0 };
});

/** One burst per change of `play` (0 renders nothing). Decorative only. */
export function Burst({ play }: { play: number }) {
  const reduced = useReducedMotion();
  if (!play || reduced) return null;
  return (
    <div key={play} aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-[3]">
      {PARTS.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block shadow-sm"
          style={{ width: p.w, height: p.round ? p.w : p.w * 1.6, background: p.c, borderRadius: p.round ? 9999 : 2 }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
          animate={{ x: p.x, y: [0, p.y, p.y + 120], opacity: [1, 1, 0], rotate: p.rot, scale: 1 }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], times: [0, 0.45, 1], delay: (i % 5) * 0.015 }}
        />
      ))}
    </div>
  );
}

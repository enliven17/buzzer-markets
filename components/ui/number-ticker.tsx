"use client";

// Rolling digits, restyled from the portfolio number-ticker (DESIGN §9: .4s roll, .03 stagger, no blur).

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";

import { cn } from "@/lib/utils";

const DIGIT_EM = 1.1;
const DIGITS = Array.from({ length: 10 }, (_, n) => n);
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export interface NumberTickerProps {
  value: number;
  /** Formats the rounded value; non-digit characters render static. */
  format?: (value: number) => string;
  prefix?: string;
  suffix?: string;
  duration?: number;
  stagger?: number;
  className?: string;
}

export function NumberTicker({ value, format, prefix, suffix, duration = 0.4, stagger = 0.03, className }: NumberTickerProps) {
  const text = useMemo(() => (format ? format(Math.round(value)) : String(Math.round(value))), [value, format]);
  // Key by place value from the right so a changing digit rolls instead of remounting.
  const glyphs = useMemo(() => text.split("").map((char, i, all) => ({ char, id: `g${all.length - 1 - i}` })), [text]);
  // Stagger only on the first reveal; live updates roll every digit at once.
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setEntered(true), (duration + glyphs.length * stagger) * 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  return (
    <span className={cn("inline-flex items-center tabular-nums", className)}>
      <span className="sr-only">{`${prefix ?? ""}${text}${suffix ?? ""}`}</span>
      <span aria-hidden className="inline-flex items-center">
        {prefix}
        {glyphs.map(({ char, id }, i) =>
          /\d/.test(char) ? (
            <Digit key={id} digit={Number(char)} delay={entered ? 0 : i * stagger} duration={duration} />
          ) : (
            <span key={id}>{char}</span>
          ),
        )}
        {suffix}
      </span>
    </span>
  );
}

function Digit({ digit, delay, duration }: { digit: number; delay: number; duration: number }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-block overflow-hidden" style={{ height: `${DIGIT_EM}em`, width: "1ch" }}>
      <motion.span
        initial={false}
        animate={{ y: `-${digit * DIGIT_EM}em` }}
        transition={reduce ? { duration: 0 } : { duration, delay, ease: EASE_OUT }}
        className="absolute inset-x-0 top-0 flex flex-col items-center"
      >
        {DIGITS.map((n) => (
          <span key={n} className="flex items-center justify-center leading-none" style={{ height: `${DIGIT_EM}em` }}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

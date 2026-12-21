"use client";

import { useEffect, useRef, useState } from "react";

import type { PricePoint } from "@/lib/types";

const MS = 520;
const ease = (k: number) => 1 - (1 - k) ** 3;

/**
 * Eases a price series to its next value instead of jumping: points that already existed glide to
 * their new price, a new point grows out of the previous last price. Reduced motion snaps.
 */
export function useTweenPoints(points: PricePoint[]): PricePoint[] {
  const [shown, setShownState] = useState(points);
  const shownRef = useRef(points);
  const setShown = (v: PricePoint[]) => {
    shownRef.current = v;
    setShownState(v);
  };

  useEffect(() => {
    const from = shownRef.current;
    if (from === points) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || from.length === 0) {
      setShown(points);
      return;
    }
    const byT = new Map(from.map((p) => [p.t, p.p]));
    const lastFrom = from.at(-1)?.p ?? points[0]?.p ?? 0;
    const start = points.map((p) => byT.get(p.t) ?? lastFrom);
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = ease(Math.min(1, (now - t0) / MS));
      setShown(points.map((p, i) => ({ ...p, p: start[i]! + (p.p - start[i]!) * k })));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [points]);

  return shown;
}

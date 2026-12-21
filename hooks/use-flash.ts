"use client";

import { useEffect, useRef, useState } from "react";

export type Flash = "up" | "down" | null;

/** Direction of the last change of `value`, cleared after `ms`. Drives the delta chip tint flash. */
export function useFlash(value: number, ms = 600): Flash {
  const prev = useRef(value);
  const [flash, setFlash] = useState<Flash>(null);
  useEffect(() => {
    const before = prev.current;
    prev.current = value;
    if (Math.abs(value - before) < 1e-6) return;
    setFlash(value > before ? "up" : "down");
    const id = window.setTimeout(() => setFlash(null), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return flash;
}

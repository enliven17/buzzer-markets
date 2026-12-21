"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

// Soft greyscale fields drifting on a small canvas (the site is achromatic; colour lives only in data), scaled up and blurred by CSS. Draws at a quarter
// resolution, only while on screen, and a single still frame under reduced motion.

const DEFAULT = ["#ffffff", "#8a8a8a", "#2a2a2a", "#cfcfcf"];

export function AuraCanvas({ colors = DEFAULT, className, speed = 1 }: { colors?: string[]; className?: string; speed?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let visible = false;
    const size = () => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth / 4));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight / 4));
    };
    const draw = (t: number) => {
      const { width: w, height: h } = canvas;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";
      colors.forEach((c, i) => {
        const a = (t / 1000) * 0.25 * speed + i * 1.7;
        const x = w * (0.5 + 0.38 * Math.cos(a * (0.8 + i * 0.13)));
        const y = h * (0.5 + 0.38 * Math.sin(a * (0.6 + i * 0.17)));
        const r = Math.max(w, h) * 0.55;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `${c}66`);
        g.addColorStop(1, `${c}00`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
    };
    const loop = (t: number) => {
      draw(t);
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    size();
    draw(0);
    const ro = new ResizeObserver(() => {
      size();
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !still;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [colors, speed]);

  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none h-full w-full blur-2xl", className)} />;
}

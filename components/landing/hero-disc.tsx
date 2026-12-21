"use client";

import { type MotionValue, motion, useTransform } from "motion/react";
import Link from "next/link";
import { type CSSProperties, useEffect, useRef, ViewTransition } from "react";

import { onSplashDone } from "@/components/motion/reveal";
import { Disc } from "@/components/ui/disc";
import type { BoardItem } from "@/lib/data";
import { isLive } from "@/lib/games";
import { cn } from "@/lib/utils";

const BASE_LIVE = 24; // deg/s at rest while the game is in play
const BASE_IDLE = 6;
const KICK = 9_000; // deg/s added per unit of price move (1 point -> +90 deg/s)
const MAX = 900;

/**
 * Turns the record by hand: a resting speed plus a kick on every price move that decays away,
 * so a market that is moving visibly spins faster. Pauses off screen and under reduced motion.
 */
export function useMomentumSpin(price: number, live: boolean) {
  const rotor = useRef<HTMLDivElement>(null);
  const vel = useRef(live ? BASE_LIVE : BASE_IDLE);
  const last = useRef(price);

  useEffect(() => {
    vel.current = Math.min(MAX, vel.current + Math.abs(price - last.current) * KICK);
    last.current = price;
  }, [price]);

  useEffect(() => {
    const el = rotor.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const base = live ? BASE_LIVE : BASE_IDLE;
    let angle = 0;
    let raf = 0;
    let prev = 0;
    let visible = true;
    const tick = (now: number) => {
      const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0;
      prev = now;
      vel.current = base + (vel.current - base) * Math.exp(-dt * 1.1);
      angle = (angle + vel.current * dt) % 360;
      el.style.transform = `rotate(${angle}deg)`;
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) {
        prev = 0;
        raf = requestAnimationFrame(tick);
      }
    });
    // Starts at 0deg once the splash record (which lands on a whole turn) has handed over.
    const stop = onSplashDone(() => {
      io.observe(el);
      raf = requestAnimationFrame(tick);
    });
    return () => {
      stop();
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [live]);

  return rotor;
}

interface HeroDiscProps {
  item: BoardItem;
  price: number;
  demo: boolean;
  className?: string;
  depth: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  splashTarget?: boolean;
}

/** One disc in the hero row: spin follows momentum, sheen follows the pointer, links (and morphs) to its market. */
export function HeroDisc({ item, price, demo, className, depth, px, py, splashTarget }: HeroDiscProps) {
  const { game } = item;
  const rotor = useMomentumSpin(price, isLive(game));
  const x = useTransform(px, (v) => v * depth * 28);
  const y = useTransform(py, (v) => v * depth * 22);
  const sheen = useTransform(px, (v) => `${v * 40}deg`);
  const href = demo || !item.market ? "/live" : `/market/${item.market.id}`;
  return (
    <motion.div style={{ x, y, "--sheen": sheen } as unknown as CSSProperties} data-splash-target={splashTarget ? "" : undefined} className={cn("absolute", className)}>
      <Link
        href={href}
        data-cursor=""
        aria-label={`${game.away.name} at ${game.home.name}`}
        className="relative block rounded-[9999px] transition-transform duration-500 [transition-timing-function:cubic-bezier(.22,1,.36,1)] hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-4"
      >
        {item.market && !demo ? (
          <ViewTransition name={`disc-${item.market.id}`} share="morph" default="none">
            <Disc home={game.home} away={game.away} rotorRef={rotor} sizes="(min-width: 768px) 42vw, 78vw" priority className="w-full" />
          </ViewTransition>
        ) : (
          <Disc home={game.home} away={game.away} rotorRef={rotor} sizes="(min-width: 768px) 42vw, 78vw" priority className="w-full" />
        )}
        {/* A ring of light runs through the grooves on every price tick (remounts per price). */}
        <span key={price} aria-hidden className="disc-ripple" />
      </Link>
    </motion.div>
  );
}

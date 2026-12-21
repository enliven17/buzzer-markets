"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";

import { Disc } from "@/components/ui/disc";
import { Logo } from "@/components/ui/logo";
import { NumberTicker } from "@/components/ui/number-ticker";
import type { Team } from "@/lib/games";

// Live mini screens of the Android app (Live, Market, Paywall), drawn with the web's own components at phone scale.

const t = (abbr: string, color: string, logo: string): Team => ({ id: abbr, name: abbr, abbr, color, logo: `https://a.espncdn.com/i/teamlogos/${logo}.png`, score: 0 });
const LAL = t("LAL", "#552583", "nba/500/lal");
const BOS = t("BOS", "#007a33", "nba/500/bos");
const ARS = t("ARS", "#ef0107", "soccer/500/359");
const CHE = t("CHE", "#034694", "soccer/500/363");
const KC = t("KC", "#e31837", "nfl/500/kc");
const BUF = t("BUF", "#00338d", "nfl/500/buf");
const MIA = t("MIA", "#98002e", "nba/500/mia");
const NY = t("NY", "#006bb6", "nba/500/ny");

/** A price that drifts while its screen is showing, so the mockup is visibly live. */
function useDrift(start: number, active: boolean, ms = 1_700) {
  const [p, setP] = useState(start);
  useEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setP((v) => Math.min(92, Math.max(8, v + Math.round((Math.random() - 0.45) * 6)))), ms);
    return () => window.clearInterval(id);
  }, [active, ms]);
  return p;
}

function Status() {
  return (
    <div className="flex items-center justify-between px-[9%] pb-[5%] pt-[6%] text-[9px] font-medium text-white/80">
      <span>9:41</span>
      <span>5G</span>
    </div>
  );
}

function Row({ home, away, line, start, active }: { home: Team; away: Team; line: string; start: number; active: boolean }) {
  const p = useDrift(start, active, 1_300 + start * 23);
  return (
    <div className="flex items-center gap-8 rounded-[14px] bg-white/[.06] p-8">
      <Disc home={home} away={away} spinning={active} className="w-[36px] shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] font-medium">{`${away.abbr} at ${home.abbr}`}</p>
        <p className="truncate text-[9px] text-white/50">{line}</p>
      </div>
      <NumberTicker value={p} suffix="%" className="text-[12px] font-medium tabular-nums" />
    </div>
  );
}

export function ScreenLive({ active }: { active: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <Status />
      <div className="flex flex-col gap-8 px-[6%]">
        <Logo detail="small" className="mb-4 text-[16px] text-white" />
        <p className="text-[9px] font-medium text-white/50">Live now</p>
        <Row home={LAL} away={BOS} line="Q3 4:12   84 88" start={62} active={active} />
        <Row home={ARS} away={CHE} line="71'   1 1" start={48} active={active} />
        <Row home={KC} away={BUF} line="Q2 2:40   10 14" start={57} active={active} />
        <p className="mt-4 text-[9px] font-medium text-white/50">Replays</p>
        <Row home={NY} away={MIA} line="Replay, Q4" start={33} active={active} />
      </div>
    </div>
  );
}

const CHART =
  "M0,58 C10,58 10,54 20,54 C30,54 30,57 40,57 C50,57 50,42 60,42 C70,42 70,45 80,45 C90,45 90,31 100,31 C110,31 110,35 120,35 C130,35 130,20 140,20 C150,20 150,24 160,24 C170,24 170,12 180,12";

export function ScreenMarket({ active }: { active: boolean }) {
  const p = useDrift(62, active);
  return (
    <div className="flex h-full flex-col">
      <Status />
      <div className="flex flex-col gap-10 px-[6%]">
        <div className="flex items-center gap-8">
          <Disc home={LAL} away={BOS} spinning={active} className="w-[46px] shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium">Lakers beat the Celtics?</p>
            <p className="text-[9px] text-white/50">LAL 88 BOS 84, Q3 4:12</p>
          </div>
        </div>
        <NumberTicker value={p} suffix="%" className="text-[40px] font-medium leading-none tracking-[-0.05em]" />
        <svg viewBox="0 0 180 70" className="h-[72px] w-full overflow-visible" aria-hidden>
          <motion.path d={`${CHART} L180,70 L0,70 Z`} fill="rgb(255 255 255 / .07)" initial={false} animate={{ opacity: active ? 1 : 0 }} transition={{ delay: 0.5 }} />
          <motion.path d={CHART} fill="none" stroke="#2ee565" strokeWidth="2" initial={false} animate={{ pathLength: active ? 1 : 0 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
        </svg>
        <div className="rounded-[12px] bg-white/[.06] p-8">
          <p className="text-[8px] font-medium text-white/50">Why it moved</p>
          <p className="text-[9px] text-white/80">Three straight stops, a 9 to 2 Lakers run</p>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-6">
          <span className="flex h-[32px] items-center justify-center rounded-[10px] bg-white text-[10px] font-medium text-black">Yes {p}¢</span>
          <span className="flex h-[32px] items-center justify-center rounded-[10px] bg-white/[.1] text-[10px] font-medium">No {100 - p}¢</span>
        </div>
      </div>
    </div>
  );
}

export function ScreenPaywall({ active }: { active: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <Status />
      <div className="flex flex-1 flex-col gap-12 px-[6%] pb-[22%]">
        <p className="text-[15px] font-medium tracking-[-0.04em]">One pass, every league</p>
        <motion.div
          className="relative aspect-[1.586] overflow-hidden rounded-[14px] bg-gradient-to-br from-[#3a3a3a] via-[#1b1b1b] to-[#0d0d0d] p-[8%] shadow-[0_18px_30px_-16px_rgb(0_0_0/.8)]"
          initial={false}
          animate={{ rotateY: active ? 0 : -24, rotateX: active ? 0 : 10 }}
          transition={{ type: "spring", stiffness: 90, damping: 14 }}
          style={{ transformPerspective: 600 }}
        >
          <div className="absolute -right-[18%] -top-[34%] w-[70%]">
            <Disc spinning={active} className="w-full" />
          </div>
          <Logo detail="small" className="relative text-[15px] text-white/90" />
          <p className="absolute bottom-[10%] left-[8%] text-[8px] text-white/60">Membership pass</p>
        </motion.div>
        <p className="flex items-baseline gap-6">
          <span className="text-[30px] font-medium leading-none tracking-[-0.05em]">$5</span>
          <span className="text-[9px] text-white/50">per 30 days</span>
        </p>
        <span className="mt-auto flex h-[34px] items-center justify-center rounded-[10px] bg-white text-[11px] font-medium text-black">Start membership</span>
      </div>
    </div>
  );
}

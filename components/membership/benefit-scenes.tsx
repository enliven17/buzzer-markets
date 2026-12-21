import { HandPointing } from "@phosphor-icons/react";

import { Disc } from "@/components/ui/disc";
import type { Team } from "@/lib/games";

// Small looping scenes for the membership bento. Pure CSS keyframes (.bx-* in app/motion.css), paused off screen by .illo.

const layer = "rounded-16 bg-primary-background shadow-[0_12px_28px_-16px_rgb(0_0_0/.35)]";
const t = (abbr: string, color: string, logo: string): Team => ({ id: abbr, name: abbr, abbr, color, logo: `https://a.espncdn.com/i/teamlogos/${logo}.png`, score: 0 });
const LEAGUES: [Team, Team][] = [
  [t("ARS", "#ef0107", "soccer/500/359"), t("CHE", "#034694", "soccer/500/363")],
  [t("LAL", "#552583", "nba/500/lal"), t("BOS", "#007a33", "nba/500/bos")],
  [t("KC", "#e31837", "nfl/500/kc"), t("BUF", "#00338d", "nfl/500/buf")],
  [t("MIA", "#98002e", "nba/500/mia"), t("NY", "#006bb6", "nba/500/ny")],
];

export function OneTap() {
  return (
    <div className={`${layer} relative w-[min(100%,300px)] p-16`}>
      <p className="footnote-semibold">Lakers beat the Celtics?</p>
      <p className="mt-4 text-[34px] font-medium leading-none tracking-[-0.05em]">64%</p>
      <div className="mt-16 grid grid-cols-2 gap-8">
        <span className="bx-press subhead-semibold flex h-44 items-center justify-center rounded-12 bg-primary-label text-primary-background">Yes 64¢</span>
        <span className="subhead-semibold flex h-44 items-center justify-center rounded-12 bg-shading">No 36¢</span>
      </div>
      <HandPointing weight="fill" size={30} className="bx-finger absolute bottom-[10px] left-[30%] text-primary-label drop-shadow-[0_2px_4px_rgb(0_0_0/.3)]" />
      <div className="bx-fill subhead-semibold absolute inset-x-16 bottom-16 flex h-44 items-center justify-between rounded-12 bg-up px-16 text-white">
        Filled
        <span className="note-mono">12 ms</span>
      </div>
    </div>
  );
}

export function LiveAi() {
  return (
    <div className="flex w-full items-center gap-16">
      <svg viewBox="0 0 160 60" className="h-[64px] w-[45%] shrink-0 overflow-visible" aria-hidden>
        <path d="M0,46 C20,46 24,44 40,42 C56,40 60,44 76,40 C88,38 92,16 104,16 C120,16 128,20 160,12" fill="none" stroke="var(--color-up)" strokeWidth="2.5" className="bx-draw" pathLength={1} />
      </svg>
      <div className={`${layer} min-w-0 flex-1 px-12 py-10`}>
        <span className="note-mono block text-secondary-label-aa">pulse</span>
        <span className="bx-type subhead-semibold block overflow-hidden whitespace-nowrap">Three. LAL +3</span>
      </div>
    </div>
  );
}

export function AutoSettle() {
  return (
    <div className="flex items-center gap-12">
      <Disc home={LEAGUES[1][0]} away={LEAGUES[1][1]} spinning className="bx-stop w-[56px]" />
      <div className="flex flex-col">
        <span className="bx-final note-mono text-secondary-label-aa">Final</span>
        <span className="relative block h-[26px] overflow-hidden text-[22px] font-medium leading-[26px] tracking-[-0.04em] tabular-nums">
          <span className="bx-roll block">
            <span className="block">$40.00</span>
            <span className="block text-up-text">$104.00</span>
          </span>
        </span>
      </div>
    </div>
  );
}

export function Leverage() {
  return (
    <div className="flex w-full flex-col gap-12">
      <div className="relative grid grid-cols-3 rounded-12 bg-shading p-4">
        <span className="bx-seg absolute inset-y-4 left-4 w-[calc((100%-8px)/3)] rounded-[9px] bg-primary-background shadow-sm" />
        {["1x", "2x", "3x"].map((x) => (
          <span key={x} className="footnote-semibold relative py-6 text-center">
            {x}
          </span>
        ))}
      </div>
      <div className="h-8 overflow-hidden rounded-[4px] bg-shading">
        <span className="bx-grow block h-full origin-left rounded-[4px] bg-up" />
      </div>
    </div>
  );
}

export function EveryLeague() {
  return (
    <div className="relative h-[96px] w-[96px]">
      {LEAGUES.map(([h, a], i) => (
        <span key={h.abbr} className="absolute w-[44px]" style={{ left: `${[26, 52, 26, 0][i]}px`, top: `${[0, 26, 52, 26][i]}px` }}>
          <Disc home={h} away={a} spinning className="w-full" />
        </span>
      ))}
    </div>
  );
}

export function NoPopups() {
  return (
    <div className="relative h-[96px] w-full max-w-[260px] overflow-hidden">
      <div className="bx-stream flex flex-col gap-6">
        {["Yes 64¢", "No 31¢", "Yes 58¢", "Yes 66¢", "No 40¢", "Yes 64¢", "No 31¢", "Yes 58¢"].map((r, i) => (
          <span key={i} className="footnote flex h-[26px] items-center justify-between rounded-[8px] bg-primary-background px-10 shadow-sm">
            <span className={r.startsWith("Yes") ? "text-up-text" : "text-down-text"}>{r.split(" ")[0]}</span>
            <span className="tabular-nums">{r.split(" ")[1]}</span>
          </span>
        ))}
      </div>
      <div className={`${layer} bx-prompt absolute inset-x-8 top-[18px] flex items-center justify-between px-12 py-10`}>
        <span className="footnote-semibold">Approve session</span>
        <span className="note-mono text-secondary-label-aa">once</span>
      </div>
    </div>
  );
}

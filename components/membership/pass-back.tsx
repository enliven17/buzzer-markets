"use client";

import { PublicKey } from "@solana/web3.js";
import { AnimatePresence, type MotionValue, motion, useTransform } from "motion/react";
import { useMemo, useState } from "react";

import { Disc } from "@/components/ui/disc";
import { Logo } from "@/components/ui/logo";
import { NumberTicker } from "@/components/ui/number-ticker";
import { passPda } from "@/lib/buzzer";
import { cn } from "@/lib/utils";

const DAY = 86_400;
const date = (t: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(t * 1000));

/** "7xKp Qm4h 3fQa": the start and end of the address in groups of four, no ellipsis glyph. */
export const groupAddress = (a: string) => (a.length <= 12 ? a : `${a.slice(0, 4)} ${a.slice(4, 8)} ${a.slice(-4)}`);

/** Four digit pass number from the Pass PDA bytes (any string falls back to a hash so samples get one too). */
export function passNumber(owner: string): string {
  let bytes: Uint8Array;
  try {
    bytes = passPda(new PublicKey(owner)).toBytes();
  } catch {
    bytes = new TextEncoder().encode(owner);
  }
  const n = bytes.reduce((h, b) => (h * 31 + b) % 10_000, 7);
  return String(n).padStart(4, "0");
}

// Fine guilloche rosette: overlapping epitrochoid-like rings, drawn once.
const ROSETTE = Array.from({ length: 6 }, (_, k) => {
  const pts = Array.from({ length: 241 }, (_, i) => {
    const t = (i / 240) * Math.PI * 2;
    const r = 120 + 18 * Math.sin(12 * t + k * 0.5) + k * 9;
    return `${(200 + r * Math.cos(t)).toFixed(1)},${(130 + r * 0.62 * Math.sin(t)).toFixed(1)}`;
  });
  return `M${pts.join("L")}Z`;
});

function Barcode({ seed }: { seed: string }) {
  const bars = useMemo(() => [...seed].slice(0, 32).map((c) => 1 + (c.charCodeAt(0) % 3)), [seed]);
  let x = 0;
  return (
    <svg aria-hidden viewBox="0 0 120 16" className="h-16 w-[96px] text-white/35">
      {bars.map((w, i) => {
        const r = <rect key={i} x={x} y={0} width={w} height={16} fill="currentColor" />;
        x += w + 2;
        return x < 120 ? r : null;
      })}
    </svg>
  );
}

interface PassBackProps {
  owner?: string;
  expires?: number | null;
  periodSecs: number;
  sheen: MotionValue<string>;
  shift: MotionValue<number>;
  copyable: boolean;
}

/** The credential side: [b] mark, state word, etched record, grouped address (tap to copy), expiry with days left and period used. */
export function PassBack({ owner = "", expires, periodSecs, sheen, shift, copyable }: PassBackProps) {
  const [copied, setCopied] = useState(false);
  // Read once per render from the expiry itself; the card re-renders on every state change that matters.
  const [now] = useState(() => Date.now() / 1000);
  const left = expires ? Math.max(0, Math.ceil((expires - now) / DAY)) : 0;
  const expired = !expires || expires <= now;
  const used = expires ? Math.min(1, Math.max(0, 1 - (expires - now) / periodSecs)) : 1;
  const gx = useTransform(shift, [0, 100], [-14, 14]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(owner);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_200);
    } catch {
      /* clipboard blocked: the address stays visible to copy by hand */
    }
  };
  const address = <span className="font-mono text-[clamp(15px,4.2vw,22px)] tracking-[0.04em] text-white">{groupAddress(owner)}</span>;

  return (
    <div className="absolute inset-0 bg-[linear-gradient(150deg,#232323,#191919_40%,#0f0f0f)] text-white">
      <div aria-hidden className="absolute -right-[22%] top-1/2 w-[64%] -translate-y-1/2 opacity-70 [mask-image:radial-gradient(circle,#000_55%,transparent_72%)]">
        <Disc spinning className="w-full" />
      </div>
      <motion.svg aria-hidden viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full text-white opacity-[.07]" style={{ x: gx }}>
        {ROSETTE.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth="0.6" />
        ))}
      </motion.svg>
      <motion.div aria-hidden className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: sheen }} />
      <div className="relative flex h-full flex-col justify-between p-[6.5%]">
        <div className="flex items-start justify-between">
          <Logo detail="small" collapsed className="text-[clamp(20px,5vw,26px)] text-white/90 [filter:drop-shadow(0_1px_0_rgb(255_255_255/.2))_drop-shadow(0_-1px_0_rgb(0_0_0/.7))]" />
          <span className={cn("subhead-semibold", expired ? "text-soft-red" : "text-accent-green")}>{expired ? "expired" : "active"}</span>
        </div>
        <div className="flex flex-col gap-2">
          <span className="footnote text-white/50">Member</span>
          {copyable && owner ? (
            <button
              type="button"
              onClick={copy}
              aria-label="Copy wallet address"
              className="flex items-baseline gap-12 self-start rounded-8 text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white"
            >
              {address}
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={String(copied)} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="note-mono text-white/50">
                  {copied ? "copied" : "copy"}
                </motion.span>
              </AnimatePresence>
            </button>
          ) : (
            address
          )}
        </div>
        <div className="flex items-end justify-between gap-12">
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            <div className="flex items-baseline gap-12">
              <span className="text-[clamp(18px,4.6vw,26px)] font-medium leading-none tracking-[-0.04em]">{expires ? date(expires) : "Not active"}</span>
              <span className="footnote tabular text-white/55">
                <NumberTicker value={left} /> days
              </span>
            </div>
            <span aria-label={`${Math.round(used * 100)}% of the period used`} className="block h-6 w-full max-w-[220px] overflow-hidden rounded-[3px] bg-white/10">
              <motion.span
                className="block h-full origin-left rounded-[3px] bg-white/70"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: used }}
                transition={{ type: "spring", stiffness: 80, damping: 20, delay: 0.3 }}
              />
            </span>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-4">
            <Barcode seed={owner || "buzzer"} />
            <span className="note-mono text-[10px] text-white/45">PASS {passNumber(owner || "buzzer")} solana devnet</span>
          </div>
        </div>
      </div>
    </div>
  );
}

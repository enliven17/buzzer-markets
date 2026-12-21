"use client";

import { ArrowUpRight, DownloadSimple } from "@phosphor-icons/react";
import { type MotionValue, motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { type PointerEvent, useRef } from "react";

import { usePlayInView } from "@/components/motion/use-play-in-view";
import { LiveDot } from "@/components/ui/live-dot";
import { Logo } from "@/components/ui/logo";
import { Marquee } from "@/components/ui/marquee";
import { buttonClass } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useBoardGames } from "@/hooks/use-games";
import type { BoardItem } from "@/lib/data";
import { formatChance } from "@/lib/format";

import { NetworkStatus } from "./network-status";
import { APK_URL } from "./phone-section";

const API_DOCS = process.env.NEXT_PUBLIC_CONVEX_SITE_URL ? `${process.env.NEXT_PUBLIC_CONVEX_SITE_URL}/api/agent/v1` : null;
const REPO = "https://github.com/enliven17/buzzer-markets";
const link = "subhead rounded-8 text-secondary-label-aa transition-colors hover:text-primary-label focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-12">
      <h2 className="footnote-semibold">{title}</h2>
      <ul className="flex flex-col gap-10">{children}</ul>
    </div>
  );
}

/** The lockup, page-wide: it rises as the footer is revealed, ink shows through a spot under the cursor. */
function Mark({ progress }: { progress: MotionValue<number> }) {
  const ref = useRef<HTMLDivElement>(null);
  const play = usePlayInView(ref);
  const y = useTransform(progress, [0.3, 1], ["45%", "0%"]);
  const scale = useTransform(progress, [0.3, 1], [0.92, 1]);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} {...play} onPointerMove={move} aria-hidden className="mark-wrap relative select-none overflow-hidden px-16 text-[clamp(64px,19vw,320px)] leading-none">
      <motion.div style={{ y, scale }} className="relative flex justify-center">
        <Logo spinning={"data-play" in play} className="text-shading-dark" />
        <div className="mark-spot pointer-events-none absolute inset-0 flex justify-center">
          <Logo spinning={"data-play" in play} />
        </div>
      </motion.div>
    </div>
  );
}

/** Live ticker, link columns, network status, theme, and the wordmark. Rises from under the page. */
export function SiteFooter({ initial }: { initial: BoardItem[] }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end end"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-35%", "0%"]);
  const games = useBoardGames(initial.map((i) => i.game)).filter((g) => g.state !== "post");
  const markets = new Map(initial.map((i) => [i.game.marketId, i.market]));
  const open = games.flatMap((g) => {
    const m = markets.get(g.marketId);
    return m ? [{ g, m }] : [];
  });

  return (
    <footer ref={ref} className="relative z-0 overflow-hidden">
      <motion.div style={{ y }} className="flex flex-col gap-48 pb-[calc(24px+env(safe-area-inset-bottom))] pt-64 sm:pt-96">
        {open.length > 0 && (
          <Marquee seconds={Math.max(24, open.length * 7)}>
            {open.map(({ g, m }) => (
              <Link
                key={g.key}
                href={`/market/${m.id}`}
                className="subhead-semibold tabular flex h-44 items-center gap-8 whitespace-nowrap rounded-12 bg-shading px-16 transition-opacity hover:opacity-80"
              >
                {g.state === "in" && <LiveDot />}
                {m.question}
                <span className="text-up-text">{formatChance(m.yesPrice)}</span>
              </Link>
            ))}
          </Marquee>
        )}
        <div className="mx-auto grid w-full max-w-page grid-cols-2 gap-32 px-24 sm:px-64 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
          <div className="col-span-2 flex flex-col items-start gap-16 md:col-span-1">
            <p className="title max-w-[260px]">Trade the game.</p>
            <NetworkStatus />
            <a href={APK_URL} className={buttonClass({ variant: "secondary", className: "gap-8" })}>
              <DownloadSimple size={16} aria-hidden />
              Download for Android
            </a>
          </div>
          <Column title="Product">
            {[
              ["/live", "Live"],
              ["/portfolio", "Portfolio"],
              ["/membership", "Membership"],
              ["/welcome", "Get started"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className={link}>
                  {label}
                </Link>
              </li>
            ))}
          </Column>
          <Column title="Markets">
            {open.length === 0 && <li className="subhead text-secondary-label-aa">New markets open before every game</li>}
            {open.slice(0, 4).map(({ g, m }) => (
              <li key={g.key}>
                <Link href={`/market/${m.id}`} className={link}>{`${g.away.abbr} at ${g.home.abbr}`}</Link>
              </li>
            ))}
          </Column>
          <Column title="Build">
            {API_DOCS && (
              <li>
                <a href={API_DOCS} className={`${link} inline-flex items-center gap-4`}>
                  Agent API <ArrowUpRight size={12} aria-hidden />
                </a>
              </li>
            )}
            <li>
              <a href={REPO} className={`${link} inline-flex items-center gap-4`}>
                GitHub <ArrowUpRight size={12} aria-hidden />
              </a>
            </li>
          </Column>
          <Column title="Legal">
            <li className="subhead text-secondary-label-aa">Solana devnet only</li>
            <li className="subhead text-secondary-label-aa">Test funds, no real money</li>
          </Column>
        </div>
        <Mark progress={scrollYProgress} />
        <div className="mx-auto flex w-full max-w-page items-center justify-between gap-16 px-24 sm:px-64">
          <p className="footnote text-secondary-label-aa">Use of [buzzer] is subject to its terms.</p>
          <ThemeToggle />
        </div>
      </motion.div>
    </footer>
  );
}

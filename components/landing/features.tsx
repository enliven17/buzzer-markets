import type { ReactNode } from "react";

import { Disc } from "@/components/ui/disc";
import { LiveDot } from "@/components/ui/live-dot";
import type { Team } from "@/lib/games";

const t = (abbr: string, color: string): Team => ({
  id: abbr,
  name: abbr,
  abbr,
  color,
  score: 0,
});

function Media({ children }: { children: ReactNode }) {
  return <div className="flex aspect-square flex-col items-center justify-center gap-12 overflow-hidden rounded-20 bg-shading p-24">{children}</div>;
}

const FEATURES = [
  {
    title: "Prices move with every play",
    body: "An oracle reads the score and the clock and re-anchors the market every few seconds.",
    media: (
      <>
        <span className="flex items-center gap-8">
          <LiveDot />
          <span className="footnote tabular text-secondary-label-aa">Q3 4:12</span>
        </span>
        <span className="display">64%</span>
        <span className="footnote-semibold tabular rounded-12 bg-up-tint px-8 py-4 text-up-text">+5.0</span>
      </>
    ),
  },
  {
    title: "Trade in milliseconds",
    body: "A session key signs inside the rollup, so there are no wallet popups between you and the next play.",
    media: (
      <>
        <span className="body-semibold inline-flex h-54 items-center rounded-12 bg-button-primary px-24 text-button-label-primary shadow-lg">Buy Yes · $20</span>
        <span className="footnote text-secondary-label-aa">Signed by your session key</span>
      </>
    ),
  },
  {
    title: "Settled with evidence",
    body: "An AI oracle proposes the result and seals its sources with a hash you can check on chain.",
    media: (
      <div className="note-mono flex w-full flex-col gap-8 text-secondary-label-aa">
        <span className="text-primary-label">Result proposed · YES</span>
        <span>source ESPN final</span>
        <span>evidence 3f9a1c...e07b</span>
        <span className="text-up-text">Finalized</span>
      </div>
    ),
  },
  {
    title: "One membership, every league",
    body: "Football, NBA, NFL and tennis on a single pass. Watching stays free.",
    media: (
      <div className="grid grid-cols-2 gap-12">
        <Disc home={t("LAL", "#552583")} away={t("BOS", "#007a33")} className="w-[72px]" />
        <Disc home={t("ARS", "#ef0107")} away={t("CHE", "#034694")} className="w-[72px]" />
        <Disc home={t("KC", "#e31837")} away={t("BUF", "#00338d")} className="w-[72px]" />
        <Disc home={t("ALC", "#c60b1e")} away={t("SIN", "#009246")} className="w-[72px]" />
      </div>
    ),
  },
];

/** Four feature cards, basis-1/4 on desktop, stacked on mobile. */
export function Features() {
  return (
    <section id="features" aria-label="Features" className="scroll-mt-[108px] px-24 sm:px-64">
      <ul className="flex flex-col gap-y-64 md:flex-row md:gap-12">
        {FEATURES.map((f) => (
          <li key={f.title} className="flex flex-col gap-24 md:basis-1/4">
            <Media>{f.media}</Media>
            <div>
              <h3 className="body-semibold mb-4">{f.title}</h3>
              <p className="subhead pr-12 text-secondary-label-aa">{f.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

import Link from "next/link";

import { FeaturedGame } from "@/components/landing/featured-game";
import { Features } from "@/components/landing/features";
import { ScoreStrip } from "@/components/landing/score-strip";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { GameCard } from "@/components/live/game-card";
import { buttonClass } from "@/components/ui/button";
import { type BoardItem, getBoard } from "@/lib/data";

export const revalidate = 60;

/** In play first (real games before replays), then up next. */
function rank(board: BoardItem[]) {
  const score = (b: BoardItem) => (b.game.state === "in" ? (b.game.replay ? 1 : 0) : b.game.state === "pre" ? 2 : 3);
  return [...board].filter((b) => b.game.state !== "post").sort((a, b) => score(a) - score(b));
}

export default async function LandingPage() {
  const board = rank(await getBoard());
  const [featured, ...rest] = board;
  return (
    <>
      <SiteHeader />
      <main id="main">
        <ScoreStrip initial={board} />
        <section className="grid items-center gap-40 px-24 pb-64 pt-24 sm:px-64 md:grid-cols-[minmax(0,1fr)_minmax(0,480px)] md:gap-64 md:pt-48">
          <div className="flex flex-col gap-24">
            <div className="flex max-w-[460px] flex-col gap-12">
              <h1 className="super-title">Trade the game while it is still being played</h1>
              <p className="body text-secondary-label-aa">Prices move with every play across football, NBA, NFL and tennis. Take a side in one tap, with no wallet popups.</p>
            </div>
            <div className="flex flex-wrap gap-12">
              <Link href="/live" className={buttonClass({ size: "large" })}>
                Enter app
              </Link>
              <Link href="/membership" className={buttonClass({ variant: "secondary", size: "large" })}>
                Membership
              </Link>
            </div>
          </div>
          {featured ? (
            <FeaturedGame item={featured} />
          ) : (
            <p className="subhead rounded-32 bg-secondary-background-dark p-24 text-secondary-label-aa">No games on the board right now. New markets open before each tip-off and kick-off.</p>
          )}
        </section>

        {rest.length > 0 && (
          <section aria-labelledby="board-title" className="mb-112 flex flex-col gap-12 px-24 sm:px-64">
            <div className="flex items-baseline justify-between gap-12">
              <h2 id="board-title" className="title">
                [live]
              </h2>
              <Link href="/live" className="subhead-semibold rounded-full px-12 py-6 transition-colors hover:bg-shading">
                All games
              </Link>
            </div>
            <div className="-mx-24 grid grid-cols-1 xs:mx-0 md:grid-cols-2 md:gap-12">
              {rest.slice(0, 4).map((b) => (
                <GameCard key={b.game.key} game={b.game} initialMarket={b.market} />
              ))}
            </div>
          </section>
        )}

        <div className="mb-112">
          <Features />
        </div>
        <section aria-labelledby="how-title" className="mb-112 max-w-[720px] px-24 sm:px-64">
          <h2 id="how-title" className="title mb-8">
            How it works
          </h2>
          <p className="subhead text-secondary-label-aa">
            Each game gets a market on Solana devnet. Trading runs inside an Ephemeral Rollup, where an oracle re-anchors the pool from the live score every few seconds. Setting up once creates a 24 hour session key, so every trade after that confirms without a wallet popup. When the game ends, an AI oracle proposes the result with sealed evidence and payouts become claimable.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

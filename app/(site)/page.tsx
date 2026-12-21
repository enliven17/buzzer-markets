import { CtaBand } from "@/components/landing/cta-band";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { Hero } from "@/components/landing/hero";
import { MemberTeaser } from "@/components/landing/member-teaser";
import { HowItWorks } from "@/components/landing/how-it-works";
import { PhoneSection } from "@/components/landing/phone-section";
import { ScoreStrip } from "@/components/landing/score-strip";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/landing/site-header";
import { Splash } from "@/components/landing/splash";
import { Story } from "@/components/landing/story";
import { PageTransition } from "@/components/motion/page-transition";
import { type BoardItem, getBoard, getHeroBoard, getPassSummary } from "@/lib/data";

export const revalidate = 60;

/** In play first (real games before replays), then up next. */
function rank(board: BoardItem[]) {
  const score = (b: BoardItem) => (b.game.state === "in" ? (b.game.replay ? 1 : 0) : b.game.state === "pre" ? 2 : 3);
  return [...board].filter((b) => b.game.state !== "post").sort((a, b) => score(a) - score(b));
}

const DAY = 86_400; // game.start is unix seconds
const playingToday = (board: BoardItem[], now = Date.now() / 1000) => board.filter((b) => Math.abs(b.game.start - now) < DAY).length;

export default async function LandingPage() {
  const [raw, pass] = await Promise.all([getBoard(), getPassSummary()]);
  const board = rank(raw);
  // An empty board would leave the hero bare: show the demo games there, clearly labelled.
  const demo = board.length === 0;
  const hero = await getHeroBoard(board);
  const featured = hero[0];
  const live = board.filter((b) => b.game.state === "in").length;
  const today = playingToday(board);
  const stats = [
    { value: live, label: "In play" },
    { value: today, label: "Games today" },
    { value: 0, label: "Popups per trade" },
    { value: 24, suffix: " h", label: "Session key" },
  ];

  return (
    <PageTransition>
      <Splash home={featured?.game.home} away={featured?.game.away} />
      <div className="relative z-[1] rounded-b-32 bg-primary-background shadow-[0_24px_48px_-24px_rgb(0_0_0/.18)]">
        <SiteHeader />
        <main id="main">
          <Hero items={hero} demo={demo} />
          <ScoreStrip initial={board} />
          <Story />
          <HowItWorks />
          <PhoneSection />
          <MemberTeaser pass={pass} />
          <FeatureGrid stats={stats} />
          <CtaBand />
        </main>
      </div>
      <SiteFooter initial={board} />
    </PageTransition>
  );
}

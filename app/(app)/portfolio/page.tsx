import type { Metadata } from "next";

import { PortfolioView } from "@/components/portfolio/portfolio-view";
import { unixNow } from "@/lib/clock";
import { getBoard, getDemoPositions, getMarkets, toListItem } from "@/lib/data";
import { PageTransition } from "@/components/motion/page-transition";
import { PreconnectChain } from "@/lib/preconnect";

export const metadata: Metadata = { title: "Portfolio" };
export const revalidate = 60;

export default async function PortfolioPage() {
  const [markets, demoPositions, board] = await Promise.all([getMarkets(), getDemoPositions(), getBoard()]);
  return (
    <PageTransition>
      <PreconnectChain />
      <PortfolioView markets={markets.map(toListItem)} demoPositions={demoPositions} board={board} serverNow={unixNow()} />
    </PageTransition>
  );
}

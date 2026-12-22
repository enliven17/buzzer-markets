import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MarketView } from "@/components/market/market-view";
import { getBoard, getGameDetail, getMarket } from "@/lib/data";
import { PageTransition } from "@/components/motion/page-transition";
import { unixNow } from "@/lib/clock";

type Props = {
  params: Promise<{ id: string }>;
};

export const revalidate = 60;

// Render each market on its first visit, then serve it from the cache. The client keeps prices live.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const market = await getMarket((await params).id);
  return { title: market?.question ?? "Market" };
}

export default async function MarketPage({ params }: Props) {
  const { id } = await params;
  const [market, detail, board] = await Promise.all([getMarket(id), getGameDetail(id), getBoard()]);
  if (!market) notFound();
  return (
    <PageTransition>
      <MarketView routeId={id} market={market} game={detail.game} pulses={detail.pulses} serverNow={unixNow()} others={board.map((b) => b.game)} />
    </PageTransition>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MarketView } from "@/components/market/market-view";
import { getBoard, getGameDetail, getMarket } from "@/lib/data";
import { PageTransition } from "@/components/motion/page-transition";
import { unixNow } from "@/lib/clock";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ side?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const market = await getMarket((await params).id);
  return { title: market?.question ?? "Market" };
}

export default async function MarketPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { side } = await searchParams;
  const [market, detail, board] = await Promise.all([getMarket(id), getGameDetail(id), getBoard()]);
  if (!market) notFound();
  return (
    <PageTransition>
      <MarketView routeId={id} market={market} game={detail.game} pulses={detail.pulses} serverNow={unixNow()} initialSide={side === "no" ? "no" : "yes"} others={board.map((b) => b.game)} />
    </PageTransition>
  );
}

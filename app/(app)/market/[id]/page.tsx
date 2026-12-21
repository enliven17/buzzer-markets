import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MarketView } from "@/components/market/market-view";
import { getGameDetail, getMarket } from "@/lib/data";
import { unixNow } from "@/lib/clock";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ side?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const market = await getMarket((await params).id);
  return { title: market?.question ?? "Market" };
}

export default async function MarketPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { side } = await searchParams;
  const [market, detail] = await Promise.all([getMarket(id), getGameDetail(id)]);
  if (!market) notFound();
  return <MarketView routeId={id} market={market} game={detail.game} pulses={detail.pulses} serverNow={unixNow()} initialSide={side === "no" ? "no" : "yes"} />;
}

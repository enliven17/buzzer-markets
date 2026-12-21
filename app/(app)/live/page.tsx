import type { Metadata } from "next";

import { Board } from "@/components/live/board";
import { PageTransition } from "@/components/motion/page-transition";
import { getBoard } from "@/lib/data";

export const metadata: Metadata = { title: "Live" };
export const revalidate = 60;

export default async function LivePage() {
  const board = await getBoard();
  return (
    <PageTransition>
      <div className="mx-auto flex max-w-feed flex-col gap-24 md:max-w-[1132px]">
        <div className="flex flex-col gap-4">
          <h1 className="super-title">[live]</h1>
          <p className="body text-secondary-label-aa">Prices move with every play. Pick a side before the next one.</p>
        </div>
        <Board initial={board} />
      </div>
    </PageTransition>
  );
}

"use client";

import { CheckCircle } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatCents, formatNumber } from "@/lib/format";
import type { TxLink } from "@/lib/trade";
import type { Side } from "@/lib/types";

export interface PlacedOrder {
  side: Side;
  shares: number;
  avgPrice: number;
  tx: TxLink;
}

/** DESIGN §5.8 confirmation: icon, super-title, one sentence, large Done, then the receipt. */
export function OrderSuccess({ order, question, onClose }: { order: PlacedOrder | null; question: string; onClose: () => void }) {
  return (
    <Dialog open={order !== null} onClose={onClose} labelledBy="order-success-title">
      {order && (
        <div className="flex flex-col items-center">
          <CheckCircle size={44} weight="fill" className="text-up" aria-hidden />
          <h2 id="order-success-title" className="super-title max-w-[322px] pb-8 pt-12 text-center">
            Order placed
          </h2>
          <p className="body max-w-sm text-secondary-label-aa">
            You bought {formatNumber(order.shares)} {order.side === "yes" ? "Yes" : "No"} shares at {formatCents(order.avgPrice)}.
          </p>
          <p className="subhead mb-20 mt-8 line-clamp-2 px-12 text-secondary-label-aa">{question}</p>
          <div className="flex w-full flex-col gap-12">
            <Button size="large" className="w-full" onClick={onClose} autoFocus>
              Done
            </Button>
            <a
              href={order.tx.explorer}
              target="_blank"
              rel="noopener noreferrer"
              className="subhead-semibold inline-flex h-54 items-center justify-center rounded-12 bg-shading transition-opacity hover:opacity-80"
            >
              View receipt
            </a>
          </div>
        </div>
      )}
    </Dialog>
  );
}

"use client";

import { X } from "@phosphor-icons/react";
import { useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import { formatCents, formatChance } from "@/lib/format";
import type { Side } from "@/lib/types";
import { cn } from "@/lib/utils";

import { OrderPanel, type OrderPanelProps } from "./order-panel";

/** Below md: a dark glass playbar above the tab bar that opens the order sheet. */
export function MobileOrderBar(props: Omit<OrderPanelProps, "initialSide" | "className">) {
  const [open, setOpen] = useState<Side | null>(null);
  const chip = "subhead-semibold tabular h-44 rounded-full px-16 transition-[opacity,transform] hover:opacity-80 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";

  return (
    <>
      <div className="bg-playbar fixed inset-x-12 bottom-[calc(64px+env(safe-area-inset-bottom))] z-[6] flex items-center gap-8 rounded-32 p-8 pl-20 text-white sm:bottom-24 md:hidden">
        <div className="min-w-0 flex-1">
          <p className="title tabular">{formatChance(props.price)}</p>
          <p className="footnote text-white/70">chance of Yes</p>
        </div>
        <button type="button" onClick={() => setOpen("yes")} className={cn(chip, "bg-white/10 text-accent-green")}>
          Yes {formatCents(props.price)}
        </button>
        <button type="button" onClick={() => setOpen("no")} className={cn(chip, "bg-white/10 text-soft-red")}>
          No {formatCents(1 - props.price)}
        </button>
      </div>
      <Dialog open={open !== null} onClose={() => setOpen(null)} labelledBy="sheet-title" variant="sheet">
        <div aria-hidden className="mx-auto mb-12 h-4 w-36 rounded-full bg-shading-dark" />
        <div className="mb-16 flex items-center justify-between">
          <h2 id="sheet-title" className="title">
            Place an order
          </h2>
          <button type="button" aria-label="Close" onClick={() => setOpen(null)} className="flex h-32 w-32 items-center justify-center rounded-full bg-shading transition-opacity hover:opacity-80">
            <X size={16} aria-hidden />
          </button>
        </div>
        {open && <OrderPanel {...props} initialSide={open} />}
      </Dialog>
    </>
  );
}

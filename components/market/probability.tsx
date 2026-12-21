import { DeltaChip } from "@/components/ui/delta-chip";
import { NumberTicker } from "@/components/ui/number-ticker";
import type { Flash } from "@/hooks/use-flash";

/** The one display-size number on the page: live YES chance, rolling per digit. */
export function Probability({ price, delta, flash }: { price: number; delta: number; flash: Flash }) {
  return (
    <div className="flex items-end gap-12" aria-live="off">
      <NumberTicker value={price * 100} suffix="%" className="display" />
      <div className="flex flex-col items-start gap-2 pb-4">
        <DeltaChip value={delta} flash={flash} className="-ml-8" />
        <span className="footnote text-secondary-label-aa">chance of Yes</span>
      </div>
    </div>
  );
}

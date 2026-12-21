import type { Flash } from "@/hooks/use-flash";
import { formatSignedPts } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Probability change in points, in the up/down text colour. Flashes its tint for 600ms on a live change. */
export function DeltaChip({ value, flash = null, className }: { value: number; flash?: Flash; className?: string }) {
  const dir = value > 0.0005 ? "up" : value < -0.0005 ? "down" : null;
  return (
    <span
      className={cn(
        "footnote-semibold tabular inline-flex h-24 items-center rounded-full px-8 transition-[background-color] duration-500",
        dir === "up" ? "text-up-text" : dir === "down" ? "text-down-text" : "text-secondary-label-aa",
        flash === "up" ? "bg-up-tint" : flash === "down" ? "bg-down-tint" : "bg-transparent",
        className,
      )}
    >
      <span className="sr-only">{dir === "down" ? "down " : dir === "up" ? "up " : ""}</span>
      {formatSignedPts(value)}
    </span>
  );
}

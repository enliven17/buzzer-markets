import type { Flash } from "@/hooks/use-flash";
import { formatSignedPts } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Probability change in points as a plain coloured number. Brightens briefly on a live change. */
export function DeltaChip({ value, flash = null, className }: { value: number; flash?: Flash; className?: string }) {
  const dir = value > 0.0005 ? "up" : value < -0.0005 ? "down" : null;
  return (
    <span
      className={cn(
        "footnote-semibold tabular inline-flex items-center transition-opacity duration-500",
        dir === "up" ? "text-up-text" : dir === "down" ? "text-down-text" : "text-secondary-label-aa",
        flash ? "opacity-100" : "opacity-90",
        className,
      )}
    >
      <span className="sr-only">{dir === "down" ? "down " : dir === "up" ? "up " : ""}</span>
      {formatSignedPts(value)}
    </span>
  );
}

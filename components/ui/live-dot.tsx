import { cn } from "@/lib/utils";

/** The word "live" in the down red: the game is in play. Shown as a word, never a dot. */
export function LiveDot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("footnote-semibold text-down-text", className)}>
      live
    </span>
  );
}

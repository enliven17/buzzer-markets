import { cn } from "@/lib/utils";

/** 6px red dot with a ping: the game is in play. */
export function LiveDot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-flex h-6 w-6", className)}>
      <span className="absolute inset-0 animate-ping rounded-full bg-unwrap-red opacity-70 motion-reduce:animate-none" />
      <span className="relative h-6 w-6 rounded-full bg-unwrap-red" />
    </span>
  );
}

import { LocalTime } from "@/components/ui/local-time";
import { formatSignedPts } from "@/lib/format";
import type { Pulse } from "@/lib/games";
import { cn } from "@/lib/utils";

/** "Why it moved": the AI's notes on big swings as a horizontal snap carousel, newest first. */
export function Pulses({ pulses }: { pulses: Pulse[] }) {
  const items = [...pulses].sort((a, b) => b.t - a.t);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="pulses-title" className="flex flex-col gap-12">
      <h2 id="pulses-title" className="body-semibold">
        Why it moved
      </h2>
      <ol aria-live="polite" className="-mx-16 flex snap-x snap-mandatory gap-8 overflow-x-auto px-16 pb-4 no-scrollbar sm:mx-0 sm:px-0">
        {items.map((p) => {
          const d = p.to - p.from;
          return (
            <li key={`${p.t}-${p.note}`} className="flex h-[112px] w-[240px] shrink-0 snap-start flex-col justify-between rounded-24 bg-secondary-background-dark p-16">
              <p className="subhead-semibold line-clamp-2">{p.note}</p>
              <div className="flex items-baseline justify-between">
                <span className={cn("title tabular", d >= 0 ? "text-up-text" : "text-down-text")}>{formatSignedPts(d)}</span>
                <LocalTime t={p.t} className="note-mono tabular text-secondary-label-aa" />
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

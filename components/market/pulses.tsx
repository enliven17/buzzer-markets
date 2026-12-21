import { DeltaChip } from "@/components/ui/delta-chip";
import { LocalTime } from "@/components/ui/local-time";
import type { Pulse } from "@/lib/games";

/** AI one-liners explaining big moves, newest first. */
export function Pulses({ pulses }: { pulses: Pulse[] }) {
  return (
    <section aria-labelledby="pulses-title" className="flex flex-col gap-12">
      <h2 id="pulses-title" className="title">
        Why it moved
      </h2>
      {pulses.length === 0 ? (
        <p className="subhead text-secondary-label-aa">Big swings get a one-line explanation here as they happen.</p>
      ) : (
        <ol aria-live="polite" className="flex flex-col">
          {pulses.map((p) => (
            <li key={`${p.t}-${p.note}`} className="flex items-start gap-12 border-b border-hover py-12 last:border-0">
              <LocalTime t={p.t} className="note-mono w-[64px] shrink-0 pt-2 text-secondary-label-aa" />
              <p className="subhead flex-1">{p.note}</p>
              <DeltaChip value={p.to - p.from} className="shrink-0" />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

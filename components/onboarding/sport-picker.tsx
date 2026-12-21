"use client";

import { Check } from "@phosphor-icons/react";

import { Disc } from "@/components/ui/disc";
import type { Sport, Team } from "@/lib/games";
import { SPORTS } from "@/lib/games";
import { cn } from "@/lib/utils";

const art = (a: string, b: string, abbrA: string, abbrB: string): [Team, Team] => [
  { id: abbrA, name: abbrA, abbr: abbrA, color: a, score: 0 },
  { id: abbrB, name: abbrB, abbr: abbrB, color: b, score: 0 },
];

const DISCS: Record<Sport, [Team, Team]> = {
  soccer: art("#ef0107", "#034694", "ARS", "CHE"),
  basketball: art("#552583", "#007a33", "LAL", "BOS"),
  football: art("#e31837", "#00338d", "KC", "BUF"),
  tennis: art("#c60b1e", "#009246", "ALC", "SIN"),
};

/** Selectable discs: a 2px primary ring with offset and a check badge when picked. */
export function SportPicker({ value, onChange }: { value: Sport[]; onChange: (next: Sport[]) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-x-12 gap-y-20 xs:grid-cols-4" aria-label="Sports">
      {SPORTS.map((s) => {
        const on = value.includes(s.id);
        const [home, away] = DISCS[s.id];
        return (
          <li key={s.id}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== s.id) : [...value, s.id])}
              className="group flex w-full flex-col items-center gap-8 rounded-20 transition-opacity active:opacity-60 focus-visible:outline-none"
            >
              <span
                className={cn(
                  "relative rounded-12 ring-offset-2 ring-offset-primary-background transition-shadow group-focus-visible:ring-1 group-focus-visible:ring-primary-label",
                  on && "ring-2 ring-primary-label",
                )}
              >
                <Disc home={home} away={away} className="w-[72px]" />
                {on && (
                  <span aria-hidden className="absolute -right-2 -top-2 flex h-24 w-24 items-center justify-center rounded-12 bg-button-primary text-button-label-primary shadow-sm">
                    <Check size={14} weight="bold" />
                  </span>
                )}
              </span>
              <span className="subhead-semibold">{s.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

import type { Game } from "@/lib/games";
import { cn } from "@/lib/utils";

const FILL: Record<string, string> = { W: "bg-up text-white", L: "bg-down text-white", D: "bg-shading text-secondary-label-aa" };

/** Last five results per team as filled squircles, oldest to newest. */
export function TeamForm({ game, form }: { game: Game; form: { home: string[]; away: string[] } }) {
  return (
    <section aria-labelledby="form-title" className="flex flex-col gap-12 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
      <h2 id="form-title" className="body-semibold">
        Form
      </h2>
      {(["away", "home"] as const).map((s) => (
        <div key={s} className="flex items-center justify-between gap-12">
          <span className="footnote-semibold w-48">{game[s].abbr}</span>
          <ol className="flex gap-4" aria-label={`${game[s].name} last results ${form[s].join(" ")}`}>
            {form[s].map((r, i) => (
              <li key={i} className={cn("note-mono flex h-28 w-28 items-center justify-center rounded-8", FILL[r] ?? FILL.D)}>
                {r}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}

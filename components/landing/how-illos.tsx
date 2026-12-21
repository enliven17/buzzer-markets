import { Check, SealCheck } from "@phosphor-icons/react/dist/ssr";

// Four small looping scenes for the how-it-works track. CSS keyframes in app/motion.css (.illo-*),
// paused until the parent sets [data-play].

const frame = "relative flex h-full w-full items-center justify-center overflow-hidden rounded-24 bg-primary-background";

export function IlloConnect() {
  return (
    <div className={frame}>
      <div className="illo-tap relative">
        <span className="illo-swap-a body-semibold flex h-48 items-center rounded-12 bg-button-primary px-24 text-button-label-primary">Connect</span>
        <span className="illo-swap-b note-mono absolute inset-0 flex items-center justify-center gap-8 rounded-12 bg-shading">7xKp…3fQa</span>
      </div>
    </div>
  );
}

export function IlloPass() {
  return (
    <div className={frame}>
      <div className="illo-float relative h-[58%] w-[64%] overflow-hidden rounded-20 bg-elevated p-16 text-white shadow-long">
        <span className="body-semibold">[buzzer]</span>
        <span className="footnote absolute bottom-16 left-16 text-white/60">Pass, 30 days</span>
        <span className="footnote-semibold absolute right-16 top-16 rounded-12 bg-accent-green/20 px-8 py-2 text-accent-green">Active</span>
        <span className="illo-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      </div>
    </div>
  );
}

export function IlloTrade() {
  return (
    <div className={`${frame} flex-col gap-12`}>
      <div className="flex w-[72%] gap-8">
        <span className="illo-tap body-semibold flex h-48 flex-1 items-center justify-center rounded-12 bg-up-tint text-up-text">Yes 62¢</span>
        <span className="body-semibold flex h-48 flex-1 items-center justify-center rounded-12 bg-down-tint text-down-text">No 38¢</span>
      </div>
      <span className="illo-toast footnote-semibold flex items-center gap-6 rounded-12 bg-primary-label px-12 py-8 text-primary-background">
        <Check size={14} weight="bold" aria-hidden /> Filled in the rollup, no popup
      </span>
    </div>
  );
}

export function IlloSettle() {
  const rows = ["Final score from two feeds", "Evidence sealed on chain", "Result proposed: Yes"];
  return (
    <div className={`${frame} flex-col items-stretch gap-8 px-[14%]`}>
      {rows.map((r, i) => (
        <span key={r} className="illo-check footnote flex items-center gap-8 rounded-12 bg-shading px-12 py-10" style={{ animationDelay: `${i * 0.5}s` }}>
          <Check size={14} weight="bold" aria-hidden className="text-up-text" /> {r}
        </span>
      ))}
      <span className="illo-check footnote-semibold mt-4 flex items-center justify-center gap-6 text-up-text" style={{ animationDelay: "1.5s" }}>
        <SealCheck size={18} weight="fill" aria-hidden /> Settled at $1 a share
      </span>
    </div>
  );
}

/** Marks a finished game playing back from its real play-by-play, or a late-game market ("Added time", "Overtime"). Plain text, never a capsule. */
export function ReplayChip({ label = "replay" }: { label?: string }) {
  return <span className="footnote-semibold text-secondary-label-aa">{label}</span>;
}

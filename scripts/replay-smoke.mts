// Lists replayable finished games:  npx tsx scripts/replay-smoke.mts
import { replaySources, replayGameAt } from "../agents/live/replay";
const now = Math.floor(Date.now() / 1000);
for (const r of await replaySources()) {
  const g = replayGameAt(r.base, r.timeline, now - 600, now);
  console.log(`${r.base.league.name} ${r.base.home.abbr} v ${r.base.away.abbr}: ${r.timeline.length} plays; at 10 min ${g.clock} ${g.home.score}-${g.away.score} p=${((g.live.feedHomeWin ?? 0) * 100).toFixed(1)}%`);
}

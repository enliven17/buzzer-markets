// Prints today's games with the live model price. No chain, no keys:  npx tsx scripts/live-smoke.mts
import { liveGames, candidateFor } from "../agents/live/candidates";
import { feedWinProbability } from "../agents/live/feed";
import { fairProbability } from "../agents/live/model";

const now = Math.floor(Date.now() / 1000);
const games = await liveGames();
const by = (s: string) => games.filter((g) => g.state === s).length;
console.log(`games: ${games.length} (in ${by("in")}, pre ${by("pre")}, post ${by("post")})`);
for (const g of games.filter((g) => g.state !== "post").slice(0, 14)) {
  const feed = g.state === "in" ? await feedWinProbability(g) : undefined;
  const p = fairProbability({ ...g.live, feedHomeWin: feed });
  const c = candidateFor(g, now, feed);
  console.log(
    `${g.league.name.padEnd(16)} ${g.state} ${g.clock.padEnd(10)} ${g.home.abbr} ${g.home.score}-${g.away.score} ${g.away.abbr}  p=${(p * 100).toFixed(1)}%${feed !== undefined ? ` espn=${(feed * 100).toFixed(1)}%` : ""} ${c ? "market" : "-"}`,
  );
}

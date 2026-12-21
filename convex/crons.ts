import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

// Sized for the Convex free plan (20 GB-hours of action compute a month).
// Node actions bill at 512 MB, so frequency is the main lever. Live prices in
// the app come straight from the rollup RPC, not from these jobs.
// Every job returns early when BUZZER_BACKEND_OFF=1 or its key is missing.
const crons = cronJobs();

crons.interval("tick", { minutes: 3 }, internal.tick.run, {});
crons.interval("expire API counters and nonces", { minutes: 5 }, internal.apiAgents.cleanup, {});
crons.interval("oracle and audit", { minutes: 5 }, internal.oracle.run, {});
crons.interval("creator", { minutes: 15 }, internal.creator.run, {});
crons.interval("live oracle", { minutes: 1 }, internal.live.run, {});
// V8 mutation; schedules the Node sender only when a followed game has kicked off.
crons.interval("kickoff alerts", { minutes: 1 }, internal.push.kickoffs, {});

export default crons;

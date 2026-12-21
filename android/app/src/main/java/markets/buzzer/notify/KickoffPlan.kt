package markets.buzzer.notify

import markets.buzzer.data.api.Game
import markets.buzzer.data.prefs.Session

/** A pre-game "about to start" counts as kickoff; the board can lag the real start by a few minutes. */
const val SOON_MS = 5 * 60_000L

/** Past this the game has been on too long for a kickoff alert (the worker ran late, say after Doze). */
const val LATE_MS = 30 * 60_000L

/** One kickoff worker to enqueue: [marketId] is the board's id, [start] in unix seconds. */
data class Kickoff(val marketId: String, val start: Long, val delayMs: Long)

/**
 * Followed: a picked team plays, or the league is picked and none of its teams are. Nothing picked follows
 * nothing, and replays are never followed.
 */
fun follows(g: Game, s: Session): Boolean {
    if (g.key.startsWith("replay:")) return false
    val picked = s.teams.filter { it.startsWith("${g.league}:") }
    return if (picked.isEmpty()) g.league in s.leagues
    else "${g.league}:${g.home.abbr.uppercase()}" in picked || "${g.league}:${g.away.abbr.uppercase()}" in picked
}

/**
 * Kickoff workers to enqueue for followed upcoming games. [scheduled] maps a market to the start its pending
 * worker was set for: unchanged ones are left alone, moved ones come back to be replaced.
 */
fun plan(games: List<Game>, s: Session, nowMs: Long, scheduled: Map<String, Long>, notified: Set<String>): List<Kickoff> =
    games.asSequence()
        .filter { it.state == "pre" && it.start * 1000 > nowMs && it.marketId !in notified && follows(it, s) }
        .distinctBy { it.marketId }
        .filter { scheduled[it.marketId] != it.start }
        .map { Kickoff(it.marketId, it.start, it.start * 1000 - nowMs) }
        .toList()

/** At fire time: still followed, not yet notified, and live or about to start (a postponed game is neither). */
fun shouldPost(g: Game?, s: Session, nowMs: Long, notified: Set<String>): Boolean {
    if (g == null || g.marketId in notified || !follows(g, s)) return false
    val sinceStart = nowMs - g.start * 1000
    return when (g.state) {
        "in" -> sinceStart <= LATE_MS
        "pre" -> sinceStart in -SOON_MS..LATE_MS
        else -> false
    }
}

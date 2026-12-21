package markets.buzzer.feature.onboarding

import androidx.compose.runtime.Immutable
import kotlinx.serialization.Serializable
import markets.buzzer.data.api.Team

/** A league tile: ESPN sport and slug (as on the board), the onboarding sport key, and its logo. */
data class League(val slug: String, val espnSport: String, val name: String, val sport: String, val logo: String) {
    val hasTeams get() = espnSport != "tennis"
}

private const val SOCCER = "https://a.espncdn.com/i/leaguelogos/soccer/500"

// Same leagues as the backend board (agents/live/feed.ts).
val LEAGUES = listOf(
    League("nba", "basketball", "NBA", "nba", "https://a.espncdn.com/i/teamlogos/leagues/500/nba.png"),
    League("nfl", "football", "NFL", "nfl", "https://a.espncdn.com/i/teamlogos/leagues/500/nfl.png"),
    League("eng.1", "soccer", "Premier League", "football", "$SOCCER/23.png"),
    League("esp.1", "soccer", "LaLiga", "football", "$SOCCER/15.png"),
    League("ita.1", "soccer", "Serie A", "football", "$SOCCER/12.png"),
    League("ger.1", "soccer", "Bundesliga", "football", "$SOCCER/10.png"),
    League("tur.1", "soccer", "Super Lig", "football", "$SOCCER/18.png"),
    League("uefa.champions", "soccer", "Champions League", "football", "$SOCCER/2.png"),
    League("atp", "tennis", "ATP", "tennis", "https://a.espncdn.com/combiner/i?img=/redesign/assets/img/icons/ESPN-icon-tennis.png"),
)

const val MAX_TEAMS = 3
const val STAKE = 10.0

enum class Step { Hook, Sports, Teams, Practice, Settle, Notify }

/** One point of the bundled replay: score, period, clock, home win probability and the scoring play, if any. */
@Serializable
data class ReplayPoint(val h: Int = 0, val a: Int = 0, val q: Int = 1, val c: String = "", val p: Double = 0.5, val t: String? = null)

/** A real finished NBA game (ESPN event [event]) as win-probability points; the question backs the home team. */
@Serializable
data class PracticeReplay(val event: String = "", val league: String = "NBA", val home: Team = Team(), val away: Team = Team(), val points: List<ReplayPoint> = emptyList()) {
    val question get() = "Will the ${home.name.substringAfterLast(' ')} beat the ${away.name.substringAfterLast(' ')}?"
}

enum class Phase { Pick, Playing, Result }

@Immutable
data class Practice(val phase: Phase = Phase.Pick, val side: String? = null, val entry: Double = 0.0, val index: Int = 0)

@Immutable
data class OnboardingState(
    val step: Step = Step.Hook,
    val leagues: Set<String> = emptySet(),
    /** "league:ABBR" keys, at most [MAX_TEAMS]. */
    val teams: Set<String> = emptySet(),
    val teamOptions: Map<String, List<Team>> = emptyMap(),
    val practice: Practice = Practice(),
    val notifyAvailable: Boolean = true,
    val done: Boolean = false,
)

/** The steps this user walks: Teams only when a picked league has teams, Notify only where Android asks for it. */
fun OnboardingState.steps(): List<Step> = Step.entries.filter {
    when (it) {
        Step.Teams -> LEAGUES.any { l -> l.slug in leagues && l.hasTeams }
        Step.Notify -> notifyAvailable
        else -> true
    }
}

/** Progress segments: Teams belongs to the Sports segment. */
fun OnboardingState.segments(): Int = steps().count { it != Step.Teams }
fun OnboardingState.segment(): Int = steps().filter { it != Step.Teams }.indexOf(if (step == Step.Teams) Step.Sports else step)
fun OnboardingState.isLast() = steps().last() == step

/** Moves on, or marks the flow done after the last step. Leaving Practice stops the replay where it is. */
fun OnboardingState.next(): OnboardingState {
    val s = steps()
    val i = s.indexOf(step)
    return if (i < 0 || i == s.lastIndex) copy(done = true) else copy(step = s[i + 1])
}

fun OnboardingState.back(): OnboardingState {
    val s = steps()
    val i = s.indexOf(step)
    return if (i <= 0) this else copy(step = s[i - 1])
}

/** Dropping a league also drops its teams. */
fun OnboardingState.toggleLeague(slug: String): OnboardingState =
    if (slug in leagues) copy(leagues = leagues - slug, teams = teams.filterNot { it.startsWith("$slug:") }.toSet())
    else copy(leagues = leagues + slug)

/** A fourth team is ignored until one is removed. */
fun OnboardingState.toggleTeam(key: String): OnboardingState = when {
    key in teams -> copy(teams = teams - key)
    teams.size >= MAX_TEAMS -> this
    else -> copy(teams = teams + key)
}

/** Sport keys for the picked leagues, as the Live board and Profile use them. */
fun sportsOf(leagues: Set<String>): Set<String> = LEAGUES.filter { it.slug in leagues }.map { it.sport }.toSet()

fun teamKey(league: String, team: Team) = "$league:${team.abbr.uppercase()}"

/** Buys the side at the current price of the replay. */
fun Practice.pick(side: String, replay: PracticeReplay): Practice {
    val p = replay.points.getOrNull(index)?.p ?: 0.5
    return Practice(Phase.Playing, side, entry = if (side == "yes") p else 1 - p, index = index)
}

/** One replay point forward; the last point ends the game. */
fun Practice.tick(replay: PracticeReplay): Practice {
    if (phase != Phase.Playing) return this
    val i = index + 1
    return if (i >= replay.points.lastIndex) copy(index = replay.points.lastIndex, phase = Phase.Result) else copy(index = i)
}

/** Yes wins when the home team finishes ahead. */
fun Practice.won(replay: PracticeReplay): Boolean {
    val last = replay.points.lastOrNull() ?: return false
    return (last.h > last.a) == (side == "yes")
}

/** Profit on the fake stake: shares bought at [Practice.entry] pay $1 each on a win; a loss is the stake. */
fun Practice.profit(replay: PracticeReplay): Double =
    if (won(replay) && entry > 0) STAKE / entry - STAKE else -STAKE

/** The live Yes price at the current point. */
fun Practice.yesPrice(replay: PracticeReplay): Double = replay.points.getOrNull(index)?.p ?: 0.5

/** Latest scoring play up to the current point, for the caption. */
fun Practice.caption(replay: PracticeReplay): String? =
    replay.points.take(index + 1).lastOrNull { it.t != null }?.t

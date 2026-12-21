package markets.buzzer.feature.intro

import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import markets.buzzer.LocalApp
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Team
import markets.buzzer.feature.live.sportKey

internal const val ESPN_NBA = "https://a.espncdn.com/i/teamlogos/nba/500"

/** Fallback hero pairing when no NBA market is open: Lakers at Celtics, ESPN logos and team colours. */
val MOCK_NBA: Pair<Team, Team> =
    Team(name = "Los Angeles Lakers", abbr = "LAL", logo = "$ESPN_NBA/lal.png", color = "552583") to
        Team(name = "Boston Celtics", abbr = "BOS", logo = "$ESPN_NBA/bos.png", color = "007A33")

/** Away and home team of the first NBA game on the board (live first), else [MOCK_NBA]. */
fun heroTeams(games: Collection<Game>?): Pair<Team, Team> =
    games.orEmpty().filter { sportKey(it) == "nba" && it.away.logo != null && it.home.logo != null }
        .minByOrNull { if (it.live) 0 else 1 }?.let { it.away to it.home } ?: MOCK_NBA

@Composable
fun rememberHeroTeams(): Pair<Team, Team> {
    val games by LocalApp.current.markets.games.collectAsStateWithLifecycle()
    return heroTeams(games?.values)
}

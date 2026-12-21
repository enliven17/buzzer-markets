package markets.buzzer.feature.live

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import markets.buzzer.AppContainer
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market

@Immutable
data class FeedCard(val market: Market, val game: Game?) {
    val replay get() = isReplay(market, game)

    /** Last tick change, which sets how fast the disc spins. */
    val momentum get() = market.history.takeLast(2).let { if (it.size == 2) it[1].p - it[0].p else 0.0 }
}

@Immutable
data class FeedSection(val title: String, val cards: List<FeedCard>)

@Immutable
data class LiveUi(val loading: Boolean = true, val games: List<Pair<String, Game>> = emptyList(), val sections: List<FeedSection> = emptyList())

/** Replay markets play back a finished game when nothing is live. */
fun isReplay(m: Market?, g: Game?): Boolean =
    g?.key?.startsWith("replay:") == true ||
        m?.tags?.any { it.contains("replay", ignoreCase = true) } == true ||
        m?.question?.startsWith("Replay:") == true

/** Maps a game to the sport keys picked during onboarding. */
fun sportKey(g: Game?): String? = when {
    g == null -> null
    g.sport == "soccer" -> "football"
    g.leagueName.equals("NBA", true) -> "nba"
    g.leagueName.equals("NFL", true) -> "nfl"
    g.sport == "tennis" -> "tennis"
    else -> null
}

class LiveViewModel(private val app: AppContainer) : ViewModel() {
    private val _refreshing = MutableStateFlow(false)
    val refreshing = _refreshing.asStateFlow()

    fun refresh() {
        if (_refreshing.value) return
        _refreshing.value = true
        app.markets.refresh()
        viewModelScope.launch {
            delay(900)
            _refreshing.value = false
        }
    }

    val ui: StateFlow<LiveUi> = combine(app.markets.markets, app.markets.games, app.prefs.session) { markets, games, session ->
        val board = games.orEmpty()
        val cards = markets.orEmpty().map { FeedCard(it, board[it.id]) }.sortedWith(
            compareByDescending<FeedCard> { sportKey(it.game) in session.sports }.thenBy { it.market.closeTime },
        )
        val (replays, real) = cards.partition { it.replay }
        val sections = listOf(
            FeedSection("Live now", real.filter { it.game?.live == true }),
            FeedSection("Starting soon", real.filter { it.game?.state == "pre" }),
            FeedSection("[replays]", replays),
            FeedSection("[markets]", real.filter { it.game == null || it.game.state == "post" }),
        ).filter { it.cards.isNotEmpty() }
        val strip = board.entries.map { it.key to it.value }
            .sortedWith(compareByDescending<Pair<String, Game>> { it.second.live && !it.second.key.startsWith("replay:") }.thenByDescending { it.second.live }.thenBy { it.second.start })
        LiveUi(loading = markets == null, games = strip, sections = sections)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), LiveUi())
}

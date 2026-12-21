package markets.buzzer.data

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withTimeoutOrNull
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.stateIn
import markets.buzzer.data.api.BuzzerApi
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market
import java.util.concurrent.ConcurrentHashMap

/** Shared live board and market list. Polling runs only while a screen collects. */
class MarketsRepo(private val api: BuzzerApi, scope: CoroutineScope) {
    // Games carry the internal market id; the public id comes from /market and never changes.
    private val publicIds = ConcurrentHashMap<String, String>()
    private val kick = MutableSharedFlow<Unit>(extraBufferCapacity = 1)

    /** Ends the current wait of every active poller (pull to refresh). */
    fun refresh() {
        kick.tryEmit(Unit)
    }

    val markets: StateFlow<List<Market>?> = poll(4_000) { api.markets() }.stateIn(scope, SharingStarted.WhileSubscribed(5_000), null)

    /** Games keyed by public market id. */
    val games: StateFlow<Map<String, Game>?> = poll(5_000) { resolve(api.live()) }.stateIn(scope, SharingStarted.WhileSubscribed(5_000), null)

    suspend fun market(id: String): Market = api.market(id)

    private suspend fun resolve(games: List<Game>): Map<String, Game> = games.mapNotNull { g ->
        val id = publicIds[g.marketId] ?: runCatching { api.market(g.marketId).id }.getOrNull()?.also { publicIds[g.marketId] = it }
        id?.let { it to g }
    }.toMap()

    /** Emits on success only, so a rate-limited or failed poll keeps the last value on screen. */
    private fun <T> poll(everyMs: Long, load: suspend () -> T) = flow {
        while (true) {
            runCatching { load() }.onSuccess { emit(it) }
            withTimeoutOrNull(everyMs) { kick.first() }
        }
    }
}

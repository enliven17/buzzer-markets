package markets.buzzer.feature.portfolio

import androidx.compose.runtime.Immutable
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import markets.buzzer.AppContainer
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Position
import markets.buzzer.data.api.TxRequest

@Immutable
data class Holding(val position: Position, val market: Market?) {
    val key get() = "${position.marketId}-${position.side}"
    val resolved get() = market?.state == "resolved"

    /** Exit estimate at the current price, net of borrowed funds; resolved markets pay 1 or 0 per share. */
    val value: Double
        get() {
            val m = market ?: return position.margin
            val p = when {
                resolved -> if (m.outcome == position.side) 1.0 else 0.0
                position.side == "yes" -> m.yesPrice
                else -> 1 - m.yesPrice
            }
            return (position.shares * p - position.debt - position.accrued).coerceAtLeast(0.0)
        }
}

@Immutable
data class PortfolioUi(
    val loading: Boolean = true,
    val balance: Double = 0.0,
    val realizedPnl: Double = 0.0,
    val holdings: List<Holding> = emptyList(),
    val busy: String? = null,
    val refreshing: Boolean = false,
    val error: String? = null,
)

class PortfolioViewModel(private val app: AppContainer, private val owner: String) : ViewModel() {
    private val markets = MutableStateFlow<Map<Long, Market>>(emptyMap())
    private val local = MutableStateFlow(PortfolioUi())

    val ui: StateFlow<PortfolioUi> = combine(app.accounts.readiness, markets, local) { r, ms, l ->
        val a = r?.account
        l.copy(
            loading = r == null && l.loading,
            balance = a?.balance ?: 0.0,
            realizedPnl = a?.realizedPnl ?: 0.0,
            holdings = a?.positions.orEmpty().map { Holding(it, ms[it.marketId]) },
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), PortfolioUi())

    init {
        refresh()
    }

    fun refresh() = viewModelScope.launch {
        local.update { it.copy(refreshing = true) }
        runCatching { app.accounts.refresh(owner) }
            .onSuccess { r -> loadMarkets(r.account.positions.map { it.marketId }) }
            .onFailure { e -> local.update { it.copy(error = e.message) } }
        local.update { it.copy(loading = false, refreshing = false) }
    }

    fun close(sender: ActivityResultSender, h: Holding) =
        act(sender, h, TxRequest("close", owner, marketId = h.position.marketId, side = h.position.side, fraction = 1.0, slippageBps = 100))

    fun claim(sender: ActivityResultSender, h: Holding) =
        act(sender, h, TxRequest("claim", owner, marketId = h.position.marketId))

    private fun act(sender: ActivityResultSender, h: Holding, req: TxRequest) {
        if (local.value.busy != null) return
        local.update { it.copy(busy = h.key, error = null) }
        viewModelScope.launch {
            val err = runCatching { app.trader.run(sender, req) }.exceptionOrNull()
            runCatching { app.accounts.refresh(owner) }
            local.update { it.copy(busy = null, error = err?.message) }
        }
    }

    private suspend fun loadMarkets(ids: List<Long>) {
        val missing = ids.distinct().filter { it !in markets.value }
        val loaded = missing.mapNotNull { id -> runCatching { app.markets.market(id.toString()) }.getOrNull()?.let { id to it } }
        markets.update { it + loaded }
    }
}

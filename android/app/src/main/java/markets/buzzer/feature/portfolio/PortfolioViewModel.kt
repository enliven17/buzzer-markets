package markets.buzzer.feature.portfolio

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
import markets.buzzer.data.api.TxRequest

class PortfolioViewModel(private val app: AppContainer, private val owner: String) : ViewModel() {
    private val markets = MutableStateFlow<Map<Long, Market>>(emptyMap())
    private val local = MutableStateFlow(PortfolioUi())

    val ui: StateFlow<PortfolioUi> = combine(app.accounts.readiness, markets, app.markets.games, local) { r, ms, games, l ->
        val a = r?.account
        l.copy(
            loading = r == null && l.loading,
            balance = a?.balance ?: 0.0,
            realizedPnl = a?.realizedPnl ?: 0.0,
            holdings = a?.positions.orEmpty().map { p -> ms[p.marketId].let { m -> Holding(p, m, m?.let { games?.get(it.id) }) } },
            passExpires = r?.chain?.passExpires,
            passSecs = r?.chain?.passSecs,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), PortfolioUi())

    init {
        refresh()
    }

    fun refresh() = viewModelScope.launch {
        local.update { it.copy(refreshing = true) }
        app.markets.refresh()
        runCatching { app.accounts.refresh(owner) }
            .onSuccess { r -> loadMarkets(r.account.positions.map { it.marketId }) }
            .onFailure { e -> local.update { it.copy(error = e.message) } }
        local.update { it.copy(loading = false, refreshing = false) }
        // Activity is extra detail from chain; a slow or failing RPC never blocks the balances above.
        runCatching { app.activity.recent(owner) }.onSuccess { a -> local.update { it.copy(activity = a) } }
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
            if (err == null) runCatching { app.activity.recent(owner) }.onSuccess { a -> local.update { it.copy(activity = a) } }
        }
    }

    private suspend fun loadMarkets(ids: List<Long>) {
        // Re-read every held market so prices and settlement stay current on refresh.
        val loaded = ids.distinct().mapNotNull { id -> runCatching { app.markets.market(id.toString()) }.getOrNull()?.let { id to it } }
        markets.update { it + loaded }
    }
}

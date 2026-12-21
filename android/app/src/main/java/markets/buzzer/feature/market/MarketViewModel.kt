package markets.buzzer.feature.market

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.delay
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.mapLatest
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import markets.buzzer.AppContainer
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Quote
import markets.buzzer.data.api.TxRequest

data class OrderUi(
    val side: String = "yes",
    val amount: String = "20",
    val leverage: Int = 1,
    val quote: Quote? = null,
    val quoting: Boolean = false,
    val placing: Boolean = false,
    val error: String? = null,
    val placed: String? = null,
) {
    val margin get() = amount.toDoubleOrNull() ?: 0.0
}

@OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
class MarketViewModel(private val app: AppContainer, private val owner: String, private val id: String, side: String?) : ViewModel() {

    val market: StateFlow<Market?> = flow {
        while (true) {
            runCatching { app.markets.market(id) }.onSuccess { emit(it) }
            delay(3_000)
        }
        // Start from the list copy so the shared disc and price have a target on the first frame.
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), app.markets.markets.value?.find { it.id == id })

    val game: StateFlow<Game?> = app.markets.games.map { it?.get(id) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), app.markets.games.value?.get(id))

    val balance: StateFlow<Double?> = app.accounts.readiness.map { it?.account?.balance }.stateIn(viewModelScope, SharingStarted.Eagerly, null)

    private val _order = MutableStateFlow(OrderUi(side = side ?: "yes"))
    val order = _order.asStateFlow()

    init {
        // Quotes are rate limited server side, so only ask once the inputs settle.
        _order.map { Triple(it.side, it.margin, it.leverage) }
            .distinctUntilChanged()
            .debounce(450)
            .mapLatest { (s, m, l) ->
                if (m <= 0) return@mapLatest null
                _order.update { it.copy(quoting = true) }
                runCatching { app.api.quote(id.toLong(), s, m, l.toDouble()) }
            }
            .onEach { r ->
                _order.update { o ->
                    when {
                        r == null -> o.copy(quote = null, quoting = false)
                        r.isSuccess -> o.copy(quote = r.getOrNull(), quoting = false, error = null)
                        else -> o.copy(quoting = false, error = r.exceptionOrNull()?.message)
                    }
                }
            }
            .launchIn(viewModelScope)
    }

    fun setSide(s: String) = _order.update { it.copy(side = s) }
    fun setLeverage(l: Int) = _order.update { it.copy(leverage = l) }
    fun setAmount(text: String) = _order.update { it.copy(amount = text.filter { c -> c.isDigit() || c == '.' }.take(9)) }
    fun addAmount(x: Int) = _order.update { it.copy(amount = trim(it.margin + x)) }
    fun dismissPlaced() = _order.update { it.copy(placed = null) }

    fun buy(sender: ActivityResultSender) {
        val o = _order.value
        if (o.placing || o.margin <= 0) return
        _order.update { it.copy(placing = true, error = null) }
        viewModelScope.launch {
            val res = runCatching {
                app.trader.run(sender, TxRequest("open", owner, marketId = id.toLong(), side = o.side, margin = o.margin, leverage = o.leverage.toDouble(), slippageBps = 100))
            }
            runCatching { app.accounts.refresh(owner) }
            _order.update {
                if (res.isSuccess) {
                    val q = it.quote
                    val side = o.side.replaceFirstChar(Char::uppercase)
                    val msg = if (q == null) "Your $side order is in." else "You bought ${trim(q.shares)} $side shares at ${(q.avgPrice * 100).toInt()}\u00A2."
                    it.copy(placing = false, placed = msg)
                } else it.copy(placing = false, error = res.exceptionOrNull()?.message ?: "Order failed")
            }
        }
    }

    private fun trim(x: Double) = if (x % 1.0 == 0.0) x.toLong().toString() else String.format(java.util.Locale.US, "%.2f", x)
}

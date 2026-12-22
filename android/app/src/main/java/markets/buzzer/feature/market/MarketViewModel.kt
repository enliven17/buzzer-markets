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
import kotlinx.coroutines.flow.distinctUntilChangedBy
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.mapLatest
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import markets.buzzer.AppContainer
import markets.buzzer.data.api.EspnSummary
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Trade
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Quote
import markets.buzzer.data.api.Team
import markets.buzzer.data.api.TxRequest
import kotlin.math.floor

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

    /** Leverage the market allows now, whole steps from 1x to 3x; 3x until a quote says otherwise. */
    val maxLev get() = floor(quote?.maxLeverage ?: 3.0).toInt().coerceIn(1, 3)

    /** Takes [q] and pulls the picked leverage down to its cap, so the next quote and the order match what is shown. */
    fun quoted(q: Quote?) = copy(quote = q, quoting = false, error = null).let { it.copy(leverage = leverage.coerceAtMost(it.maxLev)) }
}

private val DEPTH = listOf(10, 50, 100)

@OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
class MarketViewModel(private val app: AppContainer, private val id: String, side: String?) : ViewModel() {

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

    /** ESPN stat bars and form; refreshed every 20s while the game is live, else every 2 minutes. */
    val espn: StateFlow<EspnSummary?> = game.filterNotNull().distinctUntilChangedBy { it.key }.flatMapLatest { first ->
        flow<EspnSummary> {
            while (true) {
                val g = game.value ?: first
                runCatching { app.espn.summary(g) }.getOrNull()?.let { emit(it) }
                delay(if (g.live) 20_000 else 120_000)
            }
        }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    /** Latest trades on this market. */
    val trades: StateFlow<List<Trade>> = poll(8_000) { app.api.activity(id) }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    /** What $10, $50 and $100 on the picked side would fill at, refreshed every 30s (quotes are rate limited). */
    val depth: StateFlow<List<Pair<Int, Quote>>> = _order.map { it.side }.distinctUntilChanged().flatMapLatest { s ->
        poll(30_000) { DEPTH.mapNotNull { usd -> runCatching { app.api.quote(id.toLong(), s, usd.toDouble(), 1.0) }.getOrNull()?.let { usd to it } } }
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    /** Other games on the board, live first, with their market for the price. */
    val more: StateFlow<List<Pair<String, Game>>> = app.markets.games.map { gs ->
        gs.orEmpty().filterKeys { it != id }.toList().sortedBy { (_, g) -> if (g.live) 0 else 1 }.take(6)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private fun <T> poll(everyMs: Long, load: suspend () -> T) = flow {
        while (true) {
            runCatching { load() }.onSuccess { emit(it) }
            delay(everyMs)
        }
    }

    init {
        // The Profile default, unless the user already typed an amount.
        viewModelScope.launch { val d = app.prefs.current().defaultBet; _order.update { if (it.amount == OrderUi().amount) it.copy(amount = "$d") else it } }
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
                        r.isSuccess -> o.quoted(r.getOrNull())
                        else -> o.copy(quote = null, quoting = false, error = r.exceptionOrNull()?.message)
                    }
                }
            }
            .launchIn(viewModelScope)
    }

    fun setSide(s: String) = _order.update { it.copy(side = s) }
    fun setLeverage(l: Int) = _order.update { it.copy(leverage = l.coerceIn(1, it.maxLev)) }
    fun setAmount(text: String) = _order.update { it.copy(amount = text.filter { c -> c.isDigit() || c == '.' }.take(9)) }
    fun addAmount(x: Int) = _order.update { it.copy(amount = trim(it.margin + x)) }
    fun dismissPlaced() = _order.update { it.copy(placed = null) }

    /** The open order as a request; the wallet session fills in the owner. */
    fun request(): TxRequest = _order.value.let { o ->
        TxRequest("open", owner = "", marketId = id.toLong(), side = o.side, margin = o.margin, leverage = o.leverage.toDouble(), slippageBps = 100)
    }

    /** "Buy Yes $20 on LAL": the order the membership sheet keeps in view. */
    fun label(m: Market, g: Game?): String {
        val o = _order.value
        val side = o.side.replaceFirstChar(Char::uppercase)
        val on = yesTeam(m, g)?.abbr?.takeIf { it.isNotBlank() } ?: g?.leagueName?.takeIf { it.isNotBlank() }
        return "Buy $side $${trim(o.margin)}" + (on?.let { " on $it" } ?: "")
    }

    fun buy(sender: ActivityResultSender) {
        val o = _order.value
        if (o.placing || o.margin <= 0) return
        _order.update { it.copy(placing = true, error = null) }
        viewModelScope.launch {
            val res = runCatching { app.trader.run(sender, request()) }
            app.prefs.current().owner?.let { runCatching { app.accounts.refresh(it) } }
            if (res.isSuccess) markPlaced() else _order.update { it.copy(placing = false, error = res.exceptionOrNull()?.message ?: "Order failed") }
        }
    }

    /** Shows the confirmation for the current order, also when it was placed from the membership sheet. */
    fun markPlaced() {
        // Ticks "Place your first live bet" on the Live checklist.
        viewModelScope.launch { app.prefs.setFirstBet() }
        placedMessage()
    }

    private fun placedMessage() = _order.update {
        val q = it.quote
        val side = it.side.replaceFirstChar(Char::uppercase)
        val msg = if (q == null) "Your $side order is in." else "You bought ${trim(q.shares)} $side shares at ${(q.avgPrice * 100).toInt()}\u00A2."
        it.copy(placing = false, placed = msg)
    }

    private fun trim(x: Double) = if (x % 1.0 == 0.0) x.toLong().toString() else String.format(java.util.Locale.US, "%.2f", x)
}

/** The team the question backs ("Will X beat Y?" backs X): the one named first. */
internal fun yesTeam(m: Market, g: Game?): Team? =
    listOfNotNull(g?.away, g?.home).filter { it.name.isNotBlank() && m.question.contains(it.name, ignoreCase = true) }
        .minByOrNull { m.question.indexOf(it.name, ignoreCase = true) }

package markets.buzzer.feature.paywall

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
import markets.buzzer.data.Readiness
import markets.buzzer.data.Step
import markets.buzzer.data.wallet.WalletOps

data class SetupUi(
    val readiness: Readiness? = null,
    val owner: String? = null,
    val step: Step? = null,
    val busy: Busy? = null,
    val error: String? = null,
    val periods: Int = 1,
    val terms: markets.buzzer.data.chain.ChainState? = null,
) {
    /** Price and period, from the account when connected, else from the program config. */
    val passPrice get() = readiness?.chain?.passPrice ?: terms?.passPrice
    val passSecs get() = readiness?.chain?.passSecs ?: terms?.passSecs

    /** Connected, set up and holding a pass: a bet can go straight through. */
    val ready get() = owner != null && readiness?.complete == true
}

enum class Busy { Setup, Faucet }

/** Drives the setup chain for the membership sheet and the finish-setup card. Works before a wallet is connected. */
class SetupViewModel(private val app: AppContainer) : ViewModel() {
    private val local = MutableStateFlow(SetupUi())

    val ui: StateFlow<SetupUi> = combine(local, app.accounts.readiness, app.prefs.session, app.accounts.terms) { l, r, s, t -> l.copy(readiness = r, owner = s.owner, terms = t) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), SetupUi())

    init {
        viewModelScope.launch { runCatching { app.accounts.loadTerms() } }
    }

    fun setPeriods(p: Int) = local.update { it.copy(periods = p) }

    /** Connect, fund, set up and pay in one wallet session, then run [then] (the pending bet) in the same session. */
    fun start(sender: ActivityResultSender, then: (suspend WalletOps.() -> Unit)? = null, onDone: () -> Unit = {}) = launch(Busy.Setup, onDone) {
        app.accounts.runSetup(sender, app.prefs.current().owner, local.value.periods, onStep = { s -> local.update { it.copy(step = s) } }, then = then)
    }

    /** Buys more periods on an existing pass. */
    fun extend(sender: ActivityResultSender, onDone: () -> Unit = {}) = launch(Busy.Setup, onDone) {
        app.accounts.extend(sender, local.value.periods)
    }

    fun faucet() = launch(Busy.Faucet) { app.prefs.current().owner?.let { app.accounts.faucet(it) } }

    private fun launch(kind: Busy, onDone: () -> Unit = {}, block: suspend () -> Unit) {
        if (local.value.busy != null) return
        local.update { it.copy(busy = kind, error = null) }
        viewModelScope.launch {
            val err = runCatching { block() }.exceptionOrNull()
            local.update { it.copy(busy = null, step = null, error = err?.message?.let(::friendly)) }
            if (err == null) onDone()
        }
    }

    private fun friendly(msg: String) = when {
        "rate limited" in msg -> "Busy right now. Try again in a minute."
        "program not initialized" in msg -> "Trading is not live on this network yet."
        else -> msg
    }
}

fun periodLabel(periods: Int, passSecs: Long?): String {
    val days = (passSecs ?: 2_592_000) / 86_400
    return if (days in 27..32) (if (periods == 1) "month" else "$periods months") else "${days * periods} days"
}

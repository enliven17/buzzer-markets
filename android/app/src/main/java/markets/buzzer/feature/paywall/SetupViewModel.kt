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

data class SetupUi(
    val readiness: Readiness? = null,
    val step: Step? = null,
    val busy: Busy? = null,
    val error: String? = null,
)

enum class Busy { Setup, Faucet, Restore }

/** Drives the one-time setup chain for the paywall and the finish-setup card. */
class SetupViewModel(private val app: AppContainer, private val owner: String) : ViewModel() {
    private val local = MutableStateFlow(SetupUi())

    val ui: StateFlow<SetupUi> = combine(local, app.accounts.readiness) { l, r -> l.copy(readiness = r) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), SetupUi())

    fun start(sender: ActivityResultSender) = launch(Busy.Setup) {
        app.accounts.runSetup(sender, owner) { s -> local.update { it.copy(step = s) } }
    }

    fun faucet() = launch(Busy.Faucet) { app.accounts.faucet(owner) }

    fun restore() = launch(Busy.Restore) { app.accounts.refresh(owner) }

    private fun launch(kind: Busy, block: suspend () -> Unit) {
        if (local.value.busy != null) return
        local.update { it.copy(busy = kind, error = null) }
        viewModelScope.launch {
            val err = runCatching { block() }.exceptionOrNull()
            local.update { it.copy(busy = null, step = null, error = err?.message?.let(::friendly)) }
        }
    }

    private fun friendly(msg: String) = when {
        "rate limited" in msg -> "Busy right now. Try again in a minute."
        "program not initialized" in msg -> "Trading is not live on this network yet."
        else -> msg
    }
}

fun priceText(r: Readiness?): String {
    val price = r?.chain?.passPrice ?: return "Price set on chain"
    val secs = r.chain.passSecs ?: 0
    val days = secs / 86_400
    val period = if (days in 27..32 || days == 0L) "month" else "$days days"
    return String.format(java.util.Locale.US, "$%.2f / %s", price, period)
}

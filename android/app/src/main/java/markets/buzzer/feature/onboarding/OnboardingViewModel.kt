package markets.buzzer.feature.onboarding

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import markets.buzzer.AppContainer

data class OnboardingState(val sports: Set<String> = setOf("football", "nba"), val connecting: Boolean = false, val error: String? = null)

class OnboardingViewModel(private val app: AppContainer) : ViewModel() {
    private val _state = MutableStateFlow(OnboardingState())
    val state = _state.asStateFlow()

    init {
        viewModelScope.launch {
            app.prefs.current().sports.takeIf { it.isNotEmpty() }?.let { s -> _state.update { it.copy(sports = s) } }
        }
    }

    fun toggle(sport: String) = _state.update { s ->
        s.copy(sports = if (sport in s.sports) s.sports - sport else s.sports + sport)
    }

    /** Skips the wallet: browsing is free and the wallet is asked for at the first bet. */
    fun later() {
        viewModelScope.launch {
            app.prefs.setSports(_state.value.sports)
            app.prefs.setOnboarded()
        }
    }

    /** Saving the owner also marks onboarding done, which opens the app. */
    fun connect(sender: ActivityResultSender) {
        if (_state.value.connecting) return
        _state.update { it.copy(connecting = true, error = null) }
        viewModelScope.launch {
            runCatching {
                app.prefs.setSports(_state.value.sports)
                app.wallet.connect(sender)
            }.onFailure { e -> _state.update { it.copy(connecting = false, error = e.message ?: "Could not connect") } }
        }
    }
}

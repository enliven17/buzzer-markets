package markets.buzzer

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import markets.buzzer.feature.main.MainScreen
import markets.buzzer.feature.onboarding.OnboardingScreen
import markets.buzzer.feature.paywall.PaywallScreen
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.theme.Buzzer

sealed interface Gate {
    data object Loading : Gate
    data class Onboarding(val resume: Boolean) : Gate
    data class Paywall(val owner: String) : Gate
    data class Main(val owner: String) : Gate
}

class GateViewModel(private val app: AppContainer) : ViewModel() {
    private val checkFailed = MutableStateFlow(false)

    val gate: StateFlow<Gate> = combine(app.prefs.session, app.accounts.readiness, checkFailed) { s, r, failed ->
        when {
            s.owner == null -> Gate.Onboarding(resume = s.onboarded)
            r?.hasPass == true -> Gate.Main(s.owner)
            r != null || failed -> Gate.Paywall(s.owner)
            else -> Gate.Loading
        }
    }.stateIn(viewModelScope, SharingStarted.Eagerly, Gate.Loading)

    init {
        viewModelScope.launch {
            app.wallet.restore()
            app.prefs.session.map { it.owner }.distinctUntilChanged().collect { owner ->
                app.accounts.clear()
                checkFailed.value = false
                if (owner != null) runCatching { app.accounts.refresh(owner) }.onFailure { checkFailed.value = true }
            }
        }
    }
}

@Composable
fun BuzzerRoot() {
    val app = LocalApp.current
    val vm = viewModel { GateViewModel(app) }
    val gate by vm.gate.collectAsStateWithLifecycle()
    Box(Modifier.fillMaxSize().background(Buzzer.colors.background)) {
        when (val g = gate) {
            Gate.Loading -> Spinner(Modifier.align(Alignment.Center))
            is Gate.Onboarding -> OnboardingScreen(resume = g.resume)
            is Gate.Paywall -> PaywallScreen(owner = g.owner)
            is Gate.Main -> MainScreen(owner = g.owner)
        }
    }
}

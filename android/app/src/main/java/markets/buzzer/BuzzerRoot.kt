package markets.buzzer

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import markets.buzzer.feature.intro.IntroScreen
import markets.buzzer.feature.main.MainScreen
import markets.buzzer.feature.onboarding.OnboardingScreen
import markets.buzzer.feature.paywall.PaywallScreen
import markets.buzzer.ui.components.LocalRootScope
import markets.buzzer.ui.components.LocalSharedScope
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

sealed interface Gate {
    data object Intro : Gate
    data object Loading : Gate
    data class Onboarding(val resume: Boolean) : Gate
    data class Paywall(val owner: String) : Gate
    data class Main(val owner: String) : Gate
}

class GateViewModel(private val app: AppContainer) : ViewModel() {
    private val checkFailed = MutableStateFlow(false)

    val gate: StateFlow<Gate> = combine(app.prefs.session, app.accounts.readiness, checkFailed, app.paywallHold) { s, r, failed, hold ->
        when {
            s.owner == null -> Gate.Onboarding(resume = s.onboarded)
            r?.hasPass == true && !hold -> Gate.Main(s.owner)
            r != null || failed -> Gate.Paywall(s.owner)
            else -> Gate.Loading
        }
    }.stateIn(viewModelScope, SharingStarted.Eagerly, Gate.Loading)

    /** Featured price for the intro ticker; collecting also warms the market poll. */
    val featured: StateFlow<Double?> = app.markets.markets.map { it?.firstOrNull()?.yesPrice }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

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

// Any valid address works for read-only preview; account reads just come back empty.
private const val PREVIEW_OWNER = "11111111111111111111111111111111"

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun BuzzerRoot() {
    val app = LocalApp.current
    val motion = LocalMotion.current
    val vm = viewModel { GateViewModel(app) }
    val gate by vm.gate.collectAsStateWithLifecycle()
    val featured by vm.featured.collectAsStateWithLifecycle()
    var intro by remember { mutableStateOf(!app.introPlayed && !motion.reduced) }
    val preview = LocalPreview.current
    val screen = when {
        intro -> Gate.Intro
        preview == "paywall" -> Gate.Paywall(PREVIEW_OWNER)
        preview != null -> Gate.Main(PREVIEW_OWNER)
        else -> gate
    }

    if (preview != null) LaunchedEffect(Unit) { runCatching { app.accounts.refresh(PREVIEW_OWNER) } }

    SharedTransitionLayout(Modifier.fillMaxSize().background(Buzzer.colors.background)) {
        CompositionLocalProvider(LocalSharedScope provides this) {
            AnimatedContent(
                targetState = screen,
                contentKey = { it::class },
                transitionSpec = { fadeIn(tween(motion.ms(450), delayMillis = motion.ms(80))) togetherWith fadeOut(tween(motion.ms(300))) },
                label = "gate",
            ) { s ->
                CompositionLocalProvider(LocalRootScope provides this) {
                    Box(Modifier.fillMaxSize()) {
                        when (s) {
                            Gate.Intro -> IntroScreen(featured, ready = preview != null || gate != Gate.Loading) {
                                app.introPlayed = true
                                intro = false
                            }
                            Gate.Loading -> Spinner(Modifier.align(Alignment.Center))
                            is Gate.Onboarding -> OnboardingScreen(resume = s.resume)
                            is Gate.Paywall -> PaywallScreen(owner = s.owner)
                            is Gate.Main -> MainScreen(owner = s.owner)
                        }
                    }
                }
            }
        }
    }
}

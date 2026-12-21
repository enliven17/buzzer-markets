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
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import markets.buzzer.feature.intro.IntroScreen
import markets.buzzer.feature.main.MainScreen
import markets.buzzer.feature.onboarding.OnboardingScreen
import markets.buzzer.ui.components.LocalRootScope
import markets.buzzer.ui.components.LocalSharedScope
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

sealed interface Gate {
    data object Intro : Gate
    data object Loading : Gate
    data object Onboarding : Gate
    /** Browsing needs no wallet; [owner] is null until the user connects at their first bet. */
    data class Main(val owner: String?) : Gate
}

class GateViewModel(private val app: AppContainer) : ViewModel() {
    // No payment gate: onboarding teaches, then the app opens. The pass is asked for at the first bet.
    val gate: StateFlow<Gate> = app.prefs.session.map { s -> if (!s.replayIntro && (s.onboarded || s.owner != null)) Gate.Main(s.owner) else Gate.Onboarding }
        .stateIn(viewModelScope, SharingStarted.Eagerly, Gate.Loading)

    /** Collected during the intro only to warm the market poll before Live opens. */
    val featured: StateFlow<Double?> = app.markets.markets.map { it?.firstOrNull()?.yesPrice }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)

    init {
        viewModelScope.launch {
            app.wallet.restore()
            app.prefs.session.map { it.owner }.distinctUntilChanged().collect { owner ->
                app.accounts.clear()
                if (owner != null) runCatching { app.accounts.refresh(owner) }
            }
        }
    }
}

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun BuzzerRoot() {
    val app = LocalApp.current
    val motion = LocalMotion.current
    val vm = viewModel { GateViewModel(app) }
    val gate by vm.gate.collectAsStateWithLifecycle()
    vm.featured.collectAsStateWithLifecycle()
    var intro by remember { mutableStateOf(!app.introPlayed && !motion.reduced) }
    val preview = LocalPreview.current
    val screen = when {
        intro -> Gate.Intro
        preview == "onboarding" -> Gate.Onboarding
        preview != null -> Gate.Main(null)
        else -> gate
    }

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
                            Gate.Intro -> IntroScreen(ready = preview != null || gate != Gate.Loading) {
                                app.introPlayed = true
                                intro = false
                            }
                            Gate.Loading -> Spinner(Modifier.align(Alignment.Center))
                            Gate.Onboarding -> OnboardingScreen()
                            is Gate.Main -> MainScreen(owner = s.owner)
                        }
                    }
                }
            }
        }
    }
}

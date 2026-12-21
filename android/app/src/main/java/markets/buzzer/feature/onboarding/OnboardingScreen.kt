package markets.buzzer.feature.onboarding

import android.Manifest
import android.os.Build
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import markets.buzzer.LocalApp
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

private val NOTIFY_AVAILABLE = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU

/** "Do, don't show": hook, sports, a practice trade, settlement, alerts, then Live. Every step can be skipped. */
@Composable
fun OnboardingScreen() {
    val app = LocalApp.current
    val vm = viewModel { OnboardingViewModel(app, NOTIFY_AVAILABLE) }
    val state by vm.state.collectAsStateWithLifecycle()
    val motion = LocalMotion.current
    // Either answer finishes: the alerts are a benefit, never a gate.
    val notify = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { vm.next() }
    BackHandler(enabled = state.step != state.steps().first()) { vm.back() }

    Column(Modifier.fillMaxSize().systemBarsPadding()) {
        Header("[buzzer]") { GhostButton("Skip", vm::next) }
        Progress(state.segments(), state.segment(), Modifier.padding(horizontal = 24.dp))
        AnimatedContent(
            targetState = state.step,
            modifier = Modifier.weight(1f).fillMaxWidth(),
            transitionSpec = {
                val forward = targetState.ordinal > initialState.ordinal
                if (motion.reduced) fadeIn(tween(0)) togetherWith fadeOut(tween(0))
                else (fadeIn(tween(motion.ms(320))) + slideInHorizontally(spring(dampingRatio = 1f, stiffness = 420f)) { (if (forward) it else -it) / 6 }) togetherWith
                    (fadeOut(tween(motion.ms(200))) + slideOutHorizontally(spring(dampingRatio = 1f, stiffness = 420f)) { (if (forward) -it else it) / 6 })
            },
            label = "step",
        ) { step ->
            // The last step's disc carries the shared key that lands in the Live checklist.
            val last = state.isLast() && step == state.step
            Box(Modifier.fillMaxSize().padding(horizontal = 24.dp), Alignment.Center) {
                when (step) {
                    Step.Hook -> HookPage(vm.replay)
                    Step.Sports -> SportsPage(state.leagues, vm::toggleLeague)
                    Step.Teams -> TeamsPage(state, vm::toggleTeam)
                    Step.Practice -> PracticePage(state.practice, vm.replay, vm::pick, vm::retry)
                    Step.Settle -> SettlePage(vm.replay, hero = last)
                    Step.Notify -> NotifyPage(vm.replay, hero = last)
                }
            }
        }
        Box(Modifier.fillMaxWidth().height(86.dp).padding(horizontal = 24.dp, vertical = 16.dp), Alignment.Center) {
            val button = Modifier.widthIn(max = 342.dp).fillMaxWidth()
            when {
                state.step == Step.Hook -> Unit
                state.step == Step.Practice && state.practice.phase != Phase.Result -> Unit
                state.step == Step.Notify -> PrimaryButton("Turn on alerts", { notify.launch(Manifest.permission.POST_NOTIFICATIONS) }, button)
                state.isLast() -> PrimaryButton("Go to Live", vm::next, button)
                else -> PrimaryButton("Continue", vm::next, button)
            }
        }
    }
}

/** One squircle segment per step; the done and current ones fill. */
@Composable
private fun Progress(count: Int, current: Int, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        repeat(count) { i ->
            val fill by animateColorAsState(if (i <= current) c.label else c.shadingDark, spring(stiffness = 400f), label = "seg")
            Box(Modifier.weight(1f).height(6.dp).clip(RoundedCornerShape(3.dp)).background(fill))
        }
    }
}

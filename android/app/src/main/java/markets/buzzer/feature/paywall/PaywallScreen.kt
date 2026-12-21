package markets.buzzer.feature.paywall

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.spring
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.style.TextAlign
import markets.buzzer.ui.components.pressable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import markets.buzzer.LocalApp
import markets.buzzer.LocalPreview
import markets.buzzer.LocalSender
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.staggerIn
import markets.buzzer.ui.theme.Buzzer

private val FEATURES = listOf(Illo.Live to "Live games", Illo.Fast to "Instant fills", Illo.Leverage to "3x leverage")
private val PLANS = listOf(1, 3, 6)
private const val PREVIEW_WALLET = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
private val Squircle = RoundedCornerShape(24.dp)
private fun <T> bouncy() = spring<T>(dampingRatio = 0.8f, stiffness = 380f)

@Composable
fun PaywallScreen(owner: String) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = owner) { SetupViewModel(app, owner) }
    val ui by vm.ui.collectAsStateWithLifecycle()
    val haptics = LocalHapticFeedback.current
    val t = Buzzer.type
    val r = ui.readiness
    // Debug-only `--es preview pass`: shows the active back with a sample address and 19 days left.
    val previewPass = LocalPreview.current == "pass"
    val active = r?.hasPass == true || previewPass
    val price = r?.chain?.passPrice
    val seen = remember { mutableSetOf<Any>() }

    // Celebrate only the change from inactive to active, not a pass that was already there.
    val wasActive = remember { booleanArrayOf(active) }
    var celebrate by remember { mutableStateOf(false) }
    LaunchedEffect(active) {
        if (active && !wasActive[0]) {
            haptics.performHapticFeedback(HapticFeedbackType.Confirm)
            celebrate = true
        }
        wasActive[0] = active
    }

    Column(Modifier.fillMaxSize().systemBarsPadding()) {
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()), horizontalAlignment = Alignment.CenterHorizontally) {
            Header("[buzzer]")
            Box(Modifier.fillMaxWidth().backdrop().padding(horizontal = 20.dp, vertical = 18.dp)) {
                PassCard(
                    owner = if (previewPass) PREVIEW_WALLET else owner,
                    price = price?.times(ui.periods),
                    period = periodLabel(ui.periods, r?.chain?.passSecs),
                    active = active,
                    expires = if (previewPass) System.currentTimeMillis() / 1000 + 19 * 86_400 else r?.chain?.passExpires,
                    passSecs = r?.chain?.passSecs,
                    pending = ui.busy == Busy.Setup && !active,
                )
                ParticleBurst(trigger = celebrate, modifier = Modifier.matchParentSize())
            }
            Column(Modifier.padding(horizontal = 24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                AnimatedContent(
                    targetState = active,
                    transitionSpec = { (fadeIn(bouncy()) + slideInVertically(bouncy()) { it / 3 }) togetherWith (fadeOut(bouncy()) + slideOutVertically(bouncy()) { -it / 3 }) },
                    label = "headline",
                ) { on -> Txt(if (on) "You are in" else "Trade every live game", t.superTitle, align = TextAlign.Center) }
                Spacer(Modifier.height(18.dp))
                AnimatedVisibility(!active, enter = fadeIn(bouncy()) + expandVertically(bouncy()), exit = fadeOut(bouncy()) + shrinkVertically(bouncy())) {
                    PlanTiles(ui.periods, r?.chain?.passSecs, vm::setPeriods)
                }
                AnimatedVisibility(active || ui.busy == Busy.Setup, enter = fadeIn(bouncy()) + expandVertically(bouncy()), exit = fadeOut(bouncy()) + shrinkVertically(bouncy())) {
                    SetupSteps(r, ui.step, Modifier.padding(bottom = 24.dp))
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    FEATURES.forEachIndexed { i, (illo, label) ->
                        Column(
                            Modifier.weight(1f).staggerIn("benefit-$i", i + 2, seen).background(Buzzer.colors.shading, Squircle).padding(vertical = 18.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            BenefitIllustration(illo)
                            Txt(label, t.footnoteMedium, color = Buzzer.colors.secondaryLabel, maxLines = 1)
                        }
                    }
                }
                Spacer(Modifier.height(24.dp))
            }
        }
        Actions(ui, active, onStart = { vm.start(sender) }, onFaucet = vm::faucet, onRestore = vm::restore, onEnter = vm::enter)
    }
}

/** Three squircle tiles (1, 3, 6 periods); the pass card above rolls to the total. */
@Composable
private fun PlanTiles(periods: Int, passSecs: Long?, onPick: (Int) -> Unit) {
    val c = Buzzer.colors
    val haptics = LocalHapticFeedback.current
    Column(Modifier.padding(bottom = 14.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            PLANS.forEach { p ->
                val on = p == periods
                val fill by animateColorAsState(if (on) c.label else c.shading, bouncy(), label = "tile")
                val ink by animateColorAsState(if (on) c.background else c.label, bouncy(), label = "ink")
                val lift by animateFloatAsState(if (on) 1.04f else 1f, spring(dampingRatio = 0.5f, stiffness = 400f), label = "lift")
                Column(
                    Modifier.weight(1f).aspectRatio(1f)
                        .graphicsLayer { scaleX = lift; scaleY = lift }
                        .background(fill, Squircle)
                        .pressable { haptics.performHapticFeedback(HapticFeedbackType.SegmentTick); onPick(p) },
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Txt("$p", Buzzer.type.display, color = ink)
                    Txt(periodLabel(p, passSecs).substringAfter(' '), Buzzer.type.footnoteMedium, color = ink.copy(alpha = 0.7f))
                }
            }
        }
    }
}

@Composable
private fun Actions(ui: SetupUi, active: Boolean, onStart: () -> Unit, onFaucet: () -> Unit, onRestore: () -> Unit, onEnter: () -> Unit) {
    Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        AnimatedVisibility(!ui.error.isNullOrBlank(), enter = fadeIn(bouncy()) + expandVertically(bouncy()), exit = fadeOut(bouncy()) + shrinkVertically(bouncy())) {
            ErrorLine(ui.error)
        }
        AnimatedContent(
            targetState = active && ui.busy == null,
            transitionSpec = { (fadeIn(bouncy()) + scaleIn(bouncy(), 0.92f)) togetherWith (fadeOut(bouncy()) + scaleOut(bouncy(), 0.92f)) },
            label = "cta",
        ) { ready ->
            if (ready) {
                PrimaryButton("Enter app", onEnter, Modifier.fillMaxWidth())
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    PrimaryButton(if (active) "Finishing setup" else "Start membership", onStart, Modifier.fillMaxWidth(), loading = ui.busy == Busy.Setup, enabled = ui.busy == null)
                    Row {
                        GhostButton(if (ui.busy == Busy.Faucet) "Sending funds" else "Get test funds", onFaucet, Modifier.weight(1f), enabled = ui.busy == null)
                        GhostButton(if (ui.busy == Busy.Restore) "Checking" else "Restore", onRestore, Modifier.weight(1f), enabled = ui.busy == null)
                    }
                }
            }
        }
    }
}

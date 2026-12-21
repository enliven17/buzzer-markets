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
import androidx.compose.foundation.layout.Arrangement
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
import markets.buzzer.LocalSender
import markets.buzzer.ui.components.Chip
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.SecondaryButton
import markets.buzzer.ui.components.Segmented
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.staggerIn
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer

private val FEATURES = listOf(
    Triple(Illo.Live, "Every live game", "Markets open on in-play games across football, NBA, NFL and tennis."),
    Triple(Illo.Fast, "Millisecond fills", "Orders settle in a fast lane, so prices keep pace with the play."),
    Triple(Illo.Leverage, "Up to 3x leverage", "Size your call on either side, with the payout shown before you buy."),
)
private val PLANS = listOf(1, 3, 6)
private fun <T> bouncy() = spring<T>(dampingRatio = 0.8f, stiffness = 380f)

@Composable
fun PaywallScreen(owner: String) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = owner) { SetupViewModel(app, owner) }
    val ui by vm.ui.collectAsStateWithLifecycle()
    val haptics = LocalHapticFeedback.current
    val c = Buzzer.colors
    val t = Buzzer.type
    val r = ui.readiness
    val active = r?.hasPass == true
    val period = periodLabel(ui.periods, r?.chain?.passSecs)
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
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState())) {
            Header("[buzzer]", hero = true)
            Box(Modifier.fillMaxWidth().backdrop().padding(horizontal = 24.dp, vertical = 12.dp)) {
                PassCard(
                    owner = owner,
                    price = r?.chain?.passPrice?.times(ui.periods),
                    period = period,
                    active = active,
                    expires = r?.chain?.passExpires,
                    pending = ui.busy == Busy.Setup && !active,
                )
                ParticleBurst(trigger = celebrate, modifier = Modifier.matchParentSize())
            }
            Column(Modifier.padding(horizontal = 24.dp)) {
                Spacer(Modifier.height(20.dp))
                AnimatedContent(
                    targetState = active,
                    transitionSpec = { (fadeIn(bouncy()) + slideInVertically(bouncy()) { it / 3 }) togetherWith (fadeOut(bouncy()) + slideOutVertically(bouncy()) { -it / 3 }) },
                    label = "headline",
                ) { on ->
                    Column {
                        Txt(if (on) "You are in" else "Trade every live game", t.superTitle)
                        Spacer(Modifier.height(8.dp))
                        Txt(
                            if (on) "Your [membership] is active. Finish the last setup steps and enter the app." else "Our [membership] unlocks live trading on every market. It runs by the period, with no card on file.",
                            t.body,
                            color = c.secondaryLabel,
                        )
                    }
                }
                AnimatedVisibility(!active, enter = fadeIn(bouncy()) + expandVertically(bouncy()), exit = fadeOut(bouncy()) + shrinkVertically(bouncy())) {
                    PlanPicker(ui.periods, r?.chain?.passPrice, r?.chain?.passSecs, vm::setPeriods)
                }
                Spacer(Modifier.height(28.dp))
                Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
                    FEATURES.forEachIndexed { i, (illo, title, body) ->
                        Row(Modifier.staggerIn("benefit-$i", i + 2, seen), horizontalArrangement = Arrangement.spacedBy(20.dp), verticalAlignment = Alignment.CenterVertically) {
                            BenefitIllustration(illo)
                            Column {
                                Txt(title, t.bodyMedium)
                                Txt(body, t.footnote, color = c.secondaryLabel)
                            }
                        }
                    }
                }
                Spacer(Modifier.height(32.dp))
                Txt("Set up trading", t.title)
                Txt("One time. Each step asks your wallet to approve.", t.subhead, color = c.secondaryLabel)
                Spacer(Modifier.height(16.dp))
                SetupSteps(r, ui.step)
                r?.let { Txt("Wallet ${usd(it.chain.walletUsd)} · Trading balance ${usd(it.account.balance)}", t.footnote, Modifier.padding(top = 12.dp), color = c.secondaryLabel) }
                Spacer(Modifier.height(24.dp))
            }
        }
        Actions(ui, active, onStart = { vm.start(sender) }, onFaucet = vm::faucet, onRestore = vm::restore, onEnter = vm::enter)
    }
}

@Composable
private fun PlanPicker(periods: Int, price: Double?, passSecs: Long?, onPick: (Int) -> Unit) {
    val c = Buzzer.colors
    Column(Modifier.padding(top = 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Segmented(PLANS, periods, { periodLabel(it, passSecs).replaceFirstChar(Char::uppercase) }, onPick, Modifier.fillMaxWidth())
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            val total = (price ?: 0.0) * periods
            RollingText(if (price != null) usd(total) else "-", total, Buzzer.type.largeTitle)
            Txt("for ${if (periods == 1) "1 " else ""}${periodLabel(periods, passSecs)}", Buzzer.type.subhead, Modifier.weight(1f), color = c.secondaryLabel)
            // On-chain pricing is linear, so the saving is in renewals, not dollars.
            AnimatedVisibility(periods > 1, enter = scaleIn(bouncy()) + fadeIn(bouncy()), exit = scaleOut(bouncy()) + fadeOut(bouncy())) {
                Chip("${periods - 1} fewer renewals", c.upTint, c.upText)
            }
        }
    }
}

@Composable
private fun Actions(ui: SetupUi, active: Boolean, onStart: () -> Unit, onFaucet: () -> Unit, onRestore: () -> Unit, onEnter: () -> Unit) {
    Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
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
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    PrimaryButton(if (active) "Finishing setup" else "Start membership", onStart, Modifier.fillMaxWidth(), loading = ui.busy == Busy.Setup, enabled = ui.busy == null)
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        SecondaryButton("Get test funds", onFaucet, Modifier.weight(1f), loading = ui.busy == Busy.Faucet, enabled = ui.busy == null, large = false)
                        GhostButton(if (ui.busy == Busy.Restore) "Checking" else "Restore", onRestore, Modifier.weight(1f), enabled = ui.busy == null)
                    }
                }
            }
        }
    }
}

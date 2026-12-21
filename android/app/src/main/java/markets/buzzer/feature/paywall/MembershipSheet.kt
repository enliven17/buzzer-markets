package markets.buzzer.feature.paywall

import markets.buzzer.data.passDiscountPct
import markets.buzzer.data.passTotal
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.data.wallet.WalletOps
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.theme.Buzzer

/** A bet waiting on membership: shown at the top of the sheet and placed in the same wallet session. */
class PendingOrder(val label: String, val place: suspend WalletOps.() -> Unit)

private val PLANS = listOf(1, 3, 6)
private val Squircle = RoundedCornerShape(24.dp)
private fun <T> bouncy() = spring<T>(dampingRatio = 0.8f, stiffness = 380f)

/**
 * Membership at the moment it is needed. With an [order], everything from connecting the wallet to placing that bet
 * runs in one wallet session and [onPlaced] fires once it lands. Without one (from Profile) it buys or extends the pass.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MembershipSheet(order: PendingOrder?, onDismiss: () -> Unit, onPlaced: () -> Unit = {}) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = "membership") { SetupViewModel(app) }
    val ui by vm.ui.collectAsStateWithLifecycle()
    val haptics = LocalHapticFeedback.current
    val c = Buzzer.colors
    val t = Buzzer.type
    val r = ui.readiness
    val active = r?.hasPass == true
    val price = ui.passPrice
    val busy = ui.busy == Busy.Setup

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

    ModalBottomSheet(
        onDismissRequest = { if (!busy) onDismiss() },
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp),
        containerColor = c.background,
        tonalElevation = 0.dp,
        dragHandle = { Spacer(Modifier.height(12.dp)) },
    ) {
        Column(
            Modifier.fillMaxWidth().animateContentSize(bouncy()).navigationBarsPadding().padding(bottom = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            order?.let {
                Box(Modifier.padding(horizontal = 24.dp).fillMaxWidth().background(c.shading, RoundedCornerShape(16.dp)).padding(16.dp), Alignment.Center) {
                    Txt(it.label, t.bodyMedium, maxLines = 1)
                }
            }
            Box(Modifier.fillMaxWidth().backdrop().padding(horizontal = 20.dp, vertical = 16.dp)) {
                PassCard(
                    owner = ui.owner.orEmpty(),
                    price = price?.let { passTotal(it, ui.periods) },
                    period = periodLabel(ui.periods, ui.passSecs),
                    active = active,
                    expires = r?.chain?.passExpires,
                    passSecs = ui.passSecs,
                    pending = busy && !active,
                )
                ParticleBurst(trigger = celebrate, modifier = Modifier.matchParentSize())
            }
            Column(Modifier.padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                // Plans only outside a bet: at bet time the default period keeps the sheet to one decision.
                AnimatedVisibility(order == null, enter = fadeIn(bouncy()) + expandVertically(bouncy()), exit = fadeOut(bouncy()) + shrinkVertically(bouncy())) {
                    PlanTiles(ui.periods, ui.passSecs, vm::setPeriods)
                }
                if (!ui.ready || busy) SetupSteps(r.takeIf { ui.owner != null }, ui.step)
                ErrorLine(ui.error)
                val label = when {
                    order != null && ui.ready -> "Place bet"
                    order != null -> "Join and place bet"
                    active && ui.ready -> "Extend membership"
                    else -> "Start membership"
                }
                PrimaryButton(label, onClick = {
                    when {
                        order != null -> vm.start(sender, then = order.place, onDone = onPlaced)
                        active && ui.ready -> vm.extend(sender)
                        else -> vm.start(sender)
                    }
                }, Modifier.fillMaxWidth(), loading = busy, enabled = ui.busy == null)
            }
        }
    }
}

/** Three squircle tiles (1, 3, 6 periods); the pass card above rolls to the total. */
@Composable
private fun PlanTiles(periods: Int, passSecs: Long?, onPick: (Int) -> Unit) {
    val c = Buzzer.colors
    val haptics = LocalHapticFeedback.current
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        PLANS.forEach { p ->
            val on = p == periods
            val fill by animateColorAsState(if (on) c.label else c.shading, bouncy(), label = "tile")
            val ink by animateColorAsState(if (on) c.background else c.label, bouncy(), label = "ink")
            val lift by animateFloatAsState(if (on) 1.04f else 1f, spring(dampingRatio = 0.5f, stiffness = 400f), label = "lift")
            Column(
                Modifier.weight(1f).aspectRatio(1.15f)
                    .graphicsLayer { scaleX = lift; scaleY = lift }
                    .background(fill, Squircle)
                    .pressable { haptics.performHapticFeedback(HapticFeedbackType.SegmentTick); onPick(p) },
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Txt("$p", Buzzer.type.superTitle, color = ink)
                Txt(periodLabel(p, passSecs).substringAfter(' '), Buzzer.type.footnoteMedium, color = ink.copy(alpha = 0.7f))
                if (passDiscountPct(p) > 0) Txt("-${passDiscountPct(p)}%", Buzzer.type.footnoteMedium, color = if (on) ink else c.up)
            }
        }
    }
}

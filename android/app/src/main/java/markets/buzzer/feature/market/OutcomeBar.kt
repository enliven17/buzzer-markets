package markets.buzzer.feature.market

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.expandHorizontally
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkHorizontally
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.IntSize
import markets.buzzer.ui.theme.LocalMotion
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.cents
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.BuzzerTheme

private val Surface = Color(0xFF1F1F1F)
private val Raised = Color(0xFF262626)
private val AMOUNTS = listOf(5, 10, 20, 50)

/** Names for the two outcomes: the backed team for Yes; the other team (or "or draw" in football) for No. */
internal fun outcomeNames(m: Market, g: Game?): Pair<String, String> {
    val yes = yesTeam(m, g) ?: return "Yes" to "No"
    val other = listOfNotNull(g?.away, g?.home).firstOrNull { it != yes }
    val no = other?.let { if (g?.sport == "soccer") "${it.abbr} or draw" else it.name } ?: "Not ${yes.abbr}"
    return yes.name.ifBlank { yes.abbr } to no
}

/**
 * Null while the market takes orders; otherwise the result row text. Resolved: "Final, Green Bay Packers won" (the score
 * decides when the game is in, else the market outcome). Game over or market closed but not yet resolved: "Settling".
 */
internal fun closedStatus(m: Market, g: Game?): String? {
    if (m.state == "open" && g?.state != "post") return null
    if (m.state != "resolved") return "Settling"
    val winner = g?.takeIf { it.state == "post" }?.let { game ->
        when {
            game.away.score > game.home.score -> game.away
            game.home.score > game.away.score -> game.home
            else -> null
        }
    }
    val name = winner?.name?.ifBlank { winner.abbr }
        ?: if (g?.state == "post") return "Final, draw"
        else outcomeNames(m, g).let { (yes, no) -> if (m.outcome == "yes") yes else no }
    return "Final, $name won"
}

/**
 * The outcome selector, a solid surface edge to edge above the navigation bar. Collapsed it is one slim row: the Yes and
 * No prices and the picked amount. Tapping a side or dragging up expands it to the amounts, the buy button and what it
 * pays; dragging down collapses it (the screen also collapses it on back, outside taps and a placed bet). Dark in both
 * themes.
 */
@Composable
fun OutcomeBar(
    m: Market, g: Game?, order: OrderUi, enabled: Boolean, expanded: Boolean, onExpand: (Boolean) -> Unit,
    onSide: (String) -> Unit, onAmount: (Int) -> Unit, onCustom: () -> Unit, onBuy: () -> Unit, modifier: Modifier = Modifier,
) = BuzzerTheme(dark = true) {
    val c = Buzzer.colors
    val motion = LocalMotion.current
    val (yesName, noName) = outcomeNames(m, g)
    val side = if (order.side == "yes") "Yes" else "No"
    val closed = closedStatus(m, g)
    val open = expanded && closed == null
    val threshold = with(LocalDensity.current) { 24.dp.toPx() }
    var drag by remember { mutableFloatStateOf(0f) }
    val drags = rememberDraggableState { d ->
        drag += d
        if (drag < -threshold && !expanded) onExpand(true)
        if (drag > threshold && expanded) onExpand(false)
    }
    val springy = if (motion.reduced) snap<IntSize>() else spring<IntSize>(dampingRatio = 0.85f, stiffness = 420f)
    Column(
        modifier.fillMaxWidth().clip(RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp)).background(Surface)
            .draggable(drags, Orientation.Vertical, enabled = closed == null, onDragStarted = { drag = 0f })
            .navigationBarsPadding().padding(horizontal = 16.dp, vertical = 10.dp),
    ) {
        // A finished game takes no orders: the bar shows the result instead of the selector.
        if (closed != null) {
            Txt(closed, Buzzer.type.bodyMedium, Modifier.padding(vertical = 14.dp), maxLines = 1)
            return@Column
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutcomeTile("Yes", yesName, m.yesPrice, c.upText, order.side == "yes", open, enabled, Modifier.weight(1f)) { onSide("yes") }
            OutcomeTile("No", noName, 1 - m.yesPrice, c.downText, order.side == "no", open, enabled, Modifier.weight(1f)) { onSide("no") }
            AnimatedVisibility(!open, enter = fadeIn() + expandHorizontally(springy), exit = fadeOut() + shrinkHorizontally(springy)) {
                Txt(usd(order.margin).removeSuffix(".00"), Buzzer.type.subheadMedium, Modifier.padding(horizontal = 6.dp), color = c.secondaryLabel, maxLines = 1)
            }
        }
        AnimatedVisibility(open, enter = fadeIn() + expandVertically(springy), exit = fadeOut() + shrinkVertically(springy)) {
            Column(Modifier.padding(top = 10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Raised).padding(3.dp), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                    val custom = order.margin > 0 && AMOUNTS.none { it.toDouble() == order.margin }
                    AMOUNTS.forEach { a -> Segment("$$a", order.margin == a.toDouble(), Modifier.weight(1f)) { onAmount(a) } }
                    // Custom amounts and leverage live in the full order sheet.
                    Segment(if (custom) usd(order.margin).removeSuffix(".00") else "Custom", custom, Modifier.weight(1.4f), onCustom)
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    PrimaryButton("Buy $side ${usd(order.margin).removeSuffix(".00")}", onBuy, Modifier.weight(1f), enabled = enabled && order.margin > 0, loading = order.placing)
                    order.quote?.takeIf { !order.quoting }?.let { Txt("Pays ${usd(it.payoutIfWin).removeSuffix(".00")}", Buzzer.type.subheadMedium, color = c.secondaryLabel, maxLines = 1) }
                }
            }
        }
    }
}

@Composable
private fun Segment(text: String, on: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val c = Buzzer.colors
    Box(
        modifier.height(36.dp).clip(RoundedCornerShape(11.dp)).background(if (on) Surface else Color.Transparent).pressable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) { Txt(text, Buzzer.type.subheadMedium, color = if (on) c.label else c.secondaryLabel, maxLines = 1) }
}

/** A side and its price. 48dp when the bar is collapsed; 72dp with the outcome name once expanded. */
@Composable
private fun OutcomeTile(label: String, name: String, price: Double, ink: Color, selected: Boolean, expanded: Boolean, enabled: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val c = Buzzer.colors
    val haptic = LocalHapticFeedback.current
    val reduced = LocalMotion.current.reduced
    val scale by animateFloatAsState(if (selected && expanded) 1.02f else 1f, if (reduced) snap() else spring(dampingRatio = 0.7f, stiffness = 500f), label = "tile")
    val dim by animateFloatAsState(if (!expanded || selected) 1f else 0.55f, if (reduced) snap() else spring(stiffness = 500f), label = "dim")
    val height by animateDpAsState(if (expanded) 72.dp else 48.dp, if (reduced) snap() else spring(dampingRatio = 0.85f, stiffness = 420f), label = "height")
    // The price ticks over instead of jumping when the market moves.
    val shown by animateFloatAsState(price.toFloat(), if (reduced) snap() else spring(stiffness = Spring.StiffnessLow), label = "price")
    val shape = RoundedCornerShape(16.dp)
    Column(
        modifier
            .graphicsLayer { scaleX = scale; scaleY = scale; alpha = dim }
            .height(height)
            .clip(shape)
            .background(Raised)
            .then(if (selected && expanded) Modifier.border(1.5.dp, Color.White, shape) else Modifier)
            .pressable(enabled) { haptic.performHapticFeedback(HapticFeedbackType.SegmentTick); onClick() }
            .padding(horizontal = 14.dp, vertical = 8.dp),
    ) {
        Row(Modifier.height(32.dp), verticalAlignment = Alignment.CenterVertically) {
            Txt(label, Buzzer.type.subheadMedium, Modifier.weight(1f), color = c.secondaryLabel)
            Txt(cents(shown.toDouble()), Buzzer.type.title.copy(fontSize = 24.sp), color = ink)
        }
        Txt(name, Buzzer.type.subheadMedium, maxLines = 1)
    }
}

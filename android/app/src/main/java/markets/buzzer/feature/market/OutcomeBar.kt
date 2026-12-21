package markets.buzzer.feature.market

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
 * The outcome selector, a solid surface edge to edge above the navigation bar: two price tiles (tapping one picks the
 * side and opens the order sheet), amount segments, and the buy button with what it pays. Dark in both themes.
 */
@Composable
fun OutcomeBar(m: Market, g: Game?, order: OrderUi, enabled: Boolean, onSide: (String) -> Unit, onAmount: (Int) -> Unit, onBuy: () -> Unit) = BuzzerTheme(dark = true) {
    val c = Buzzer.colors
    val (yesName, noName) = outcomeNames(m, g)
    val side = if (order.side == "yes") "Yes" else "No"
    val closed = closedStatus(m, g)
    Column(
        Modifier.fillMaxWidth().background(Surface).navigationBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        // A finished game takes no orders: the bar shows the result instead of the selector.
        if (closed != null) {
            Txt(closed, Buzzer.type.bodyMedium, Modifier.padding(vertical = 14.dp), maxLines = 1)
            return@Column
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutcomeTile("Yes", yesName, m.yesPrice, c.upText, order.side == "yes", enabled, Modifier.weight(1f)) { onSide("yes") }
            OutcomeTile("No", noName, 1 - m.yesPrice, c.downText, order.side == "no", enabled, Modifier.weight(1f)) { onSide("no") }
        }
        Row(Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Raised).padding(3.dp), horizontalArrangement = Arrangement.spacedBy(3.dp)) {
            AMOUNTS.forEach { a ->
                val on = order.margin == a.toDouble()
                Box(
                    Modifier.weight(1f).height(36.dp).clip(RoundedCornerShape(11.dp)).background(if (on) Surface else Color.Transparent).pressable { onAmount(a) },
                    contentAlignment = Alignment.Center,
                ) { Txt("$$a", Buzzer.type.subheadMedium, color = if (on) c.label else c.secondaryLabel) }
            }
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            PrimaryButton("Buy $side ${usd(order.margin).removeSuffix(".00")}", onBuy, Modifier.weight(1f), enabled = enabled && order.margin > 0, loading = order.placing)
            order.quote?.takeIf { !order.quoting }?.let { Txt("Pays ${usd(it.payoutIfWin).removeSuffix(".00")}", Buzzer.type.subheadMedium, color = c.secondaryLabel, maxLines = 1) }
        }
    }
}

@Composable
private fun OutcomeTile(label: String, name: String, price: Double, ink: Color, selected: Boolean, enabled: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val c = Buzzer.colors
    val haptic = LocalHapticFeedback.current
    val scale by animateFloatAsState(if (selected) 1.02f else 1f, spring(dampingRatio = 0.7f, stiffness = 500f), label = "tile")
    val shape = RoundedCornerShape(16.dp)
    Column(
        modifier
            .graphicsLayer { scaleX = scale; scaleY = scale; alpha = if (selected) 1f else 0.55f }
            .height(72.dp)
            .clip(shape)
            .background(Raised)
            .then(if (selected) Modifier.border(1.5.dp, Color.White, shape) else Modifier)
            .pressable(enabled) { haptic.performHapticFeedback(HapticFeedbackType.SegmentTick); onClick() }
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Txt(label, Buzzer.type.footnote, Modifier.weight(1f), color = c.secondaryLabel)
            Txt(cents(price), Buzzer.type.title.copy(fontSize = 26.sp), color = ink)
        }
        Txt(name, Buzzer.type.subheadMedium, maxLines = 1)
    }
}

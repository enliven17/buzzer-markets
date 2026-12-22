package markets.buzzer.feature.portfolio

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.unit.dp
import markets.buzzer.data.api.Game
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.ProbabilityStrip
import markets.buzzer.ui.components.SecondaryButton
import markets.buzzer.ui.components.TintButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.cents
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.score
import markets.buzzer.ui.components.shared
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import java.util.Locale

/** "LAL v BOS", or the question when the market has no game. */
internal fun matchup(h: Holding) = h.game?.let { "${it.away.abbr} v ${it.home.abbr}" } ?: h.market?.question ?: "Market ${h.position.marketId}"

/** "LAL 88  BOS 91", plus the clock or "Final"; null before tip-off. */
internal fun scoreLine(g: Game?): String? {
    g ?: return null
    if (g.state == "pre") return null
    val s = "${g.away.abbr} ${score(g.away.score)}  ${g.home.abbr} ${score(g.home.score)}"
    return if (g.live) s else "$s  Final"
}

/** One open position: disc, matchup and side, price move, P&L, the game's probability strip and score. */
@Composable
fun PositionCard(h: Holding, modifier: Modifier, onOpen: () -> Unit, onSell: () -> Unit) {
    val c = Buzzer.colors
    val t = Buzzer.type
    val haptic = LocalHapticFeedback.current
    val p = h.position
    Column(
        modifier.padding(horizontal = 20.dp, vertical = 5.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading)
            .pressable(onLongClick = { haptic.performHapticFeedback(HapticFeedbackType.LongPress); onSell() }, onClick = onOpen)
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            VinylDisc(
                h.game?.away, h.game?.home, 56.dp,
                h.market?.let { Modifier.shared("disc-${it.id}") } ?: Modifier,
                momentum = h.market?.change24h ?: 0.0, spin = h.live,
            )
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Txt(matchup(h), t.subheadMedium, maxLines = 1)
                Txt(
                    String.format(Locale.US, "%s  %.1f shares", if (h.yes) "Yes" else "No", p.shares),
                    t.footnote, color = c.secondaryLabel, maxLines = 1,
                )
                Txt("${cents(h.avgPrice)} to ${cents(h.price)}", t.footnoteMedium, maxLines = 1)
            }
            Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Txt(usd(h.value), t.subheadMedium, maxLines = 1)
                Txt(signedUsd(h.unrealized), t.footnoteMedium, color = if (h.unrealized >= 0) c.upText else c.downText, maxLines = 1)
            }
        }
        h.market?.history?.map { it.p }?.takeIf { it.size >= 2 }?.let { ProbabilityStrip(it, Modifier.fillMaxWidth().height(6.dp)) }
        scoreLine(h.game)?.let { line ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (h.live) Txt("LIVE ${h.game?.clock.orEmpty()}".trim(), t.footnoteMedium, color = c.downText, maxLines = 1)
                Txt(line, t.footnote, color = c.secondaryLabel, maxLines = 1)
            }
        }
    }
}

/** Long-press sheet: the position's exit value and a single sell (or claim) action. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SellSheet(h: Holding, busy: Boolean, error: String?, onDismiss: () -> Unit, onConfirm: () -> Unit) {
    val c = Buzzer.colors
    val t = Buzzer.type
    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = c.background) {
        Column(Modifier.padding(horizontal = 24.dp).navigationBarsPadding().padding(bottom = 16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                VinylDisc(h.game?.away, h.game?.home, 72.dp, spin = h.live)
                Column(Modifier.weight(1f)) {
                    Txt(matchup(h), t.title, maxLines = 1)
                    Txt(h.market?.question.orEmpty(), t.footnote, color = c.secondaryLabel, maxLines = 2)
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                SheetFact(if (h.yes) "Yes" else "No", String.format(Locale.US, "%.1f", h.position.shares), Modifier.weight(1f))
                SheetFact("Price", cents(h.price), Modifier.weight(1f))
                SheetFact("P&L", signedUsd(h.unrealized), Modifier.weight(1f), if (h.unrealized >= 0) c.upText else c.downText)
            }
            error?.takeIf { it.isNotBlank() }?.let { Txt(it, t.footnote, color = c.downText) }
            if (h.resolved) PrimaryButton(if (h.won || h.voided) "Claim ${usd(h.value)}" else "Close out", onConfirm, Modifier.fillMaxWidth(), loading = busy)
            else if (h.settling) SecondaryButton("Settling", {}, Modifier.fillMaxWidth(), enabled = false)
            else TintButton("Sell for ${usd(h.value)}", up = false, onClick = onConfirm, modifier = Modifier.fillMaxWidth(), loading = busy, large = true)
        }
    }
}

@Composable
private fun SheetFact(label: String, value: String, modifier: Modifier, color: androidx.compose.ui.graphics.Color = Buzzer.colors.label) {
    val c = Buzzer.colors
    Column(modifier.clip(RoundedCornerShape(14.dp)).background(c.shading).padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Txt(label, Buzzer.type.footnote, color = c.secondaryLabel, maxLines = 1)
        Txt(value, Buzzer.type.subheadMedium, color = color, maxLines = 1)
    }
}

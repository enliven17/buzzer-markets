package markets.buzzer.feature.portfolio

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import markets.buzzer.data.chain.Activity
import markets.buzzer.ui.components.SecondaryButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.ago
import markets.buzzer.ui.components.dateText
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

/** A rounded group of rows on the shading surface. */
@Composable
fun Group(modifier: Modifier = Modifier, content: @Composable () -> Unit) =
    Column(modifier.padding(horizontal = 20.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(Buzzer.colors.shading).padding(vertical = 6.dp)) { content() }

/** One day of settled results: a date caption, then won or lost, payout and the matchup. */
@Composable
fun SettledDay(day: Long, items: List<Holding>, onClaim: ((Holding) -> Unit)? = null, onOpen: (Holding) -> Unit) {
    val c = Buzzer.colors
    val t = Buzzer.type
    Txt(dateText(day), t.footnoteMedium, Modifier.padding(start = 24.dp, top = 6.dp, bottom = 6.dp), color = c.secondaryLabel)
    Group {
        items.forEach { h ->
            Row(
                // Long-press opens the claim sheet, as it does on open positions; settled ones are only listed here.
                Modifier.fillMaxWidth().pressable(onLongClick = onClaim?.let { { it(h) } }) { onOpen(h) }.padding(horizontal = 14.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                VinylDisc(h.game?.away, h.game?.home, 36.dp, spin = false)
                Column(Modifier.weight(1f)) {
                    Txt(matchup(h), t.subheadMedium, maxLines = 1)
                    Txt(if (h.yes) "Yes" else "No", t.footnote, color = c.secondaryLabel)
                }
                Column(horizontalAlignment = Alignment.End) {
                    Txt(if (h.won) "Won" else if (h.voided) "Refunded" else "Lost", t.subheadMedium, color = if (h.won) c.upText else if (h.voided) c.label else c.downText)
                    Txt(usd(h.value), t.footnote, color = c.secondaryLabel)
                }
            }
        }
    }
}

/** Recent on-chain actions; the short signature opens the explorer. */
@Composable
fun ActivityList(items: List<Activity>) {
    val c = Buzzer.colors
    val t = Buzzer.type
    val uri = LocalUriHandler.current
    Group {
        items.forEach { a ->
            Row(
                Modifier.fillMaxWidth().pressable { runCatching { uri.openUri(a.explorer) } }.padding(horizontal = 16.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Txt(a.kind, t.subheadMedium, Modifier.weight(1f), maxLines = 1)
                Txt("${a.signature.take(4)} ${a.signature.takeLast(4)}", t.footnote.copy(fontFamily = FontFamily.Monospace), color = c.secondaryLabel)
                Txt(ago(a.time), t.footnote, color = c.tertiaryLabel)
            }
        }
    }
}

/** Pass days left over a slim squircle-ended track, with renew. */
@Composable
fun MembershipRow(left: Pair<Long, Float>?, onRenew: () -> Unit) {
    val c = Buzzer.colors
    val t = Buzzer.type
    Group {
        Column(Modifier.padding(horizontal = 16.dp, vertical = 10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Txt("Membership", t.subheadMedium)
                    Txt(left?.let { "${it.first} days left" } ?: "Not active", t.footnote, color = c.secondaryLabel)
                }
                SecondaryButton(if (left == null) "Join" else "Renew", onRenew, large = false, modifier = Modifier.background(c.background, RoundedCornerShape(14.dp)))
            }
            if (left != null) Canvas(Modifier.fillMaxWidth().height(6.dp)) {
                val r = CornerRadius(2.dp.toPx())
                drawRoundRect(c.tertiaryLabel.copy(alpha = 0.3f), cornerRadius = r)
                drawRoundRect(c.label, size = Size(size.width * (1 - left.second), size.height), cornerRadius = r)
            }
        }
    }
}

/** Grey blocks in the shape of the screen while the first read is in flight. */
@Composable
fun Skeleton() {
    val reduced = LocalMotion.current.reduced
    val pulse by rememberInfiniteTransition(label = "skeleton").animateFloat(
        0.5f, if (reduced) 0.5f else 1f, infiniteRepeatable(tween(800), RepeatMode.Reverse), label = "pulse",
    )
    Column(Modifier.graphicsLayer { alpha = pulse }.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Block(180.dp, 52.dp)
        Block(120.dp, 18.dp)
        Block(null, 96.dp)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { Block(null, 64.dp, Modifier.weight(1f)); Block(null, 64.dp, Modifier.weight(1f)) }
        repeat(3) { Block(null, 96.dp) }
    }
}

@Composable
private fun Block(width: Dp?, height: Dp, modifier: Modifier = Modifier) =
    Box(modifier.then(if (width != null) Modifier.width(width) else Modifier.fillMaxWidth()).height(height).clip(RoundedCornerShape(14.dp)).background(Buzzer.colors.shading))

package markets.buzzer.feature.portfolio

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.monotone
import markets.buzzer.ui.components.rememberGlide
import markets.buzzer.ui.components.Segmented
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import java.util.Locale
import kotlin.math.abs

/** "+$12.40" or "-$3.00": signed dollars for P&L figures. */
internal fun signedUsd(x: Double) = (if (x >= 0) "+" else "-") + usd(abs(x))

internal fun signedPct(x: Double) = (if (x >= 0) "+" else "-") + String.format(Locale.US, "%.2f%%", abs(x * 100))

/** Total value as a ticker, today's change, and the equity line over the picked range. */
@Composable
fun ValueHeader(ui: PortfolioUi, now: Long) {
    val c = Buzzer.colors
    val t = Buzzer.type
    var range by rememberSaveable { mutableStateOf(Range.Week) }
    val (day, dayPct) = remember(ui.balance, ui.holdings, now / 60) { dayChange(ui.balance, ui.holdings, now) }
    val series = remember(ui.balance, ui.holdings, range, now / 60) { equitySeries(ui.balance, ui.holdings, range, now) }
    Column(Modifier.padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        RollingText(usd(ui.total), ui.total, t.display)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            val col = if (day >= 0) c.upText else c.downText
            Txt(signedUsd(day), t.subheadMedium, color = col)
            Txt(signedPct(dayPct), t.subheadMedium, color = col)
            Txt("today", t.subhead, color = c.secondaryLabel)
        }
        Sparkline(series, Modifier.fillMaxWidth().height(96.dp).padding(top = 8.dp))
        Segmented(Range.entries, range, { it.label }, { range = it }, Modifier.fillMaxWidth())
    }
}

/** Monochrome equity line; only the last point carries colour, by the sign of the whole range. */
@Composable
fun Sparkline(values: List<Double>, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val glide = rememberGlide(values)
    Canvas(modifier) {
        val w = 1.5.dp.toPx()
        val f = glide.frame
        if (f.size < 2) {
            drawLine(c.tertiaryLabel, Offset(0f, size.height / 2), Offset(size.width, size.height / 2), w)
            return@Canvas
        }
        val lo = f.y.min()
        val span = (f.y.max() - lo).takeIf { it > 1e-6f } ?: 1f
        val pad = 6.dp.toPx()
        val ys = FloatArray(f.size) { pad + (size.height - pad * 2) * (1 - (f.y[it] - lo) / span) }
        val line = Path().monotone(FloatArray(f.size) { f.x[it] * size.width }, ys)
        val area = Path().apply { addPath(line); lineTo(size.width, size.height); lineTo(0f, size.height); close() }
        drawPath(area, Brush.verticalGradient(listOf(c.label.copy(alpha = 0.10f), c.label.copy(alpha = 0f))))
        drawPath(line, c.label, style = Stroke(w, cap = StrokeCap.Round, join = StrokeJoin.Round))
        // The end marker is a small squircle, not a dot (brand rule).
        val m = 8.dp.toPx()
        drawRoundRect(
            if (f.y.last() >= f.y.first()) c.up else c.down,
            Offset(size.width - m, ys.last() - m / 2), Size(m, m), CornerRadius(2.5.dp.toPx()),
        )
    }
}

/** Cash, money in positions, realised P&L and win rate, two by two. */
@Composable
fun StatTiles(ui: PortfolioUi) {
    val c = Buzzer.colors
    val wins = winRate(ui.holdings)
    Column(Modifier.padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Tile("Cash", usd(ui.balance), Modifier.weight(1f))
            Tile("In positions", usd(ui.inPositions), Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Tile("Realised", signedUsd(ui.realizedPnl), Modifier.weight(1f), if (ui.realizedPnl >= 0) c.upText else c.downText)
            Tile("Win rate", wins?.let { (w, n) -> "${w * 100 / n}%" } ?: "None yet", Modifier.weight(1f), sub = wins?.let { (w, n) -> "$w of $n" })
        }
    }
}

@Composable
private fun Tile(label: String, value: String, modifier: Modifier, color: androidx.compose.ui.graphics.Color = Buzzer.colors.label, sub: String? = null) {
    val c = Buzzer.colors
    Column(modifier.clip(RoundedCornerShape(16.dp)).background(c.shading).padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Txt(label, Buzzer.type.footnote, color = c.secondaryLabel, maxLines = 1)
        Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Txt(value, Buzzer.type.title, color = color, maxLines = 1)
            sub?.let { Txt(it, Buzzer.type.footnote, Modifier.padding(bottom = 2.dp), color = c.secondaryLabel, maxLines = 1) }
        }
    }
}

package markets.buzzer.feature.market

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.dp
import markets.buzzer.data.api.PricePoint
import markets.buzzer.ui.components.ProbabilityStrip
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.cents
import markets.buzzer.ui.components.clockTime
import markets.buzzer.ui.theme.Buzzer

/** At most [max] points, always keeping the last. */
internal fun downsample(v: List<PricePoint>, max: Int = 160): List<PricePoint> {
    if (v.size <= max) return v
    val step = v.size.toDouble() / max
    return List(max) { v[(it * step).toInt()] } + v.last()
}

/**
 * Yes price over time: a thin line over a fill fading to transparent, the current price labelled at the end point, and
 * a crosshair with price and time while a finger drags across. Below it, the same history as a heat strip and a time
 * axis. [now] extends an open market to the present; closed markets end at their last trade. Horizontal drags only,
 * so the page still scrolls.
 */
@Composable
fun PriceChart(history: List<PricePoint>, now: PricePoint?, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val t = Buzzer.type
    val points = remember(history, now) { downsample(history + listOfNotNull(now)) }
    val measurer = rememberTextMeasurer()
    val haptic = LocalHapticFeedback.current
    var touch by remember { mutableStateOf<Float?>(null) }
    val label = t.footnoteMedium.copy(color = c.background)
    if (points.size < 2) return
    Column(modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Canvas(
            Modifier.fillMaxWidth().height(180.dp).pointerInput(Unit) {
                detectHorizontalDragGestures(
                    onDragStart = { touch = it.x; haptic.performHapticFeedback(HapticFeedbackType.SegmentTick) },
                    onDragEnd = { touch = null },
                    onDragCancel = { touch = null },
                ) { change, _ -> touch = change.position.x }
            },
        ) {
            val ps = points.map { it.p }
            val lo = (ps.min() - 0.02).coerceAtLeast(0.0)
            val span = ((ps.max() + 0.02).coerceAtMost(1.0) - lo).coerceAtLeast(0.04)
            val pad = 10.dp.toPx()
            // Room on the right for the end label.
            val right = size.width - 44.dp.toPx()
            fun y(v: Double) = (pad + (size.height - pad * 2) * (1 - (v - lo) / span)).toFloat()
            val dx = right / (points.size - 1)
            val line = Path().apply { ps.forEachIndexed { i, v -> if (i == 0) moveTo(0f, y(v)) else lineTo(i * dx, y(v)) } }
            val area = Path().apply { addPath(line); lineTo(right, size.height); lineTo(0f, size.height); close() }
            drawPath(area, Brush.verticalGradient(listOf(c.label.copy(alpha = 0.12f), c.label.copy(alpha = 0f))))
            drawPath(line, c.label, style = Stroke(1.5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))

            fun tag(text: String, x: Float, yMid: Float) {
                val m = measurer.measure(text, label)
                val w = m.size.width + 12.dp.toPx()
                val h = m.size.height + 6.dp.toPx()
                val left = x.coerceIn(0f, size.width - w)
                val top = (yMid - h / 2).coerceIn(0f, size.height - h)
                drawRoundRect(c.label, Offset(left, top), Size(w, h), CornerRadius(6.dp.toPx()))
                drawText(m, topLeft = Offset(left + 6.dp.toPx(), top + 3.dp.toPx()))
            }
            val x = touch
            if (x == null) {
                tag(cents(ps.last()), right + 4.dp.toPx(), y(ps.last()))
            } else {
                val i = (x / dx).toInt().coerceIn(0, points.lastIndex)
                val px = i * dx
                drawLine(c.secondaryLabel, Offset(px, 0f), Offset(px, size.height), 1.dp.toPx())
                drawRoundRect(c.label, Offset(px - 4.dp.toPx(), y(ps[i]) - 4.dp.toPx()), Size(8.dp.toPx(), 8.dp.toPx()), CornerRadius(2.5.dp.toPx()))
                tag("${cents(ps[i])}  ${clockTime(points[i].t)}", px + 8.dp.toPx(), pad)
            }
        }
        ProbabilityStrip(points.map { it.p }, Modifier.fillMaxWidth().height(6.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            listOf(points.first(), points[points.size / 2], points.last()).forEach { Txt(clockTime(it.t), t.footnote, color = c.tertiaryLabel) }
        }
    }
}

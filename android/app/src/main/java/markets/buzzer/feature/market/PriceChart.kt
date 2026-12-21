package markets.buzzer.feature.market

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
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
import markets.buzzer.ui.components.monotone
import markets.buzzer.ui.components.monotoneAt
import markets.buzzer.ui.components.monotoneTangents
import markets.buzzer.ui.components.rememberGlide
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion
import kotlin.math.abs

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
    val glide = rememberGlide(remember(points) { points.map { it.p } })
    val measurer = rememberTextMeasurer()
    val haptic = LocalHapticFeedback.current
    val motion = LocalMotion.current
    var touch by remember { mutableStateOf<Float?>(null) }
    // Kept after the finger lifts so the crosshair can fade out where it was.
    var lastTouch by remember { mutableStateOf(0f) }
    val cross by animateFloatAsState(if (touch != null) 1f else 0f, tween(motion.ms(160)), label = "crosshair")
    val label = t.footnoteMedium.copy(color = c.background)
    if (points.size < 2) return
    Column(modifier, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Canvas(
            Modifier.fillMaxWidth().height(180.dp).pointerInput(Unit) {
                detectHorizontalDragGestures(
                    onDragStart = { touch = it.x; lastTouch = it.x; haptic.performHapticFeedback(HapticFeedbackType.SegmentTick) },
                    onDragEnd = { touch = null },
                    onDragCancel = { touch = null },
                ) { change, _ -> touch = change.position.x; lastTouch = change.position.x }
            },
        ) {
            val f = glide.frame
            if (f.size < 2) return@Canvas
            val lo = (f.y.min() - 0.02f).coerceAtLeast(0f)
            val span = ((f.y.max() + 0.02f).coerceAtMost(1f) - lo).coerceAtLeast(0.04f)
            val pad = 10.dp.toPx()
            // Room on the right for the end label.
            val right = size.width - 44.dp.toPx()
            val h = size.height - pad * 2
            fun y(v: Float) = pad + h * (1 - (v - lo) / span)
            val xs = FloatArray(f.size) { f.x[it] * right }
            val ys = FloatArray(f.size) { y(f.y[it]) }
            val m = monotoneTangents(xs, ys)
            val line = Path().monotone(xs, ys, m)
            val area = Path().apply { addPath(line); lineTo(xs.last(), size.height); lineTo(0f, size.height); close() }
            drawPath(area, Brush.verticalGradient(listOf(c.label.copy(alpha = 0.12f), c.label.copy(alpha = 0f))))
            drawPath(line, c.label, style = Stroke(1.5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))

            fun tag(text: String, x: Float, yMid: Float, alpha: Float) {
                if (alpha <= 0f) return
                val tm = measurer.measure(text, label)
                val w = tm.size.width + 12.dp.toPx()
                val th = tm.size.height + 6.dp.toPx()
                val left = x.coerceIn(0f, size.width - w)
                val top = (yMid - th / 2).coerceIn(0f, size.height - th)
                drawRoundRect(c.label, Offset(left, top), Size(w, th), CornerRadius(6.dp.toPx()), alpha = alpha)
                drawText(tm, topLeft = Offset(left + 6.dp.toPx(), top + 3.dp.toPx()), alpha = alpha)
            }
            tag(cents(f.y.last().toDouble()), right + 4.dp.toPx(), ys.last(), 1f - cross)
            if (cross > 0f) {
                // The crosshair follows the finger and rides the curve itself, so it glides instead of hopping point to point.
                val px = (touch ?: lastTouch).coerceIn(0f, xs.last())
                val py = monotoneAt(xs, ys, m, px)
                val price = lo + span * (1 - (py - pad) / h)
                val i = xs.indices.minBy { abs(xs[it] - px) }.coerceAtMost(points.lastIndex)
                drawLine(c.secondaryLabel, Offset(px, 0f), Offset(px, size.height), 1.dp.toPx(), alpha = cross)
                drawRoundRect(c.label, Offset(px - 4.dp.toPx(), py - 4.dp.toPx()), Size(8.dp.toPx(), 8.dp.toPx()), CornerRadius(2.5.dp.toPx()), alpha = cross)
                tag("${cents(price.toDouble())}  ${clockTime(points[i].t)}", px + 8.dp.toPx(), pad, cross)
            }
        }
        ProbabilityStrip(points.map { it.p }, Modifier.fillMaxWidth().height(6.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            listOf(points.first(), points[points.size / 2], points.last()).forEach { Txt(clockTime(it.t), t.footnote, color = c.tertiaryLabel) }
        }
    }
}

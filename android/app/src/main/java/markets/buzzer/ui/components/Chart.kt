package markets.buzzer.ui.components

import androidx.compose.animation.core.EaseOutCubic
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.lerp
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

/** A chart series that glides to each new value list. Read [frame] inside a draw block so only drawing reruns per frame. */
@Stable
class Glide internal constructor(start: Series) {
    internal var from by mutableStateOf(start)
    internal var to by mutableStateOf(start)
    internal var t by mutableFloatStateOf(1f)
    val frame: Series get() = from.lerp(to, t)
}

/**
 * Glides from what is on screen to [values] over 500ms with ease-out: kept points move, new points grow out of the last
 * price, and since the y range is taken from the frame the axis glides too. Reduced motion jumps straight to the end.
 */
@Composable
fun rememberGlide(values: List<Double>): Glide {
    val motion = LocalMotion.current
    val glide = remember { Glide(Series.of(values)) }
    LaunchedEffect(values) {
        val target = Series.of(values)
        if (target.sameAs(glide.to)) return@LaunchedEffect
        // Set together before any suspension so no frame draws a half-swapped pair.
        glide.from = glide.frame.alignTo(target.size).takeIf { it.size == target.size } ?: target
        glide.to = target
        val ms = motion.ms(500)
        if (ms <= 0) { glide.t = 1f; return@LaunchedEffect }
        glide.t = 0f
        val start = withFrameNanos { it }
        while (glide.t < 1f) {
            val f = withFrameNanos { (it - start) / 1_000_000f / ms }.coerceAtMost(1f)
            glide.t = if (f >= 1f) 1f else EaseOutCubic.transform(f)
        }
    }
    return glide
}

/** A monotone cubic (Fritsch-Carlson) through the points, in pixels: smooth, and never above or below its data. */
fun Path.monotone(xs: FloatArray, ys: FloatArray, m: FloatArray = monotoneTangents(xs, ys)): Path = apply {
    if (xs.isEmpty()) return@apply
    moveTo(xs[0], ys[0])
    for (i in 0 until xs.size - 1) {
        val h = (xs[i + 1] - xs[i]) / 3
        cubicTo(xs[i] + h, ys[i] + m[i] * h, xs[i + 1] - h, ys[i + 1] - m[i + 1] * h, xs[i + 1], ys[i + 1])
    }
}

/** Area chart: 1.5dp primary line over a monochrome fill fading to transparent. No grid, no baseline, no end dot. */
@Composable
fun AreaChart(values: List<Double>, modifier: Modifier = Modifier, fill: Boolean = true) {
    val c = Buzzer.colors
    val glide = rememberGlide(values)
    Canvas(modifier) {
        val f = glide.frame
        if (f.size < 2) return@Canvas
        val lo = (f.y.min() - 0.02f).coerceAtLeast(0f)
        val hi = (f.y.max() + 0.02f).coerceAtMost(1f)
        val span = (hi - lo).coerceAtLeast(0.04f)
        val pad = 6.dp.toPx()
        val h = size.height - pad * 2
        val line = Path().monotone(FloatArray(f.size) { f.x[it] * size.width }, FloatArray(f.size) { pad + h * (1 - (f.y[it] - lo) / span) })
        if (fill) {
            val area = Path().apply { addPath(line); lineTo(size.width, size.height); lineTo(0f, size.height); close() }
            drawPath(area, Brush.verticalGradient(listOf(c.label.copy(alpha = 0.10f), c.label.copy(alpha = 0f))))
        }
        drawPath(line, c.label, style = Stroke(1.5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

/**
 * Yes probability over the game as one continuous heat bar: grey at even odds, leaning to the up or down colour as the
 * market moves. Colour here is data, never decoration.
 */
@Composable
fun ProbabilityStrip(yes: List<Double>, modifier: Modifier = Modifier, samples: Int = 24) {
    val c = Buzzer.colors
    val even = c.tertiaryLabel.copy(alpha = 0.35f)
    val colors = remember(yes, c) {
        List(samples) { i ->
            val lean = ((yes[i * (yes.size - 1) / (samples - 1)] - 0.5) * 2).toFloat().coerceIn(-1f, 1f)
            if (lean >= 0) lerp(even, c.up, lean) else lerp(even, c.down, -lean)
        }
    }
    Canvas(modifier) { drawRoundRect(Brush.horizontalGradient(colors), cornerRadius = CornerRadius(2.dp.toPx())) }
}

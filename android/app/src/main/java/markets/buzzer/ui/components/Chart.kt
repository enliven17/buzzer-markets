package markets.buzzer.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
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

/** Area chart: 1.5dp primary line over a monochrome fill fading to transparent. No grid, no baseline, no end dot. */
@Composable
fun AreaChart(values: List<Double>, modifier: Modifier = Modifier, fill: Boolean = true) {
    val c = Buzzer.colors
    Canvas(modifier) {
        if (values.size < 2) return@Canvas
        val lo = (values.min() - 0.02).coerceAtLeast(0.0)
        val hi = (values.max() + 0.02).coerceAtMost(1.0)
        val span = (hi - lo).coerceAtLeast(0.04)
        val pad = 6.dp.toPx()
        val h = size.height - pad * 2
        fun y(v: Double) = (pad + h * (1 - (v - lo) / span)).toFloat()
        val dx = size.width / (values.size - 1)
        val line = Path().apply {
            values.forEachIndexed { i, v -> if (i == 0) moveTo(0f, y(v)) else lineTo(i * dx, y(v)) }
        }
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

package markets.buzzer.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.theme.Buzzer

/** Area chart: 1.5dp primary line over a 5% fill. No grid, no baseline, no end dot. */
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
            drawPath(area, c.shading)
        }
        drawPath(line, c.label, style = Stroke(1.5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

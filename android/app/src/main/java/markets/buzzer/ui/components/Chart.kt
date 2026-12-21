package markets.buzzer.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.background
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

/** Area chart: 1.5dp primary line over a 5% fill, dashed 50% baseline, pinging last point. No grid. */
@Composable
fun AreaChart(values: List<Double>, modifier: Modifier = Modifier, fill: Boolean = true) {
    val c = Buzzer.colors
    val reduced = LocalMotion.current.reduced
    val ping = rememberInfiniteTransition(label = "ping")
    val pulse = ping.animateFloat(0f, 1f, infiniteRepeatable(tween(1200, easing = LinearEasing), RepeatMode.Restart), label = "pulse")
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
        if (0.5 in lo..hi) {
            drawLine(c.border, Offset(0f, y(0.5)), Offset(size.width, y(0.5)), 1.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 8f)))
        }
        if (fill) {
            val area = Path().apply { addPath(line); lineTo(size.width, size.height); lineTo(0f, size.height); close() }
            drawPath(area, c.shading)
        }
        drawPath(line, c.label, style = Stroke(1.5.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        val last = Offset(size.width, y(values.last()))
        // Read in the draw phase so the ping never recomposes the chart.
        if (!reduced) {
            val p = pulse.value
            drawCircle(c.label.copy(alpha = 0.25f * (1 - p)), radius = 3.dp.toPx() + 8.dp.toPx() * p, center = last)
        }
        drawCircle(c.label, radius = 3.dp.toPx(), center = last)
    }
}

/** 6dp red live dot with a ping ring. */
@Composable
fun LiveDot(modifier: Modifier = Modifier, color: Color = Buzzer.colors.down) {
    val t = rememberInfiniteTransition(label = "live")
    val p = t.animateFloat(0f, 1f, infiniteRepeatable(tween(1000, easing = LinearEasing)), label = "p")
    val reduced = LocalMotion.current.reduced
    Box(modifier.size(12.dp), contentAlignment = Alignment.Center) {
        if (!reduced) Box(Modifier.size(6.dp).graphicsLayer { scaleX = 1 + p.value; scaleY = 1 + p.value; alpha = 1 - p.value }.background(color, CircleShape))
        Box(Modifier.size(6.dp).background(color, CircleShape))
    }
}

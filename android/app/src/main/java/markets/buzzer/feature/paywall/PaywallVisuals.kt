package markets.buzzer.feature.paywall

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

/** The pass stage: drifting greyscale light, faded into the page at both edges, with a soft ground shadow under the card. */
@Composable
fun Modifier.backdrop(): Modifier {
    val c = Buzzer.colors
    val reduced = LocalMotion.current.reduced
    val t = rememberInfiniteTransition(label = "backdrop").animateFloat(0f, 1f, infiniteRepeatable(tween(9000, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "t")
    return clipToBounds().drawBehind {
        val p = if (reduced) 0.5f else t.value
        val a = (p * 2 * PI).toFloat()
        fun blob(color: Color, cx: Float, cy: Float, r: Float) =
            drawCircle(Brush.radialGradient(listOf(color, Color.Transparent), Offset(cx, cy), r), r, Offset(cx, cy))
        blob(c.label.copy(alpha = 0.16f), size.width * (0.25f + 0.15f * cos(a)), size.height * (0.3f + 0.1f * sin(a)), size.width * 0.6f)
        blob(c.label.copy(alpha = 0.11f), size.width * (0.8f - 0.15f * sin(a)), size.height * (0.25f + 0.12f * cos(a)), size.width * 0.55f)
        blob(c.label.copy(alpha = 0.08f), size.width * 0.5f, size.height * (0.55f + 0.08f * sin(a * 2)), size.width * 0.7f)
        // Overdraw by 2px past each edge: a fractional bottom row otherwise shows as a 1px seam.
        val bleed = 2.dp.toPx()
        drawRect(
            Brush.verticalGradient(0f to c.background, 0.25f to Color.Transparent, 0.6f to Color.Transparent, 0.95f to c.background, startY = -bleed, endY = size.height + bleed),
            topLeft = Offset(0f, -bleed), size = Size(size.width, size.height + bleed * 2),
        )
        val floor = Offset(size.width / 2, size.height * 0.86f)
        scale(1f, 0.18f, floor) { drawCircle(Brush.radialGradient(listOf(Color.Black.copy(alpha = 0.22f), Color.Transparent), floor, size.width * 0.42f), size.width * 0.42f, floor) }
    }
}

private class Particle(val angle: Float, val speed: Float, val radius: Float, val up: Boolean)

/** One-shot burst from the card centre when the pass activates. */
@Composable
fun ParticleBurst(trigger: Boolean, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    if (LocalMotion.current.reduced) return
    val progress = remember { Animatable(1f) }
    val parts = remember { List(56) { Particle(Random.nextFloat() * 2 * PI.toFloat(), 0.35f + Random.nextFloat() * 0.65f, 2f + Random.nextFloat() * 4f, it % 2 == 0) } }
    LaunchedEffect(trigger) {
        if (!trigger) return@LaunchedEffect
        progress.snapTo(0f)
        progress.animateTo(1f, spring(dampingRatio = 1f, stiffness = 18f))
    }
    Canvas(modifier) {
        val p = progress.value
        if (p >= 0.999f) return@Canvas
        val center = Offset(size.width / 2, size.height / 2)
        val reach = size.minDimension * 0.75f
        parts.forEach { pt ->
            val d = reach * pt.speed * p
            val pos = center + Offset(cos(pt.angle) * d, sin(pt.angle) * d)
            val color = if (pt.up) c.label else c.secondaryLabel
            drawCircle(color.copy(alpha = (1 - p) * 0.9f), pt.radius.dp.toPx() * (1 - p * 0.5f), pos)
        }
    }
}

enum class Illo { Live, Fast, Leverage }

/** 32dp looping illustrations for the benefit rows. */
@Composable
fun BenefitIllustration(kind: Illo, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val reduced = LocalMotion.current.reduced
    val t = rememberInfiniteTransition(label = "illo").animateFloat(0f, 1f, infiniteRepeatable(tween(1400, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "t")
    Canvas(modifier.size(32.dp)) {
        val p = if (reduced) 0.6f else t.value
        val w = size.width
        val h = size.height
        when (kind) {
            Illo.Live -> {
                val path = Path().apply {
                    moveTo(0f, h * 0.7f)
                    for (i in 1..6) lineTo(w * i / 6f, h * (0.5f + 0.25f * sin(i * 1.3f + p * 3f)))
                }
                drawPath(path, c.label, style = Stroke(1.6.dp.toPx(), cap = StrokeCap.Round))
            }
            Illo.Fast -> {
                drawCircle(c.shadingDark, w * 0.42f, style = Stroke(3.dp.toPx()))
                drawArc(c.label, -90f + 360f * p, 110f, false, Offset(w * 0.08f, h * 0.08f), Size(w * 0.84f, h * 0.84f), style = Stroke(3.dp.toPx(), cap = StrokeCap.Round))
            }
            Illo.Leverage -> (0..2).forEach { i ->
                val bar = h * (0.25f + 0.25f * i) * (0.6f + 0.4f * p)
                drawRoundRect(
                    c.label.copy(alpha = 0.35f + 0.3f * i),
                    Offset(w * (0.08f + i * 0.32f), h - bar),
                    Size(w * 0.22f, bar),
                    androidx.compose.ui.geometry.CornerRadius(2.dp.toPx()),
                )
            }
        }
    }
}

package markets.buzzer.feature.paywall

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import markets.buzzer.data.Readiness
import markets.buzzer.data.Step
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.theme.Buzzer

private val Tile = RoundedCornerShape(14.dp)

/**
 * The setup chain as a row of icon tiles: finished steps fill solid, the current one lifts, the rest wait faded.
 * Only the current step is named. No connecting rail.
 */
@Composable
fun SetupSteps(readiness: Readiness?, running: Step?, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val steps = Step.entries
    val current = running ?: steps.firstOrNull { readiness?.done(it) != true }
    Column(modifier, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            steps.forEach { step ->
                val done = readiness?.done(step) == true
                val now = step == current
                val fill by animateColorAsState(if (done) c.label else if (now) c.shadingDark else c.shading, spring(stiffness = 300f), label = "fill")
                val ink by animateColorAsState(if (done) c.background else if (now) c.label else c.tertiaryLabel, spring(stiffness = 300f), label = "ink")
                val lift by animateFloatAsState(if (now) 1.08f else 1f, spring(dampingRatio = 0.5f, stiffness = 400f), label = "lift")
                Box(
                    Modifier.weight(1f).aspectRatio(1f).graphicsLayer { scaleX = lift; scaleY = lift }.background(fill, Tile),
                    contentAlignment = Alignment.Center,
                ) {
                    if (step == running) Spinner() else Canvas(Modifier.size(22.dp)) { if (done) check(ink) else icon(step, ink) }
                }
            }
        }
        AnimatedContent(current?.label ?: "Ready", transitionSpec = { fadeIn() togetherWith fadeOut() }, label = "step") {
            Txt(it, Buzzer.type.subheadMedium, color = c.secondaryLabel)
        }
    }
}

private fun DrawScope.stroke() = Stroke(2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round)

private fun DrawScope.check(ink: Color) {
    val w = size.width
    drawPath(Path().apply { moveTo(w * 0.2f, w * 0.52f); lineTo(w * 0.42f, w * 0.74f); lineTo(w * 0.8f, w * 0.3f) }, ink, style = stroke())
}

/** Small glyphs: link (wallet), drop (funds), person (account), arrow into tray (deposit), card (membership), bolt (live). */
private fun DrawScope.icon(step: Step, ink: Color) {
    val w = size.width
    when (step) {
        Step.Connect -> {
            drawRoundRect(ink, Offset(w * 0.06f, w * 0.3f), Size(w * 0.5f, w * 0.4f), CornerRadius(w * 0.2f), style = stroke())
            drawRoundRect(ink, Offset(w * 0.44f, w * 0.3f), Size(w * 0.5f, w * 0.4f), CornerRadius(w * 0.2f), style = stroke())
        }
        Step.Faucet -> drawPath(Path().apply {
            moveTo(w * 0.5f, w * 0.08f)
            cubicTo(w * 0.8f, w * 0.45f, w * 0.84f, w * 0.6f, w * 0.84f, w * 0.64f)
            cubicTo(w * 0.84f, w * 0.84f, w * 0.68f, w * 0.96f, w * 0.5f, w * 0.96f)
            cubicTo(w * 0.32f, w * 0.96f, w * 0.16f, w * 0.84f, w * 0.16f, w * 0.64f)
            cubicTo(w * 0.16f, w * 0.6f, w * 0.2f, w * 0.45f, w * 0.5f, w * 0.08f)
            close()
        }, ink, style = stroke())
        Step.Init -> {
            drawCircle(ink, w * 0.18f, Offset(w * 0.5f, w * 0.32f), style = stroke())
            drawArc(ink, 200f, 140f, false, Offset(w * 0.14f, w * 0.6f), Size(w * 0.72f, w * 0.6f), style = stroke())
        }
        Step.Deposit -> {
            drawPath(Path().apply { moveTo(w * 0.5f, w * 0.08f); lineTo(w * 0.5f, w * 0.58f); moveTo(w * 0.3f, w * 0.4f); lineTo(w * 0.5f, w * 0.6f); lineTo(w * 0.7f, w * 0.4f) }, ink, style = stroke())
            drawPath(Path().apply { moveTo(w * 0.12f, w * 0.66f); lineTo(w * 0.12f, w * 0.9f); lineTo(w * 0.88f, w * 0.9f); lineTo(w * 0.88f, w * 0.66f) }, ink, style = stroke())
        }
        Step.Pass -> {
            drawRoundRect(ink, Offset(w * 0.06f, w * 0.2f), Size(w * 0.88f, w * 0.6f), CornerRadius(w * 0.12f), style = stroke())
            drawCircle(ink, w * 0.11f, Offset(w * 0.7f, w * 0.5f))
        }
        Step.Delegate -> drawPath(Path().apply {
            moveTo(w * 0.58f, w * 0.04f); lineTo(w * 0.18f, w * 0.56f); lineTo(w * 0.48f, w * 0.56f)
            lineTo(w * 0.42f, w * 0.96f); lineTo(w * 0.82f, w * 0.44f); lineTo(w * 0.52f, w * 0.44f); close()
        }, ink)
    }
}

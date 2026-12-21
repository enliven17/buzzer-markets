package markets.buzzer.feature.paywall

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import markets.buzzer.data.Readiness
import markets.buzzer.data.Step
import markets.buzzer.ui.components.CheckBadge
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.theme.Buzzer

private val ROW = 44.dp

/** The setup chain as a progress rail: the fill springs down to the first unfinished step. */
@Composable
fun SetupSteps(readiness: Readiness?, running: Step?, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val steps = Step.entries
    val reached = steps.indexOfFirst { readiness?.done(it) != true }.let { if (it < 0) steps.size - 1 else it }
    val fill = animateFloatAsState(reached / (steps.size - 1f), spring(dampingRatio = 0.85f, stiffness = 120f), label = "rail")
    Column(
        modifier.drawBehind {
            val x = 16.dp.toPx()
            val top = ROW.toPx() / 2
            val bottom = top + ROW.toPx() * (steps.size - 1)
            drawLine(c.shading, Offset(x, top), Offset(x, bottom), 3.dp.toPx(), StrokeCap.Round)
            drawLine(c.label, Offset(x, top), Offset(x, top + (bottom - top) * fill.value), 3.dp.toPx(), StrokeCap.Round)
        },
    ) {
        steps.forEachIndexed { i, step ->
            val done = readiness?.done(step) == true
            val pop = animateFloatAsState(if (done) 1f else 0.6f, spring(dampingRatio = 0.45f, stiffness = 400f), label = "node")
            Row(Modifier.height(ROW), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Box(Modifier.size(32.dp), contentAlignment = Alignment.Center) {
                    when {
                        step == running -> Box(Modifier.size(28.dp).background(c.background, CircleShape), Alignment.Center) { Spinner() }
                        done -> CheckBadge(Modifier.graphicsLayer { scaleX = pop.value; scaleY = pop.value })
                        else -> Box(Modifier.size(24.dp).background(c.background, CircleShape).background(c.shading, CircleShape), Alignment.Center) {
                            Txt("${i + 1}", Buzzer.type.footnoteMedium, color = c.secondaryLabel)
                        }
                    }
                }
                Txt(step.label, Buzzer.type.bodyMedium, color = if (done) c.secondaryLabel else c.label)
            }
        }
    }
}

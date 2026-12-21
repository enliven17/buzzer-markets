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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import markets.buzzer.data.Readiness
import markets.buzzer.data.Step
import markets.buzzer.ui.components.CheckBadge
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.theme.Buzzer

private val ROW = 44.dp
private val Tile = RoundedCornerShape(7.dp)

/** The setup chain as numbered tiles that pop into checks as each step lands. No connecting rail. */
@Composable
fun SetupSteps(readiness: Readiness?, running: Step?, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val steps = Step.entries
    Column(modifier) {
        steps.forEachIndexed { i, step ->
            val done = readiness?.done(step) == true
            val pop = animateFloatAsState(if (done) 1f else 0.6f, spring(dampingRatio = 0.45f, stiffness = 400f), label = "node")
            Row(Modifier.height(ROW), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Box(Modifier.size(32.dp), contentAlignment = Alignment.Center) {
                    when {
                        step == running -> Box(Modifier.size(28.dp).background(c.shading, Tile), Alignment.Center) { Spinner() }
                        done -> CheckBadge(Modifier.graphicsLayer { scaleX = pop.value; scaleY = pop.value })
                        else -> Box(Modifier.size(24.dp).background(c.shading, Tile), Alignment.Center) {
                            Txt("${i + 1}", Buzzer.type.footnoteMedium, color = c.secondaryLabel)
                        }
                    }
                }
                Txt(step.label, Buzzer.type.bodyMedium, color = if (done) c.secondaryLabel else c.label)
            }
        }
    }
}

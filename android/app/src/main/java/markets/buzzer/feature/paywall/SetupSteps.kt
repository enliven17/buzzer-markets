package markets.buzzer.feature.paywall

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import markets.buzzer.data.Readiness
import markets.buzzer.data.Step
import markets.buzzer.ui.components.CheckBadge
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.theme.Buzzer

/** The setup chain as a checklist: done, running or waiting. */
@Composable
fun SetupSteps(readiness: Readiness?, running: Step?, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    Column(modifier, verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Step.entries.forEachIndexed { i, step ->
            val done = readiness?.done(step) == true
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Box(Modifier.size(32.dp), contentAlignment = Alignment.Center) {
                    when {
                        step == running -> Spinner()
                        done -> CheckBadge()
                        else -> Box(Modifier.size(24.dp).background(c.shading, CircleShape), contentAlignment = Alignment.Center) {
                            Txt("${i + 1}", Buzzer.type.footnoteMedium, color = c.secondaryLabel)
                        }
                    }
                }
                Txt(step.label, Buzzer.type.bodyMedium, color = if (done) c.secondaryLabel else c.label)
            }
        }
    }
}

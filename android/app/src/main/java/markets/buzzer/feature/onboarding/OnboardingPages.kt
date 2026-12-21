package markets.buzzer.feature.onboarding

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import markets.buzzer.ui.components.AreaChart
import markets.buzzer.ui.components.CheckBadge
import markets.buzzer.ui.components.DeltaChip
import markets.buzzer.ui.components.LiveDot
import markets.buzzer.ui.components.PlainDisc
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.pct
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.theme.Buzzer
import kotlin.random.Random

val SPORTS = listOf("football" to "Football", "nba" to "NBA", "nfl" to "NFL", "tennis" to "Tennis")

@Composable
fun PageText(title: String, body: String) {
    Column(Modifier.widthIn(max = 342.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Txt(title, Buzzer.type.superTitle, align = TextAlign.Center)
        Spacer(Modifier.height(8.dp))
        Txt(body, Buzzer.type.body, color = Buzzer.colors.secondaryLabel, align = TextAlign.Center)
    }
}

/** 220dp app tile with a disc inside, as on the welcome page. */
@Composable
fun HeroTile(discModifier: Modifier = Modifier) {
    val c = Buzzer.colors
    Box(
        Modifier.size(220.dp).clip(RoundedCornerShape(50.dp)).background(Brush.verticalGradient(listOf(c.amuletTop, c.amuletBottom))),
        contentAlignment = Alignment.Center,
    ) { PlainDisc(150.dp, discModifier) }
}

/** A demo market that drifts like a live game. */
@Composable
fun MovingPriceDemo() {
    var points by remember { mutableStateOf(List(24) { 0.5 + it * 0.004 }) }
    LaunchedEffect(Unit) {
        while (true) {
            delay(1_200)
            val next = (points.last() + Random.nextDouble(-0.05, 0.06)).coerceIn(0.08, 0.92)
            points = (points + next).takeLast(24)
        }
    }
    val c = Buzzer.colors
    Column(
        Modifier.widthIn(max = 342.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            LiveDot()
            Txt("NBA · Q3 4:12", Buzzer.type.footnote, color = c.secondaryLabel)
        }
        Txt("Home side wins tonight?", Buzzer.type.bodyMedium)
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            RollingText(pct(points.last()), points.last(), Buzzer.type.display)
            DeltaChip(points.last() - points[points.size - 2])
        }
        AreaChart(points, Modifier.fillMaxWidth().height(96.dp))
    }
}

@Composable
fun SportPicker(selected: Set<String>, onToggle: (String) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
        SPORTS.chunked(2).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(32.dp)) {
                row.forEach { (key, label) -> SportDisc(label, key in selected) { onToggle(key) } }
            }
        }
    }
}

@Composable
private fun SportDisc(label: String, on: Boolean, onClick: () -> Unit) {
    val c = Buzzer.colors
    Column(Modifier.pressable(onClick = onClick), horizontalAlignment = Alignment.CenterHorizontally) {
        Box {
            Box(
                Modifier
                    .border(2.dp, if (on) c.label else c.background, CircleShape)
                    .padding(4.dp),
            ) { PlainDisc(96.dp, spin = on) }
            if (on) CheckBadge(Modifier.align(Alignment.TopEnd))
        }
        Spacer(Modifier.height(8.dp))
        Txt(label, Buzzer.type.subheadMedium, color = if (on) c.label else c.secondaryLabel)
    }
}

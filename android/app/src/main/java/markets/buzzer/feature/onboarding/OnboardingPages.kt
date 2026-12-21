package markets.buzzer.feature.onboarding

import markets.buzzer.ui.theme.LocalMotion
import markets.buzzer.ui.components.TintButton
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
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
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import markets.buzzer.ui.components.AreaChart
import markets.buzzer.ui.components.CheckBadge
import markets.buzzer.ui.components.DeltaChip
import markets.buzzer.ui.components.LiveTag
import markets.buzzer.feature.intro.rememberHeroTeams
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.pct
import markets.buzzer.ui.theme.Buzzer
import kotlin.random.Random

val SPORTS = listOf("football" to "Football", "nba" to "NBA", "nfl" to "NFL", "tennis" to "Tennis")

@Composable
fun PageText(title: String, body: String? = null) {
    Column(Modifier.widthIn(max = 342.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Txt(title, Buzzer.type.superTitle, align = TextAlign.Center)
        body?.let {
            Spacer(Modifier.height(8.dp))
            Txt(it, Buzzer.type.subhead, color = Buzzer.colors.secondaryLabel, align = TextAlign.Center)
        }
    }
}

/** 220dp app tile with a disc inside, as on the welcome page. */
@Composable
fun HeroTile(discModifier: Modifier = Modifier) {
    val (away, home) = rememberHeroTeams()
    val c = Buzzer.colors
    Box(
        Modifier.size(220.dp).clip(RoundedCornerShape(50.dp)).background(Brush.verticalGradient(listOf(c.amuletTop, c.amuletBottom))),
        contentAlignment = Alignment.Center,
    ) { VinylDisc(away, home, 150.dp, discModifier) }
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
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            RollingText(pct(points.last()), points.last(), Buzzer.type.display)
            DeltaChip(points.last() - points[points.size - 2])
            Spacer(Modifier.weight(1f))
            LiveTag()
        }
        AreaChart(points, Modifier.fillMaxWidth().height(96.dp))
    }
}

/** "Tap Yes or No": the two buttons take turns being pressed, as a thumb would. */
@Composable
fun TradeDemo() {
    val (away, home) = rememberHeroTeams()
    val reduced = LocalMotion.current.reduced
    var yes by remember { mutableStateOf(true) }
    LaunchedEffect(reduced) { if (!reduced) while (true) { delay(1_300); yes = !yes } }
    val pressYes by animateFloatAsState(if (yes) 0.94f else 1f, spring(dampingRatio = 0.45f, stiffness = 500f), label = "yes")
    val pressNo by animateFloatAsState(if (!yes) 0.94f else 1f, spring(dampingRatio = 0.45f, stiffness = 500f), label = "no")
    Column(Modifier.widthIn(max = 342.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(24.dp)) {
        VinylDisc(away, home, 150.dp)
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            TintButton("Yes 64\u00A2", up = true, onClick = {}, modifier = Modifier.weight(1f).graphicsLayer { scaleX = pressYes; scaleY = pressYes }, large = true)
            TintButton("No 36\u00A2", up = false, onClick = {}, modifier = Modifier.weight(1f).graphicsLayer { scaleX = pressNo; scaleY = pressNo }, large = true)
        }
    }
}

/** "The AI settles": the record slows to a stop and a check lands on it. */
@Composable
fun SettleDemo() {
    val (away, home) = rememberHeroTeams()
    val reduced = LocalMotion.current.reduced
    var settled by remember { mutableStateOf(reduced) }
    LaunchedEffect(Unit) { while (!reduced) { delay(1_800); settled = !settled } }
    val pop by animateFloatAsState(if (settled) 1f else 0f, spring(dampingRatio = 0.5f, stiffness = 300f), label = "check")
    Box(Modifier.size(200.dp), contentAlignment = Alignment.Center) {
        VinylDisc(away, home, 180.dp, spin = !settled)
        Box(Modifier.align(Alignment.TopEnd).graphicsLayer { scaleX = pop * 1.6f; scaleY = pop * 1.6f; alpha = pop }) { CheckBadge() }
    }
}

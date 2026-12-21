package markets.buzzer.feature.onboarding

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.zIndex
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import kotlinx.coroutines.delay
import markets.buzzer.data.api.Team
import markets.buzzer.ui.components.CheckBadge
import markets.buzzer.ui.components.DeltaChip
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.pct
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.shared
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

/** Headings stay at four words or fewer; the optional line is one short sentence. */
@Composable
fun PageTitle(title: String, line: String? = null) {
    Column(Modifier.widthIn(max = 342.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Txt(title, Buzzer.type.superTitle, align = TextAlign.Center)
        line?.let { Txt(it, Buzzer.type.subhead, Modifier.padding(top = 8.dp), color = Buzzer.colors.secondaryLabel, align = TextAlign.Center) }
    }
}

/** Plain casts for the side discs of the hook row. */
private val SIDE_DISCS = listOf(Team(abbr = "LAL"), Team(abbr = "MIA"))

/** Three discs spin in on a stagger while the price ticks through the real replay. */
@Composable
fun HookPage(replay: PracticeReplay) {
    val reduced = LocalMotion.current.reduced
    var i by remember { mutableIntStateOf(0) }
    LaunchedEffect(Unit) { while (!reduced) { delay(140); i = (i + 1) % replay.points.size.coerceAtLeast(1) } }
    val p = replay.points.getOrNull(i)?.p ?: 0.5
    val prev = replay.points.getOrNull(i - 1)?.p ?: p
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(32.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy((-18).dp)) {
            SpinIn(0) { VinylDisc(null, SIDE_DISCS[0], 96.dp, momentum = p - prev) }
            SpinIn(1, Modifier.zIndex(1f)) { VinylDisc(replay.away, replay.home, 150.dp, Modifier.shared("hero-disc", root = true), momentum = (p - prev) * 3, league = replay.league) }
            SpinIn(2) { VinylDisc(null, SIDE_DISCS[1], 96.dp, momentum = p - prev) }
        }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            RollingText(pct(p), p, Buzzer.type.display)
            DeltaChip(p - prev)
        }
        PageTitle("Every play moves the price")
    }
}

/** Rolls in from the side with a quarter turn, [index] steps later than the first. */
@Composable
private fun SpinIn(index: Int, modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val reduced = LocalMotion.current.reduced
    val t = remember { Animatable(if (reduced) 1f else 0f) }
    LaunchedEffect(Unit) { t.animateTo(1f, tween(700, delayMillis = index * 120)) }
    Box(modifier.graphicsLayer {
        val k = t.value
        translationX = (1 - k) * 220.dp.toPx()
        rotationZ = (1 - k) * 90f
        alpha = k
    }) { content() }
}

@Composable
fun SportsPage(picked: Set<String>, onToggle: (String) -> Unit) {
    Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        PageTitle("Pick your sports")
        LEAGUES.chunked(2).forEach { row ->
            Row(Modifier.widthIn(max = 420.dp).fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                row.forEach { l -> Tile(l.name, l.logo, l.slug in picked, Modifier.weight(1f), 104.dp, 44.dp) { onToggle(l.slug) } }
                if (row.size == 1) Box(Modifier.weight(1f))
            }
        }
    }
}

@Composable
fun TeamsPage(state: OnboardingState, onToggle: (String) -> Unit) {
    val leagues = LEAGUES.filter { it.slug in state.leagues && it.hasTeams }
    Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        PageTitle("Pick your teams", "${state.teams.size} of $MAX_TEAMS")
        leagues.forEach { l ->
            Txt(l.name, Buzzer.type.subheadMedium, Modifier.fillMaxWidth().padding(top = 8.dp), color = Buzzer.colors.secondaryLabel)
            val teams = state.teamOptions[l.slug]
            if (teams == null) Spinner()
            else teams.chunked(4).forEach { row ->
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    row.forEach { t ->
                        val key = teamKey(l.slug, t)
                        Tile(t.abbr, t.logo, key in state.teams, Modifier.weight(1f), 84.dp, 36.dp) { onToggle(key) }
                    }
                    repeat(4 - row.size) { Box(Modifier.weight(1f)) }
                }
            }
        }
    }
}

/** A large one-tap tile: logo over the name; picked tiles darken and get a check. */
@Composable
private fun Tile(name: String, logo: String?, on: Boolean, modifier: Modifier, height: Dp, logoSize: Dp, onClick: () -> Unit) {
    val c = Buzzer.colors
    Box(modifier.height(height).clip(RoundedCornerShape(20.dp)).background(if (on) c.shadingDark else c.shading).pressable(onClick = onClick)) {
        Column(Modifier.align(Alignment.Center).padding(8.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
            AsyncImage(logo, null, Modifier.size(logoSize))
            Txt(name, Buzzer.type.footnoteMedium, maxLines = 1)
        }
        if (on) CheckBadge(Modifier.align(Alignment.TopEnd).padding(8.dp))
    }
}

private val SETTLE_STEPS = listOf("ESPN result", "Rollup", "Payout")

/** The oracle path: a line runs from the ESPN result through the rollup to the payout, lighting each stop. */
@Composable
fun SettlePage(replay: PracticeReplay, hero: Boolean) {
    val c = Buzzer.colors
    val reduced = LocalMotion.current.reduced
    val run by rememberInfiniteTransition(label = "settle").animateFloat(
        initialValue = if (reduced) 1f else 0f, targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(2_400, easing = LinearEasing), RepeatMode.Restart), label = "path",
    )
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(32.dp)) {
        Column(
            Modifier.widthIn(max = 342.dp).fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(c.shading).padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            VinylDisc(replay.away, replay.home, 96.dp, if (hero) Modifier.shared("hero-disc", root = true) else Modifier, spin = run < 0.34f, league = replay.league)
            Canvas(Modifier.fillMaxWidth().height(28.dp)) {
                val node = 28.dp.toPx()
                val y = size.height / 2
                val xs = SETTLE_STEPS.indices.map { node / 2 + it * (size.width - node) / (SETTLE_STEPS.size - 1) }
                drawLine(c.shadingDark, Offset(xs.first(), y), Offset(xs.last(), y), 3.dp.toPx(), StrokeCap.Round)
                val head = xs.first() + (xs.last() - xs.first()) * run.coerceAtMost(0.9f) / 0.9f
                drawLine(c.label, Offset(xs.first(), y), Offset(head, y), 3.dp.toPx(), StrokeCap.Round)
                xs.forEach { x ->
                    val lit = head >= x - 1
                    drawRoundRect(if (lit) c.label else c.elevated, Offset(x - node / 2, y - node / 2), Size(node, node), CornerRadius(9.dp.toPx()))
                }
            }
            Row(Modifier.fillMaxWidth()) {
                SETTLE_STEPS.forEachIndexed { i, s ->
                    val align = when (i) { 0 -> TextAlign.Start; SETTLE_STEPS.lastIndex -> TextAlign.End; else -> TextAlign.Center }
                    Txt(s, Buzzer.type.footnoteMedium, Modifier.weight(1f), color = c.secondaryLabel, align = align)
                }
            }
        }
        PageTitle("How it settles", "The oracle reads the final.\nWinners are paid on chain.")
    }
}

@Composable
fun NotifyPage(replay: PracticeReplay, hero: Boolean) {
    val reduced = LocalMotion.current.reduced
    val pop = remember { Animatable(if (reduced) 1f else 0.6f) }
    LaunchedEffect(Unit) { pop.animateTo(1f, spring(dampingRatio = 0.5f, stiffness = 300f)) }
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(32.dp)) {
        Box(Modifier.graphicsLayer { scaleX = pop.value; scaleY = pop.value }) {
            VinylDisc(replay.away, replay.home, 180.dp, if (hero) Modifier.shared("hero-disc", root = true) else Modifier, momentum = 0.04, league = replay.league)
        }
        PageTitle("Turn on alerts", "Price alerts when your team's game moves")
    }
}

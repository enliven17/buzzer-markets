package markets.buzzer.feature.onboarding

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.widthIn
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import markets.buzzer.feature.paywall.ParticleBurst
import markets.buzzer.ui.components.AreaChart
import markets.buzzer.ui.components.DeltaChip
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.ReplayChip
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.TintButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.cents
import markets.buzzer.ui.components.pct
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer

/** The peak: buy a side of a real finished game with fake money, watch 30 seconds of it, see what it would have paid. */
@Composable
fun PracticePage(practice: Practice, replay: PracticeReplay, onPick: (String) -> Unit, onRetry: () -> Unit) {
    val c = Buzzer.colors
    val t = Buzzer.type
    val pt = replay.points.getOrNull(practice.index)
    val yes = practice.yesPrice(replay)
    val prev = replay.points.getOrNull(practice.index - 1)?.p ?: yes
    Column(Modifier.widthIn(max = 342.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(20.dp)) {
        Box(contentAlignment = Alignment.Center) {
            VinylDisc(replay.away, replay.home, 150.dp, momentum = if (practice.phase == Phase.Playing) (yes - prev) * 4 else 0.0, spin = practice.phase != Phase.Result, league = replay.league)
            if (practice.phase == Phase.Result && practice.won(replay)) ParticleBurst(true, Modifier.matchParentSize())
        }
        when (practice.phase) {
            Phase.Pick -> {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Txt("Try a practice trade", t.superTitle, align = TextAlign.Center)
                    Txt(replay.question, t.bodyMedium, color = c.secondaryLabel, align = TextAlign.Center)
                }
                Txt("Fake \$10, no wallet", t.footnoteMedium, color = c.tertiaryLabel)
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    TintButton("Yes ${cents(yes)}", up = true, onClick = { onPick("yes") }, modifier = Modifier.weight(1f), large = true)
                    TintButton("No ${cents(1 - yes)}", up = false, onClick = { onPick("no") }, modifier = Modifier.weight(1f), large = true)
                }
            }
            Phase.Playing -> {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    ReplayChip(label = "PRACTICE")
                    Txt("${replay.away.abbr} ${pt?.a ?: 0} : ${pt?.h ?: 0} ${replay.home.abbr}", t.title)
                    Txt(pt?.let { clock(it) }.orEmpty(), t.footnote, color = c.tertiaryLabel)
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    RollingText(pct(yes), yes, t.display)
                    DeltaChip(yes - prev)
                }
                AreaChart(replay.points.take(practice.index + 1).map { it.p }, Modifier.fillMaxWidth().height(72.dp))
                // Fixed height so captions of different lengths never push the page around.
                Txt(practice.caption(replay).orEmpty(), t.subhead, Modifier.heightIn(min = 40.dp), color = c.secondaryLabel, align = TextAlign.Center, maxLines = 2)
            }
            Phase.Result -> Result(practice, replay, onRetry)
        }
    }
}

@Composable
private fun Result(practice: Practice, replay: PracticeReplay, onRetry: () -> Unit) {
    val c = Buzzer.colors
    val won = practice.won(replay)
    val haptics = LocalHapticFeedback.current
    LaunchedEffect(Unit) { haptics.performHapticFeedback(if (won) HapticFeedbackType.Confirm else HapticFeedbackType.Reject) }
    val last = replay.points.last()
    Txt("Final: ${replay.away.abbr} ${last.a} : ${last.h} ${replay.home.abbr}", Buzzer.type.subheadMedium, color = c.secondaryLabel)
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Txt(if (won) "You'd have made" else "You'd have lost", Buzzer.type.superTitle)
        val money = practice.profit(replay)
        Txt(usd(kotlin.math.abs(money)), Buzzer.type.display, color = if (won) c.upText else c.downText)
    }
    if (!won) GhostButton("Try again", onRetry)
}

/** "Q3 4:12", or "OT 0:31" past the fourth quarter. */
internal fun clock(p: ReplayPoint) = "${if (p.q > 4) "OT" else "Q${p.q}"} ${p.c}"

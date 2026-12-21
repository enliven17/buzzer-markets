package markets.buzzer.feature.live

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import markets.buzzer.data.api.Game
import markets.buzzer.data.prefs.Session
import markets.buzzer.LocalApp
import markets.buzzer.ui.components.CheckBadge
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.shared
import markets.buzzer.ui.theme.Buzzer

enum class Task(val label: String) { Practice("Practice trade"), Connect("Connect Phantom"), Bet("Place your first live bet") }

/** The Live checklist after onboarding. Practice is pre-ticked as a head start; the rest follow real actions. */
@Immutable
data class Checklist(val on: Boolean, val connected: Boolean, val bet: Boolean) {
    fun done(t: Task) = when (t) {
        Task.Practice -> true
        Task.Connect -> connected
        Task.Bet -> bet
    }

    val complete get() = Task.entries.all(::done)
    val visible get() = on && !complete
}

fun checklist(s: Session) = Checklist(on = s.checklist, connected = s.owner != null, bet = s.firstBet)

/**
 * Board order: games of a picked team first, then picked leagues, then picked sports (older installs saved sports
 * only), then the rest. Lower is earlier.
 */
fun boardRank(g: Game?, s: Session): Int = when {
    g == null -> 3
    s.teams.any { it == "${g.league}:${g.home.abbr.uppercase()}" || it == "${g.league}:${g.away.abbr.uppercase()}" } -> 0
    g.league in s.leagues -> 1
    sportKey(g) in s.sports -> 2
    else -> 3
}

@Composable
fun ChecklistCard(list: Checklist, onTask: (Task) -> Unit, onDismiss: () -> Unit) {
    val c = Buzzer.colors
    AnimatedVisibility(list.visible, exit = fadeOut() + shrinkVertically()) {
        Column(
            Modifier.padding(horizontal = 24.dp, vertical = 12.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                // The practice disc lands here from the last onboarding step.
                val r = LocalApp.current.practiceReplay
                Box(Modifier.size(40.dp), contentAlignment = Alignment.Center) { VinylDisc(r.away, r.home, 40.dp, Modifier.shared("hero-disc", root = true)) }
                Txt("Get started", Buzzer.type.title, Modifier.weight(1f))
                GhostButton("Dismiss", onDismiss)
            }
            Task.entries.forEach { t ->
                val done = list.done(t)
                Row(
                    Modifier.fillMaxWidth().heightIn(min = 44.dp).clip(RoundedCornerShape(12.dp))
                        .then(if (done) Modifier else Modifier.pressable { onTask(t) }),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    if (done) CheckBadge() else Box(Modifier.size(24.dp).clip(RoundedCornerShape(7.dp)).background(c.shadingDark))
                    Txt(t.label, Buzzer.type.subheadMedium, color = if (done) c.secondaryLabel else c.label)
                }
            }
        }
    }
}

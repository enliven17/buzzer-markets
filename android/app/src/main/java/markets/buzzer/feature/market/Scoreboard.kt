package markets.buzzer.feature.market

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Team
import markets.buzzer.ui.components.LiveDot
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.clockTime
import markets.buzzer.ui.components.score
import markets.buzzer.ui.components.teamColor
import markets.buzzer.ui.theme.Buzzer

@Composable
fun Scoreboard(g: Game, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    Column(
        modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            TeamColumn(g.away, Modifier.weight(1f))
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Txt(if (g.state == "pre") "vs" else "${score(g.away.score)} - ${score(g.home.score)}", Buzzer.type.superTitle)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    if (g.live) LiveDot()
                    Txt(
                        when (g.state) { "in" -> g.clock; "post" -> "Final"; else -> clockTime(g.start) },
                        Buzzer.type.footnoteMedium,
                        color = c.secondaryLabel,
                    )
                }
            }
            TeamColumn(g.home, Modifier.weight(1f))
        }
        g.lastEvent?.takeIf { it.isNotBlank() }?.let {
            Txt(it, Buzzer.type.footnote, color = c.secondaryLabel, align = TextAlign.Center, maxLines = 2)
        }
    }
}

@Composable
private fun TeamColumn(t: Team, modifier: Modifier) {
    val c = Buzzer.colors
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Box(Modifier.size(48.dp).clip(CircleShape).background(teamColor(t.color) ?: c.shadingDark), contentAlignment = Alignment.Center) {
            t.logo?.let { AsyncImage(it, null, Modifier.size(32.dp)) }
        }
        Txt(t.abbr.ifBlank { t.name }, Buzzer.type.subheadMedium, maxLines = 1)
    }
}

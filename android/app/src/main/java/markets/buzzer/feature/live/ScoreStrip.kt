package markets.buzzer.feature.live

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Team
import markets.buzzer.ui.components.LiveTag
import markets.buzzer.ui.components.ReplayChip
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.clockTime
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.score
import markets.buzzer.ui.theme.Buzzer

/** Horizontal strip of game tiles, in-play first. */
@Composable
fun ScoreStrip(games: List<Pair<String, Game>>, onOpen: (String) -> Unit) {
    LazyRow(contentPadding = PaddingValues(horizontal = 24.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        // A game with two markets (regulation and added time) shows one tile; duplicate keys crash LazyRow.
        items(games.distinctBy { it.second.key }, key = { it.second.key }) { (id, g) -> GameTile(g) { onOpen(id) } }
    }
}

@Composable
private fun GameTile(g: Game, onClick: () -> Unit) {
    val c = Buzzer.colors
    Column(
        Modifier.width(152.dp).clip(RoundedCornerShape(20.dp)).background(c.shading).pressable(onClick = onClick).padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            val status = when (g.state) {
                "in" -> g.clock
                "post" -> "Final"
                else -> clockTime(g.start)
            }
            Txt(if (g.key.startsWith("replay:")) status else "${g.leagueName} $status", Buzzer.type.footnote, Modifier.weight(1f, fill = false), color = c.secondaryLabel, maxLines = 1)
            if (g.key.startsWith("replay:")) ReplayChip() else if (g.live) LiveTag()
        }
        TeamLine(g.away, g.state != "pre")
        TeamLine(g.home, g.state != "pre")
    }
}

@Composable
private fun TeamLine(t: Team, showScore: Boolean) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Txt(t.abbr.ifBlank { t.name }, Buzzer.type.subheadMedium, Modifier.weight(1f), maxLines = 1)
        if (showScore) Txt(score(t.score), Buzzer.type.subheadMedium)
    }
}

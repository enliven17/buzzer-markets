package markets.buzzer.feature.market

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import markets.buzzer.data.api.EspnSummary
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Team
import markets.buzzer.ui.components.LiveTag
import markets.buzzer.ui.components.TeamDisc
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.clockTime
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.score
import markets.buzzer.ui.theme.Buzzer

/** Score card: bare logos on the surface, both scores, and "LIVE 79'" as plain red text. */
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
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                if (g.state == "pre") Txt("vs", Buzzer.type.superTitle, color = c.secondaryLabel)
                else Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                    Txt(score(g.away.score), Buzzer.type.superTitle)
                    Txt(score(g.home.score), Buzzer.type.superTitle)
                }
                when (g.state) {
                    "in" -> LiveTag(clock = g.clock)
                    "post" -> Txt("Final", Buzzer.type.footnoteMedium, color = c.secondaryLabel)
                    else -> Txt(clockTime(g.start), Buzzer.type.footnoteMedium, color = c.secondaryLabel)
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
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Box(Modifier.size(44.dp), contentAlignment = Alignment.Center) { t.logo?.let { AsyncImage(it, null, Modifier.size(44.dp)) } }
        Txt(t.abbr.ifBlank { t.name }, Buzzer.type.subheadMedium, maxLines = 1)
    }
}

/** ESPN team stats as mirrored bars: away grows left, home grows right, the larger side drawn in full ink. */
@Composable
fun StatBars(s: EspnSummary, g: Game, modifier: Modifier = Modifier) {
    if (s.stats.isEmpty()) return
    val c = Buzzer.colors
    val t = Buzzer.type
    Column(modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row {
            Txt(g.away.abbr, t.footnoteMedium, Modifier.weight(1f), color = c.secondaryLabel)
            Txt(g.home.abbr, t.footnoteMedium, color = c.secondaryLabel)
        }
        s.stats.forEach { p ->
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Txt(p.awayText, t.subheadMedium, Modifier.weight(1f))
                    Txt(p.label, t.footnote, color = c.secondaryLabel)
                    Txt(p.homeText, t.subheadMedium, Modifier.weight(1f), align = TextAlign.End)
                }
                val top = maxOf(p.away, p.home).takeIf { it > 0 } ?: 1.0
                Canvas(Modifier.fillMaxWidth().height(6.dp)) {
                    val mid = size.width / 2
                    val r = CornerRadius(2.dp.toPx())
                    val aw = (mid * p.away / top).toFloat()
                    val hw = (mid * p.home / top).toFloat()
                    val gap = 2.dp.toPx()
                    drawRoundRect(c.tertiaryLabel.copy(alpha = 0.25f), cornerRadius = r)
                    drawRoundRect(if (p.away >= p.home) c.label else c.tertiaryLabel, androidx.compose.ui.geometry.Offset(mid - aw, 0f), Size((aw - gap).coerceAtLeast(0f), size.height), r)
                    drawRoundRect(if (p.home >= p.away) c.label else c.tertiaryLabel, androidx.compose.ui.geometry.Offset(mid + gap, 0f), Size((hw - gap).coerceAtLeast(0f), size.height), r)
                }
            }
        }
    }
}

/** Last five results per side as squircle squares: won in up colour, lost in down colour, drawn in grey. */
@Composable
fun FormSquares(s: EspnSummary, g: Game, modifier: Modifier = Modifier) {
    if (s.awayForm.isEmpty() && s.homeForm.isEmpty()) return
    val c = Buzzer.colors
    Column(modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        listOf(g.away to s.awayForm, g.home to s.homeForm).forEach { (team, form) ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Txt(team.abbr, Buzzer.type.subheadMedium, Modifier.width(56.dp), maxLines = 1)
                form.forEach { r ->
                    val (fill, ink) = when (r) {
                        "W" -> c.up to c.background
                        "L" -> c.down to c.background
                        else -> c.tertiaryLabel.copy(alpha = 0.35f) to c.label
                    }
                    Box(Modifier.size(26.dp).clip(RoundedCornerShape(8.dp)).background(fill), contentAlignment = Alignment.Center) {
                        Txt(r, Buzzer.type.footnoteMedium, color = ink)
                    }
                }
            }
        }
    }
}

/** Other games on the board as a row of disc tiles. */
@Composable
fun MoreGames(games: List<Pair<String, Game>>, open: (String) -> Unit, modifier: Modifier = Modifier) {
    if (games.isEmpty()) return
    val c = Buzzer.colors
    Row(modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        games.forEach { (id, g) ->
            Column(
                Modifier.width(132.dp).clip(RoundedCornerShape(20.dp)).background(c.shading).pressable { open(id) }.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                TeamDisc(g.away, g.home, 56.dp, spin = g.live)
                Txt("${g.away.abbr} v ${g.home.abbr}", Buzzer.type.subheadMedium, maxLines = 1)
                if (g.live) LiveTag(clock = g.clock)
                else Txt(if (g.state == "post") "Final" else clockTime(g.start), Buzzer.type.footnote, color = c.secondaryLabel, maxLines = 1)
            }
        }
    }
}

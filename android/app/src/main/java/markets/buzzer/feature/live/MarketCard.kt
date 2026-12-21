package markets.buzzer.feature.live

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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import markets.buzzer.feature.market.closedStatus
import markets.buzzer.ui.components.Chip
import markets.buzzer.ui.components.LiveTag
import markets.buzzer.ui.components.priceFlash
import markets.buzzer.ui.components.shared
import markets.buzzer.ui.components.ReplayChip
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.TeamDisc
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.cents
import markets.buzzer.ui.components.clockTime
import markets.buzzer.ui.components.delta
import markets.buzzer.ui.components.pct
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.score
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer

/** Feed article: header row, disc card, Yes/No price chips. */
@Composable
fun MarketCard(card: FeedCard, modifier: Modifier = Modifier, onOpen: (side: String?) -> Unit) {
    val c = Buzzer.colors
    val t = Buzzer.type
    val m = card.market
    val g = card.game
    // The live model price follows the game; fall back to the last traded price.
    val p = m.yesPrice
    Column(modifier.fillMaxWidth()) {
        Row(
            Modifier.heightIn(min = 48.dp).padding(horizontal = 20.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Box(Modifier.size(24.dp).clip(RoundedCornerShape(7.dp)).background(c.shading)) {
                g?.home?.logo?.let { AsyncImage(it, null, Modifier.size(24.dp)) }
            }
            Txt(g?.leagueName ?: m.category.replaceFirstChar { it.uppercase() }, t.subheadMedium, maxLines = 1)
            when {
                g?.live == true -> {
                    LiveTag(clock = g.clock)
                    Txt("${score(g.away.score)} : ${score(g.home.score)}", t.footnote, color = c.tertiaryLabel, maxLines = 1)
                    if (card.replay) ReplayChip()
                    card.late?.let { ReplayChip(label = it) }
                }
                card.replay || card.late != null -> {
                    if (card.replay) ReplayChip()
                    card.late?.let { ReplayChip(label = it) }
                }
                g != null && g.state == "pre" -> Txt("Starts ${clockTime(g.start)}", t.footnote, color = c.tertiaryLabel)
                g?.state == "post" -> Txt("Final", t.footnote, color = c.tertiaryLabel)
            }
        }
        Row(
            Modifier
                .padding(horizontal = 20.dp)
                .fillMaxWidth()
                .clip(RoundedCornerShape(24.dp))
                .background(c.shading)
                .pressable { onOpen(null) }
                .padding(8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            TeamDisc(g?.away, g?.home, modifier = Modifier.shared("disc-${m.id}"), momentum = card.momentum, league = g?.leagueName)
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Txt(m.question, t.bodyMedium)
                Txt("${usd(m.volume)} vol, closes ${clockTime(m.closeTime)}", t.subhead, color = c.secondaryLabel, maxLines = 1)
            }
            Column(Modifier.padding(end = 8.dp).priceFlash(p).padding(4.dp), horizontalAlignment = Alignment.End) {
                RollingText(pct(p), p, t.title, Modifier.shared("price-${m.id}", bounds = true))
                Txt(delta(m.change24h), t.footnoteMedium, color = if (m.change24h >= 0) c.upText else c.downText)
            }
        }
        // Finished games offer no buy chips; the card itself still opens the market.
        if (closedStatus(m, g) == null) Row(Modifier.heightIn(min = 48.dp).padding(horizontal = 20.dp, vertical = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Chip("Yes ${cents(p)}", c.upTint, c.upText, onClick = { onOpen("yes") })
            Chip("No ${cents(1 - p)}", c.downTint, c.downText, onClick = { onOpen("no") })
        }
    }
}

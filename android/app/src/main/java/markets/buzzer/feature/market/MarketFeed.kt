package markets.buzzer.feature.market

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Quote
import markets.buzzer.data.api.Trade
import markets.buzzer.data.chain.Activity
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.ago
import markets.buzzer.ui.components.clockTime
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import java.util.Locale

/** Price in cents with one decimal, "19.4¢", for fills where whole cents hide the slippage. */
internal fun cents1(p: Double) = String.format(Locale.US, "%.1f\u00A2", p * 100)

/** Volume, liquidity, traders and close time, two by two. */
@Composable
fun MarketStats(m: Market) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            StatTile("Volume", usd(m.volume), Modifier.weight(1f))
            StatTile("Liquidity", usd(m.liquidity), Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            StatTile("Traders", m.traders.toLong().toString(), Modifier.weight(1f))
            StatTile("Closes", clockTime(m.closeTime), Modifier.weight(1f))
        }
    }
}

@Composable
private fun StatTile(label: String, value: String, modifier: Modifier) {
    val c = Buzzer.colors
    Column(modifier.clip(RoundedCornerShape(16.dp)).background(c.shading).padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Txt(label, Buzzer.type.footnote, color = c.secondaryLabel, maxLines = 1)
        Txt(value, Buzzer.type.title, maxLines = 1)
    }
}

/** What each order size fills at on the picked side: average price, where it leaves the price, and the payout. */
@Composable
fun Depth(side: String, rows: List<Pair<Int, Quote>>) {
    if (rows.isEmpty()) return
    val c = Buzzer.colors
    val t = Buzzer.type
    val ink = if (side == "yes") c.upText else c.downText
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row {
            Txt("Size", t.footnote, Modifier.width(56.dp), color = c.secondaryLabel)
            Txt("Avg", t.footnote, Modifier.weight(1f), color = c.secondaryLabel)
            Txt("Moves to", t.footnote, Modifier.weight(1f), color = c.secondaryLabel)
            Txt("Pays", t.footnote, Modifier.weight(1f), color = c.secondaryLabel, align = TextAlign.End)
        }
        rows.forEach { (usdIn, q) ->
            Row {
                Txt("$$usdIn", t.subheadMedium, Modifier.width(56.dp))
                Txt(cents1(q.avgPrice), t.subheadMedium, Modifier.weight(1f), color = ink)
                Txt(cents1(q.priceAfter), t.subhead, Modifier.weight(1f), color = c.secondaryLabel)
                Txt(usd(q.payoutIfWin), t.subheadMedium, Modifier.weight(1f), align = TextAlign.End)
            }
        }
    }
}

/** Latest trades on this market; the short signature opens the rollup explorer. */
@Composable
fun TradeFeed(trades: List<Trade>) {
    if (trades.isEmpty()) return
    val c = Buzzer.colors
    val t = Buzzer.type
    val uri = LocalUriHandler.current
    Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(vertical = 6.dp)) {
        trades.take(12).forEach { tr ->
            val yes = tr.side == "yes"
            Row(
                Modifier.fillMaxWidth().then(tr.sig?.let { s -> Modifier.pressable { runCatching { uri.openUri(Activity(s, 0, "", rollup = true).explorer) } } } ?: Modifier)
                    .padding(horizontal = 16.dp, vertical = 9.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Txt(when (tr.kind) { "close" -> "Sold"; "liquidation" -> "Liquidated"; else -> "Bought" }, t.subhead, color = c.secondaryLabel)
                Txt(if (yes) "Yes" else "No", t.subheadMedium, color = if (yes) c.upText else c.downText)
                Txt(usd(tr.amount), t.subheadMedium, Modifier.weight(1f), maxLines = 1)
                Txt(cents1(tr.price), t.footnote, color = c.secondaryLabel)
                Txt(tr.sig?.let { "${it.take(4)} ${it.takeLast(4)}" } ?: tr.trader, t.footnote.copy(fontFamily = FontFamily.Monospace), color = c.tertiaryLabel, maxLines = 1)
                Txt(ago(tr.t), t.footnote, color = c.tertiaryLabel)
            }
        }
    }
}

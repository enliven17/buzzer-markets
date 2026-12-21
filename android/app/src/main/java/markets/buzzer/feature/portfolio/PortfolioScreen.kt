package markets.buzzer.feature.portfolio

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.runtime.remember
import markets.buzzer.ui.components.DiscRefresh
import markets.buzzer.ui.components.staggerIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.feature.live.FinishSetupCard
import markets.buzzer.ui.components.Chip
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PlainDisc
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.SectionLabel
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.TintButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import java.util.Locale

@Composable
fun PortfolioScreen(owner: String, openMarket: (String, String?) -> Unit, browse: () -> Unit) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = "portfolio-$owner") { PortfolioViewModel(app, owner) }
    val ui by vm.ui.collectAsStateWithLifecycle()
    val c = Buzzer.colors
    val t = Buzzer.type

    val seen = remember { mutableSetOf<Any>() }
    DiscRefresh(ui.refreshing, { vm.refresh() }, Modifier.statusBarsPadding()) { LazyColumn(Modifier.fillMaxSize()) {
        item { Header("[portfolio]") }
        item {
            Column(Modifier.padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Txt("Trading balance", t.subhead, color = c.secondaryLabel)
                RollingText(usd(ui.balance), ui.balance, t.display)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    val up = ui.realizedPnl >= 0
                    Chip((if (up) "+" else "-") + usd(kotlin.math.abs(ui.realizedPnl)), if (up) c.upTint else c.downTint, if (up) c.upText else c.downText)
                    Txt("realized", t.footnote, color = c.secondaryLabel)
                }
                ErrorLine(ui.error)
            }
        }
        item { FinishSetupCard(owner) }
        item { SectionLabel("[open]", Modifier.padding(top = 16.dp)) }
        when {
            ui.loading -> item { Box(Modifier.fillMaxWidth().padding(48.dp), Alignment.Center) { Spinner() } }
            ui.holdings.isEmpty() -> item { EmptyState(browse) }
            else -> itemsIndexed(ui.holdings, key = { _, it -> it.key }) { i, h ->
                HoldingRow(
                    modifier = Modifier.staggerIn(h.key, i, seen),
                    h = h,
                    busy = ui.busy == h.key,
                    enabled = ui.busy == null,
                    onOpen = { openMarket(h.position.marketId.toString(), null) },
                    onAction = { if (h.resolved) vm.claim(sender, h) else vm.close(sender, h) },
                )
            }
        }
    } }
}

@Composable
private fun HoldingRow(modifier: Modifier, h: Holding, busy: Boolean, enabled: Boolean, onOpen: () -> Unit, onAction: () -> Unit) {
    val c = Buzzer.colors
    val t = Buzzer.type
    val p = h.position
    val side = p.side.replaceFirstChar(Char::uppercase)
    Row(
        modifier.padding(horizontal = 20.dp, vertical = 6.dp).fillMaxWidth().clip(RoundedCornerShape(24.dp)).background(c.shading)
            .pressable(onClick = onOpen).padding(8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        PlainDisc(56.dp)
        Column(Modifier.weight(1f)) {
            Txt(h.market?.question ?: "Market ${p.marketId}", t.subheadMedium, maxLines = 2)
            Txt(String.format(Locale.US, "%.2f %s · margin %s", p.shares, side, usd(p.margin)), t.footnote, color = c.secondaryLabel)
        }
        Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Txt(usd(h.value), t.subheadMedium)
            if (h.resolved) PrimaryButton("Claim", onAction, loading = busy, enabled = enabled, large = false)
            else TintButton("Sell", up = false, onClick = onAction, loading = busy, enabled = enabled)
        }
    }
}

@Composable
private fun EmptyState(browse: () -> Unit) {
    val c = Buzzer.colors
    Column(Modifier.fillMaxWidth().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Box(
            Modifier.size(84.dp).drawBehind {
                drawCircle(c.border, style = Stroke(2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 10f))))
            }.clip(CircleShape),
        )
        Txt("No positions yet", Buzzer.type.title)
        Txt("Pick a market and make your first call.", Buzzer.type.subhead, color = c.secondaryLabel, align = TextAlign.Center)
        PrimaryButton("Browse markets", browse, large = false)
    }
}

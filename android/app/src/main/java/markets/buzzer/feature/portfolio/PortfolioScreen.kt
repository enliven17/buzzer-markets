package markets.buzzer.feature.portfolio

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.feature.live.FinishSetupCard
import markets.buzzer.feature.paywall.MembershipSheet
import markets.buzzer.ui.components.DiscRefresh
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.SectionLabel
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.staggerIn
import markets.buzzer.ui.theme.Buzzer
import java.util.TimeZone

private fun nowSec() = System.currentTimeMillis() / 1000

@Composable
private fun rememberNow(): Long {
    var now by remember { mutableLongStateOf(nowSec()) }
    LaunchedEffect(Unit) { while (true) { delay(30_000); now = nowSec() } }
    return now
}

@Composable
fun PortfolioScreen(owner: String?, openMarket: (String, String?) -> Unit, browse: () -> Unit) {
    val now = rememberNow()
    if (owner == null) return PreviewOnly(now, browse)
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = "portfolio-$owner") { PortfolioViewModel(app, owner) }
    val ui by vm.ui.collectAsStateWithLifecycle()
    var selling by remember { mutableStateOf<String?>(null) }
    var membership by remember { mutableStateOf(false) }
    val seen = remember { mutableSetOf<Any>() }
    val open = { h: Holding -> openMarket(h.market?.id ?: h.position.marketId.toString(), null) }

    DiscRefresh(ui.refreshing, { vm.refresh() }, Modifier.statusBarsPadding()) {
        LazyColumn(Modifier.fillMaxSize()) {
            item { Header("[portfolio]") }
            if (ui.loading) item { Skeleton() }
            else {
                item { ValueHeader(ui, now) }
                item { ErrorLine(ui.error, Modifier.padding(horizontal = 24.dp, vertical = 4.dp)) }
                item { Column(Modifier.padding(top = 16.dp)) { StatTiles(ui) } }
                item { FinishSetupCard() }
                item { Column(Modifier.padding(top = 8.dp)) { MembershipRow(passLeft(ui.passExpires, ui.passSecs, now)) { membership = true } } }
                if (ui.holdings.isEmpty()) previewPositions(now, browse)
                else holdings(ui, now, seen, open) { selling = it.key }
                if (ui.activity.isNotEmpty()) {
                    item { SectionLabel("[activity]", Modifier.padding(top = 16.dp)) }
                    item { ActivityList(ui.activity) }
                }
            }
            item { Spacer(Modifier.height(32.dp)) }
        }
    }
    ui.holdings.firstOrNull { it.key == selling }?.let { h ->
        SellSheet(h, ui.busy == h.key, ui.error, onDismiss = { selling = null }) {
            if (h.resolved) vm.claim(sender, h) else if (!h.settling) vm.close(sender, h)
        }
    }
    if (membership) MembershipSheet(null, onDismiss = { membership = false; vm.refresh() })
}

/** Open positions, then settled results grouped by day. */
private fun LazyListScope.holdings(ui: PortfolioUi, now: Long, seen: MutableSet<Any>, open: (Holding) -> Unit, sell: (Holding) -> Unit) {
    if (ui.open.isNotEmpty()) {
        item { SectionLabel("[open]", Modifier.padding(top = 16.dp)) }
        itemsIndexed(ui.open, key = { _, h -> h.key }) { i, h ->
            PositionCard(h, if (ui.preview) Modifier else Modifier.staggerIn(h.key, i, seen), onOpen = { open(h) }, onSell = { sell(h) })
        }
    }
    val days = settledByDay(ui.holdings, TimeZone.getDefault().getOffset(now * 1000) / 1000L)
    if (days.isNotEmpty()) {
        item { SectionLabel("[settled]", Modifier.padding(top = 16.dp)) }
        items(days, key = { "day-${it.first}" }) { (day, list) -> SettledDay(day, list, onClaim = sell) { open(it) } }
    }
}

/** Nothing held yet: sample positions, greyed and labelled, with the way to the live board. */
private fun LazyListScope.previewPositions(now: Long, browse: () -> Unit) {
    val demo = previewPortfolio(now)
    item { PreviewLabel() }
    item { Column(Modifier.graphicsLayer { alpha = 0.45f }) { demo.open.forEach { PositionCard(it, Modifier, {}, {}) } } }
    item { BrowseButton(browse) }
}

/** No wallet: the whole screen as a greyed preview, then browse or connect. */
@Composable
private fun PreviewOnly(now: Long, browse: () -> Unit) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val scope = rememberCoroutineScope()
    var error by remember { mutableStateOf<String?>(null) }
    val demo = remember(now / 3600) { previewPortfolio(now) }
    LazyColumn(Modifier.fillMaxSize().statusBarsPadding()) {
        item { Header("[portfolio]") }
        item { PreviewLabel() }
        item {
            Column(Modifier.graphicsLayer { alpha = 0.45f }, verticalArrangement = Arrangement.spacedBy(16.dp)) {
                ValueHeader(demo, now)
                StatTiles(demo)
                demo.open.forEach { PositionCard(it, Modifier, {}, {}) }
                settledByDay(demo.holdings, 0).forEach { (day, list) -> Column { SettledDay(day, list) {} } }
            }
        }
        item { BrowseButton(browse) }
        item {
            Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp)) {
                ErrorLine(error)
                GhostButton("Connect wallet", { scope.launch { error = runCatching { app.wallet.connect(sender) }.exceptionOrNull()?.message } }, Modifier.fillMaxWidth())
            }
        }
        item { Spacer(Modifier.height(32.dp)) }
    }
}

@Composable
private fun PreviewLabel() = Txt("Preview", Buzzer.type.subheadMedium, Modifier.padding(horizontal = 24.dp, vertical = 8.dp), color = Buzzer.colors.secondaryLabel)

@Composable
private fun BrowseButton(browse: () -> Unit) = PrimaryButton("Browse live games", browse, Modifier.padding(horizontal = 20.dp, vertical = 12.dp).fillMaxWidth())

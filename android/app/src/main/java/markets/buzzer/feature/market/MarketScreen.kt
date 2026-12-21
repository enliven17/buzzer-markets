package markets.buzzer.feature.market

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.feature.paywall.MembershipSheet
import markets.buzzer.feature.paywall.PendingOrder
import markets.buzzer.feature.paywall.SetupViewModel
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.PricePoint
import markets.buzzer.feature.live.isReplay
import markets.buzzer.feature.live.lateLabel
import markets.buzzer.feature.main.MarketRoute
import markets.buzzer.ui.components.BackButton
import markets.buzzer.ui.components.DeltaChip
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.ReplayChip
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.TeamDisc
import markets.buzzer.ui.components.priceFlash
import markets.buzzer.ui.components.shared
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.ago
import markets.buzzer.ui.components.pct
import markets.buzzer.ui.theme.Buzzer

@Composable
fun MarketScreen(route: MarketRoute, back: () -> Unit, open: (String) -> Unit = {}) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = "market-${route.id}") { MarketViewModel(app, route.id, route.side) }
    val setup = viewModel(key = "membership") { SetupViewModel(app) }
    val setupUi by setup.ui.collectAsStateWithLifecycle()
    // Browsing is free; the membership sheet opens only when a bet needs it, and keeps that bet.
    var member by rememberSaveable { mutableStateOf(false) }
    val market by vm.market.collectAsStateWithLifecycle()
    val game by vm.game.collectAsStateWithLifecycle()
    val order by vm.order.collectAsStateWithLifecycle()
    val balance by vm.balance.collectAsStateWithLifecycle()
    // The full order sheet now only opens for a custom amount or leverage; a side picked on a Live card expands the bar.
    var sheet by rememberSaveable { mutableStateOf(false) }
    var expanded by rememberSaveable { mutableStateOf(route.side != null) }
    // Collapsed bar height, so the page always scrolls clear of it. Until measured: the 68dp bar plus the nav inset.
    val navInset = WindowInsets.navigationBars.asPaddingValues().calculateBottomPadding()
    var barHeight by remember { mutableStateOf(0.dp) }
    val density = LocalDensity.current
    val c = Buzzer.colors
    val haptics = LocalHapticFeedback.current
    LaunchedEffect(order.placed, order.error) {
        when {
            order.placed != null -> { haptics.performHapticFeedback(HapticFeedbackType.Confirm); expanded = false }
            order.error != null && !order.quoting -> haptics.performHapticFeedback(HapticFeedbackType.Reject)
        }
    }

    val espn by vm.espn.collectAsStateWithLifecycle()
    val trades by vm.trades.collectAsStateWithLifecycle()
    val depth by vm.depth.collectAsStateWithLifecycle()
    val more by vm.more.collectAsStateWithLifecycle()
    val buy = { if (setupUi.ready) vm.buy(sender) else member = true }

    val m0 = market
    val panelOpen = expanded && m0 != null && closedStatus(m0, game) == null
    BackHandler(enabled = panelOpen) { expanded = false }
    Box(Modifier.fillMaxSize()) {
        Column(Modifier.fillMaxSize().statusBarsPadding()) {
            // The question lives in the pinned bar, so scrolling never clips it under the bar.
            Row(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                BackButton(back)
                Column(Modifier.weight(1f)) {
                    Txt(game?.leagueName?.takeIf { it.isNotBlank() } ?: "Market", Buzzer.type.footnoteMedium, color = c.secondaryLabel, maxLines = 1)
                    // The REPLAY tag already says it, so the title drops the prefix; the question wraps in full.
                    market?.let { Txt(it.question.removePrefix("Replay: ").replaceFirstChar(Char::uppercase), Buzzer.type.bodyMedium) }
                }
                if (isReplay(market, game)) ReplayChip()
                lateLabel(market)?.let { ReplayChip(label = it) }
            }
            val m = market
            if (m == null) {
                Box(Modifier.fillMaxSize(), Alignment.Center) { Spinner() }
                return@Column
            }
            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Row(Modifier.padding(top = 4.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                    val momentum = m.history.takeLast(2).let { if (it.size == 2) it[1].p - it[0].p else 0.0 }
                    TeamDisc(game?.away, game?.home, 132.dp, Modifier.shared("disc-${m.id}"), momentum = momentum, league = game?.leagueName)
                    Column {
                        Txt("chance of Yes", Buzzer.type.footnote, color = c.secondaryLabel)
                        RollingText(pct(m.yesPrice), m.yesPrice, Buzzer.type.display, Modifier.priceFlash(m.yesPrice).shared("price-${m.id}", bounds = true))
                        DeltaChip(m.change24h)
                    }
                }
                game?.let { Scoreboard(it) }
                // A flat series is just a rule across the page; show the chart only once the price has moved. The line always
                // ends at the market price: at the present while open, at the last trade once closed.
                if (m.history.map { it.p }.distinct().size > 1)
                    PriceChart(m.history, PricePoint(if (m.state == "open") System.currentTimeMillis() / 1000 else m.history.last().t, m.yesPrice))
                MarketStats(m)
                val g = game
                val s = espn
                if (g != null && s != null) {
                    Section("[game]") { StatBars(s, g) }
                    FormSquares(s, g)
                }
                if (depth.isNotEmpty()) Section("[depth]") { Depth(order.side, depth) }
                if (trades.isNotEmpty()) Section("[activity]") { TradeFeed(trades) }
                Pulse(m)
                if (m.summary.isNotBlank()) Txt(m.summary, Buzzer.type.subhead, color = c.secondaryLabel)
                if (more.isNotEmpty()) Section("[more games]") { MoreGames(more, open) }
                Spacer(Modifier.height(8.dp + (barHeight.takeIf { it > 0.dp } ?: (68.dp + navInset))))
            }
        }
        // Tapping anywhere above the expanded bar collapses it.
        AnimatedVisibility(panelOpen, enter = fadeIn(), exit = fadeOut()) {
            Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.4f)).pointerInput(Unit) { detectTapGestures { expanded = false } })
        }
        m0?.let { m ->
            OutcomeBar(
                m, game, order, enabled = m.state == "open", expanded = expanded, onExpand = { expanded = it },
                onSide = { side -> vm.setSide(side); expanded = true },
                onAmount = { vm.setAmount(it.toString()) },
                onCustom = { sheet = true },
                onBuy = buy,
                modifier = Modifier.align(Alignment.BottomCenter).onSizeChanged { if (!panelOpen) barHeight = with(density) { it.height.toDp() } },
            )
        }
    }

    val m = market
    // A closed market never opens the order sheet.
    if (sheet && m != null && closedStatus(m, game) == null) OrderSheet(m, order, balance, vm, onBuy = { if (setupUi.ready) vm.buy(sender) else { sheet = false; member = true } }, onDismiss = { sheet = false })
    if (member && m != null) {
        MembershipSheet(
            order = PendingOrder(vm.label(m, game)) { with(app.trader) { submit(vm.request()) } },
            onDismiss = { member = false },
            onPlaced = { member = false; vm.markPlaced() },
        )
    }
    order.placed?.let { msg ->
        AlertDialog(
            onDismissRequest = vm::dismissPlaced,
            containerColor = c.background,
            tonalElevation = 0.dp,
            shape = RoundedCornerShape(20.dp),
            title = { Txt("Order placed", Buzzer.type.superTitle) },
            text = { Txt(msg, Buzzer.type.body, color = c.secondaryLabel) },
            confirmButton = { PrimaryButton("Done", { vm.dismissPlaced(); sheet = false }, Modifier.fillMaxWidth()) },
        )
    }
}

@Composable
private fun Section(label: String, content: @Composable () -> Unit) = Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
    Txt(label, Buzzer.type.subheadMedium, color = Buzzer.colors.secondaryLabel)
    content()
}

/** Oracle and model notes on why the price moved. */
@Composable
private fun Pulse(m: Market) {
    val notes = m.oracleTrail.filter { it.note.isNotBlank() }.takeLast(6).reversed()
    if (notes.isEmpty()) return
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Txt("[pulse]", Buzzer.type.subheadMedium, color = Buzzer.colors.secondaryLabel)
        notes.forEach { n ->
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Txt(ago(n.t), Buzzer.type.footnote, color = Buzzer.colors.tertiaryLabel)
                Txt(n.note, Buzzer.type.footnote, Modifier.weight(1f), maxLines = 3)
            }
        }
    }
}


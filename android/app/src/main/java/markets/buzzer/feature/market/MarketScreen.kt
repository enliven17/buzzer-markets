package markets.buzzer.feature.market

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.data.api.Market
import markets.buzzer.feature.live.isReplay
import markets.buzzer.feature.main.MarketRoute
import markets.buzzer.ui.components.AreaChart
import markets.buzzer.ui.components.BackButton
import markets.buzzer.ui.components.DeltaChip
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.ReplayChip
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.TeamDisc
import markets.buzzer.ui.components.priceFlash
import markets.buzzer.ui.components.shared
import markets.buzzer.ui.components.TintButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.ago
import markets.buzzer.ui.components.cents
import markets.buzzer.ui.components.clockTime
import markets.buzzer.ui.components.pct
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.BuzzerTheme

@Composable
fun MarketScreen(owner: String, route: MarketRoute, back: () -> Unit) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = "market-${route.id}") { MarketViewModel(app, owner, route.id, route.side) }
    val market by vm.market.collectAsStateWithLifecycle()
    val game by vm.game.collectAsStateWithLifecycle()
    val order by vm.order.collectAsStateWithLifecycle()
    val balance by vm.balance.collectAsStateWithLifecycle()
    var sheet by rememberSaveable { mutableStateOf(route.side != null) }
    val c = Buzzer.colors
    val haptics = LocalHapticFeedback.current
    LaunchedEffect(order.placed, order.error) {
        when {
            order.placed != null -> haptics.performHapticFeedback(HapticFeedbackType.Confirm)
            order.error != null && !order.quoting -> haptics.performHapticFeedback(HapticFeedbackType.Reject)
        }
    }

    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            BackButton(back)
            Txt(game?.leagueName?.let { "[$it]".lowercase() } ?: "[market]", Buzzer.type.title, Modifier.weight(1f))
            if (isReplay(market, game)) ReplayChip()
        }
        val m = market
        if (m == null) {
            Box(Modifier.fillMaxSize(), Alignment.Center) { Spinner() }
            return@Column
        }
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(20.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                val momentum = m.history.takeLast(2).let { if (it.size == 2) it[1].p - it[0].p else 0.0 }
                TeamDisc(game?.away, game?.home, 132.dp, Modifier.shared("disc-${m.id}"), momentum = momentum)
                Column {
                    Txt("chance of Yes", Buzzer.type.footnote, color = c.secondaryLabel)
                    RollingText(pct(m.yesPrice), m.yesPrice, Buzzer.type.display, Modifier.priceFlash(m.yesPrice).shared("price-${m.id}", bounds = true))
                    DeltaChip(m.change24h)
                }
            }
            Txt(m.question, Buzzer.type.largeTitle)
            game?.let { Scoreboard(it) }
            val points = remember(m.history) { downsample(m.history.map { it.p } + m.yesPrice) }
            // A flat series is just a rule across the page; show the chart only once the price has moved.
            if (points.distinct().size > 1) AreaChart(points, Modifier.fillMaxWidth().height(180.dp))
            Stats(m)
            Pulse(m)
            if (m.summary.isNotBlank()) Txt(m.summary, Buzzer.type.subhead, color = c.secondaryLabel)
            Spacer(Modifier.height(8.dp))
        }
        Playbar(m, enabled = m.state == "open", onPick = { side -> vm.setSide(side); sheet = true })
    }

    val m = market
    if (sheet && m != null) OrderSheet(m, order, balance, vm, onBuy = { vm.buy(sender) }, onDismiss = { sheet = false })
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
private fun Stats(m: Market) {
    Row(Modifier.fillMaxWidth()) {
        Stat("Volume", usd(m.volume), Modifier.weight(1f))
        Stat("Traders", m.traders.toLong().toString(), Modifier.weight(1f))
        Stat("Closes", clockTime(m.closeTime), Modifier.weight(1f))
    }
}

@Composable
private fun Stat(label: String, value: String, modifier: Modifier) = Column(modifier) {
    Txt(label, Buzzer.type.footnote, color = Buzzer.colors.secondaryLabel)
    Txt(value, Buzzer.type.subheadMedium)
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

/** Dark glass bar above the system bar; opens the order sheet. */
@Composable
private fun Playbar(m: Market, enabled: Boolean, onPick: (String) -> Unit) = BuzzerTheme(dark = true) {
    // Dark glass in both themes, so the buttons use the dark palette for contrast.
    Row(
        Modifier
            .navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 12.dp)
            .fillMaxWidth()
            .clip(RoundedCornerShape(22.dp)) // concentric with the 14dp buttons inside, never a capsule
            .background(Color(0xCC020202))
            .padding(8.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        TintButton("Buy Yes ${cents(m.yesPrice)}", up = true, onClick = { onPick("yes") }, modifier = Modifier.weight(1f), enabled = enabled, large = true)
        TintButton("Buy No ${cents(1 - m.yesPrice)}", up = false, onClick = { onPick("no") }, modifier = Modifier.weight(1f), enabled = enabled, large = true)
    }
}

private fun downsample(v: List<Double>, max: Int = 160): List<Double> {
    if (v.size <= max) return v
    val step = v.size.toDouble() / max
    return List(max) { v[(it * step).toInt()] } + v.last()
}

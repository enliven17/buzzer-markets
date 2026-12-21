package markets.buzzer.feature.live

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import markets.buzzer.ui.components.DiscRefresh
import markets.buzzer.ui.components.staggerIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.feature.paywall.Busy
import markets.buzzer.feature.paywall.SetupSteps
import markets.buzzer.feature.paywall.SetupViewModel
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.SectionLabel
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.theme.Buzzer

@Composable
fun LiveScreen(owner: String?, openMarket: (String, String?) -> Unit) {
    val app = LocalApp.current
    val vm = viewModel { LiveViewModel(app) }
    val ui by vm.ui.collectAsStateWithLifecycle()
    val refreshing by vm.refreshing.collectAsStateWithLifecycle()
    val seen = remember { mutableSetOf<Any>() }
    val sender = LocalSender.current
    val scope = rememberCoroutineScope()
    val onTask = { t: Task ->
        when (t) {
            Task.Connect -> scope.launch { runCatching { app.wallet.connect(sender) } }
            // The first live market, picked teams first since the feed is already in that order.
            Task.Bet -> ui.sections.firstOrNull { it.title == "Live now" }?.cards?.firstOrNull()?.let { openMarket(it.market.id, null) }
            Task.Practice -> Unit
        }
        Unit
    }
    DiscRefresh(refreshing, vm::refresh, Modifier.statusBarsPadding()) { LazyColumn(Modifier.fillMaxSize()) {
        item { Header("[buzzer]") }
        item(key = "checklist") { ChecklistCard(ui.checklist, onTask, vm::dismissChecklist) }
        if (ui.games.isNotEmpty()) item { ScoreStrip(ui.games) { openMarket(it, null) } }
        if (owner != null) item { FinishSetupCard() }
        when {
            ui.loading -> item { Box(Modifier.fillMaxWidth().padding(48.dp), Alignment.Center) { Spinner() } }
            ui.sections.isEmpty() -> item {
                SectionLabel("[live]", Modifier.padding(top = 12.dp))
                Txt("No open markets right now. New ones open as games start.", Buzzer.type.subhead, Modifier.padding(24.dp), color = Buzzer.colors.secondaryLabel)
            }
            else -> ui.sections.forEach { section ->
                item(key = "h-${section.title}") { SectionLabel(section.title, Modifier.padding(top = 12.dp)) }
                itemsIndexed(section.cards, key = { _, it -> it.market.id }) { i, card ->
                    MarketCard(card, Modifier.staggerIn(card.market.id, i, seen)) { side -> openMarket(card.market.id, side) }
                }
            }
        }
    } }
}

/** Shown to a connected wallet until the setup chain is complete, for example when delegation was skipped. */
@Composable
fun FinishSetupCard() {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = "membership") { SetupViewModel(app) }
    val ui by vm.ui.collectAsStateWithLifecycle()
    val r = ui.readiness ?: return
    if (r.complete) return
    val c = Buzzer.colors
    Column(
        Modifier.padding(horizontal = 24.dp, vertical = 12.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Txt("Finish setup", Buzzer.type.title)
        SetupSteps(r, ui.step)
        ErrorLine(ui.error)
        PrimaryButton("Continue", { vm.start(sender) }, Modifier.fillMaxWidth(), loading = ui.busy == Busy.Setup, large = false)
    }
}

package markets.buzzer.feature.paywall

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.SecondaryButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer

private val FEATURES = listOf(
    "Every live game" to "Markets open on in-play games across football, NBA, NFL and tennis.",
    "Millisecond fills" to "Orders settle in a fast lane, so prices keep pace with the play.",
    "Up to 3x leverage" to "Size your call on either side, with the payout shown before you buy.",
)

@Composable
fun PaywallScreen(owner: String) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel(key = owner) { SetupViewModel(app, owner) }
    val ui by vm.ui.collectAsStateWithLifecycle()
    val c = Buzzer.colors
    val t = Buzzer.type

    Column(Modifier.fillMaxSize().systemBarsPadding()) {
        Header("[buzzer]")
        Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 24.dp)) {
            Txt("Trade every live game", t.superTitle)
            Spacer(Modifier.height(8.dp))
            Txt("Our [membership] unlocks live trading on every market. It renews by the period, with no card on file.", t.body, color = c.secondaryLabel)
            Spacer(Modifier.height(32.dp))
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.elevated).padding(horizontal = 24.dp, vertical = 32.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Txt("[membership]", t.superTitle)
                Txt("Full access to live markets.", t.footnote, color = c.secondaryLabel)
                Spacer(Modifier.height(12.dp))
                Txt(priceText(ui.readiness), t.bodyMedium)
                Spacer(Modifier.height(20.dp))
                Column(verticalArrangement = Arrangement.spacedBy(24.dp)) {
                    FEATURES.forEach { (title, body) ->
                        Column {
                            Txt(title, t.bodyMedium)
                            Txt(body, t.footnote, color = c.secondaryLabel)
                        }
                    }
                }
            }
            Spacer(Modifier.height(32.dp))
            Txt("Set up trading", t.title)
            Spacer(Modifier.height(4.dp))
            Txt("One time. Each step asks your wallet to approve.", t.subhead, color = c.secondaryLabel)
            Spacer(Modifier.height(20.dp))
            SetupSteps(ui.readiness, ui.step)
            ui.readiness?.let {
                Spacer(Modifier.height(16.dp))
                Txt("Wallet ${usd(it.chain.walletUsd)} · Trading balance ${usd(it.account.balance)}", t.footnote, color = c.secondaryLabel)
            }
            Spacer(Modifier.height(24.dp))
        }
        Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            ErrorLine(ui.error)
            PrimaryButton("Start membership", { vm.start(sender) }, Modifier.fillMaxWidth(), loading = ui.busy == Busy.Setup, enabled = ui.busy == null)
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                SecondaryButton("Get test funds", vm::faucet, Modifier.weight(1f), loading = ui.busy == Busy.Faucet, enabled = ui.busy == null, large = false)
                GhostButton(if (ui.busy == Busy.Restore) "Checking" else "Restore", vm::restore, Modifier.weight(1f), enabled = ui.busy == null)
            }
        }
    }
}

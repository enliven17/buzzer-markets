package markets.buzzer.feature.profile

import androidx.compose.runtime.setValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.feature.paywall.MembershipSheet
import markets.buzzer.LocalSender
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import markets.buzzer.LocalApp
import markets.buzzer.feature.onboarding.LEAGUES
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.TintButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.dateText
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.shortAddress
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer

@Composable
fun ProfileScreen(owner: String?) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val readiness by app.accounts.readiness.collectAsStateWithLifecycle()
    val session by app.prefs.session.collectAsStateWithLifecycle(initialValue = null)
    val clipboard = LocalClipboardManager.current
    val scope = rememberCoroutineScope()
    val c = Buzzer.colors
    val expires = readiness?.chain?.passExpires
    val sports = session?.leagues.orEmpty().let { picked -> LEAGUES.filter { it.slug in picked }.joinToString { it.name } }
    var membership by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    Column(Modifier.fillMaxSize().statusBarsPadding().verticalScroll(rememberScrollState())) {
        Header("[profile]")
        Column(
            Modifier.padding(horizontal = 24.dp).fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(c.shading).padding(vertical = 8.dp),
        ) {
            owner?.let { InfoRow("Wallet", shortAddress(it), Modifier.pressable { clipboard.setText(AnnotatedString(it)) }) }
            // Buying or extending outside a bet.
            InfoRow("Membership", if (readiness?.hasPass == true && expires != null) "Until ${dateText(expires)}" else "Join", Modifier.pressable { membership = true })
            if (owner != null) {
                InfoRow("Trading balance", usd(readiness?.account?.balance ?: 0.0))
                InfoRow("Live trading", if (readiness?.account?.delegated == true) "On" else "Off")
            }
            InfoRow("Network", "Solana devnet")
            InfoRow("Sports", sports.ifBlank { "All" })
            InfoRow("Replay intro", "Start", Modifier.pressable { scope.launch { app.prefs.replayIntro() } })
        }
        ErrorLine(error, Modifier.padding(horizontal = 24.dp, vertical = 8.dp))
        if (owner == null) {
            PrimaryButton(
                "Connect wallet",
                { scope.launch { error = runCatching { app.wallet.connect(sender) }.exceptionOrNull()?.message } },
                Modifier.padding(horizontal = 24.dp, vertical = 12.dp).fillMaxWidth(),
            )
        } else {
            TintButton(
                "Disconnect",
                up = false,
                large = true,
                onClick = { scope.launch { app.wallet.disconnect() } },
                modifier = Modifier.padding(horizontal = 24.dp, vertical = 12.dp).fillMaxWidth(),
            )
        }
    }
    if (membership) MembershipSheet(order = null, onDismiss = { membership = false })
}

@Composable
private fun InfoRow(label: String, value: String, modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Txt(label, Buzzer.type.subhead, Modifier.weight(1f), color = Buzzer.colors.secondaryLabel)
        Txt(value, Buzzer.type.subheadMedium, maxLines = 1)
    }
}

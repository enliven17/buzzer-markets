package markets.buzzer.feature.profile

import android.app.ActivityManager
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.layout.layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import kotlinx.coroutines.launch
import markets.buzzer.BuildConfig
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.data.Readiness
import markets.buzzer.data.api.Team
import markets.buzzer.data.prefs.BET_AMOUNTS
import markets.buzzer.data.prefs.Session
import markets.buzzer.feature.onboarding.LEAGUES
import markets.buzzer.feature.paywall.MembershipSheet
import markets.buzzer.feature.paywall.PassCard
import markets.buzzer.feature.paywall.addressGroups
import markets.buzzer.feature.paywall.periodLabel
import markets.buzzer.feature.portfolio.PortfolioViewModel
import markets.buzzer.feature.portfolio.passLeft
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.SecondaryButton
import markets.buzzer.ui.components.TintButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.components.shortAddress
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToInt

private const val REPO = "https://github.com/enliven17/buzzer-markets"
private const val LOW_SOL = 0.01
private const val LOW_USD = 10.0

@Composable
fun ProfileScreen(owner: String?) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel { ProfileViewModel(app) }
    val readiness by app.accounts.readiness.collectAsStateWithLifecycle()
    val terms by app.accounts.terms.collectAsStateWithLifecycle()
    val session by app.prefs.session.collectAsStateWithLifecycle(initialValue = null)
    val teams by vm.teams.collectAsStateWithLifecycle()
    val busy by vm.busy.collectAsStateWithLifecycle()
    val error by vm.error.collectAsStateWithLifecycle()
    // Positions with their markets, as Portfolio reads them; only a connected wallet has any.
    val holdings = owner?.let { o -> viewModel(key = "profile-$o") { PortfolioViewModel(app, o) }.ui.collectAsStateWithLifecycle().value.holdings }.orEmpty()
    val context = LocalContext.current
    var membership by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf(false) }
    var resetting by remember { mutableStateOf(false) }
    val s = session ?: Session()

    Column(Modifier.fillMaxSize().statusBarsPadding().verticalScroll(rememberScrollState()).padding(bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(28.dp)) {
        Column {
            Header("[profile]")
            Identity(owner, readiness, busy, onConnect = { vm.connect(sender) }, onFaucet = { o ->
                vm.faucet(o) { Toast.makeText(context, "Test funds added", Toast.LENGTH_SHORT).show() }
            })
            ErrorLine(error, Modifier.padding(horizontal = 24.dp, vertical = 8.dp))
        }
        Membership(owner, readiness, terms?.passPrice, terms?.passSecs) { membership = true }
        Stats(profileStats(holdings))
        Following(s, teams) { editing = true }
        Section("Alerts") { KickoffRow(s.kickoffAlerts) }
        Trading(owner, readiness, s.defaultBet, busy == ProfileBusy.EndSession, onEnd = { owner?.let { vm.endSession(sender, it) } }, onBet = { vm.setDefaultBet(it) })
        AppSection(owner, s.theme, onTheme = { vm.setTheme(it) }, onReset = { resetting = true })
    }

    if (membership) MembershipSheet(order = null, onDismiss = { membership = false; owner?.let(vm::refresh) })
    if (editing) FollowingSheet(s.leagues, s.teams, teams, vm::loadTeams, vm::savePicks) { editing = false }
    if (resetting) ResetDialog(onConfirm = { context.getSystemService(ActivityManager::class.java).clearApplicationUserData() }) { resetting = false }
}

/** The wallet disc with the address on its ring, the address to copy, and the devnet balances. */
@Composable
private fun Identity(owner: String?, readiness: Readiness?, busy: ProfileBusy?, onConnect: () -> Unit, onFaucet: (String) -> Unit) {
    val c = Buzzer.colors
    Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        VinylDisc(null, null, 168.dp, seed = owner ?: "buzzer", print = owner?.let(::addressGroups))
        Spacer(Modifier.height(4.dp))
        if (owner == null) {
            Txt("Not connected", Buzzer.type.title)
            PrimaryButton("Connect", onConnect, Modifier.fillMaxWidth(), loading = busy == ProfileBusy.Connect)
            return@Column
        }
        CopyAddress(owner)
        Txt("Connected with Phantom", Buzzer.type.footnote, color = c.secondaryLabel)
        val sol = readiness?.chain?.walletSol
        val usdHeld = readiness?.chain?.walletUsd
        Row(Modifier.fillMaxWidth().padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Balance(sol?.let { String.format(Locale.US, "%.3f", it) } ?: "", "Devnet SOL", Modifier.weight(1f))
            Balance(usdHeld?.let(::usd) ?: "", "Test USD", Modifier.weight(1f))
        }
        val low = readiness != null && ((sol ?: 0.0) < LOW_SOL || (usdHeld ?: 0.0) < LOW_USD)
        if (low) SecondaryButton("Faucet", { onFaucet(owner) }, Modifier.fillMaxWidth(), loading = busy == ProfileBusy.Faucet)
    }
}

@Composable
private fun CopyAddress(owner: String) {
    val clipboard = LocalClipboardManager.current
    val haptics = LocalHapticFeedback.current
    val context = LocalContext.current
    Row(
        Modifier.clip(RoundedCornerShape(12.dp)).pressable {
            clipboard.setText(AnnotatedString(owner))
            haptics.performHapticFeedback(HapticFeedbackType.Confirm)
            Toast.makeText(context, "Address copied", Toast.LENGTH_SHORT).show()
        }.padding(horizontal = 12.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Txt(addressGroups(owner), Buzzer.type.bodyMedium.copy(fontFamily = FontFamily.Monospace, letterSpacing = 1.sp), maxLines = 1)
        Txt("Copy", Buzzer.type.footnoteMedium, color = Buzzer.colors.secondaryLabel)
    }
}

@Composable
private fun Balance(value: String, label: String, modifier: Modifier) {
    Column(modifier.clip(TileShape).background(Buzzer.colors.shading).padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Txt(value.ifBlank { "0" }, Buzzer.type.superTitle, maxLines = 1)
        Txt(label, Buzzer.type.footnote, color = Buzzer.colors.secondaryLabel)
    }
}

@Composable
private fun Membership(owner: String?, readiness: Readiness?, price: Double?, passSecs: Long?, onOpen: () -> Unit) {
    val c = Buzzer.colors
    val chain = readiness?.chain
    val secs = chain?.passSecs ?: passSecs
    val left = passLeft(chain?.passExpires, secs, System.currentTimeMillis() / 1000)
    Section("Membership") {
        Column(Modifier.fillMaxWidth().padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
            // The card's type and disc are sized for a full-width card, so lay it out at that width and scale the layer.
            Box(Modifier.scaled(342.dp, 0.8f)) {
                PassCard(owner.orEmpty(), chain?.passPrice ?: price, periodLabel(1, secs), active = left != null, expires = chain?.passExpires, passSecs = secs, pending = false)
            }
            if (left != null) {
                val (days, used) = left
                Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                    Txt("$days", Buzzer.type.largeTitle)
                    Txt(if (days == 1L) " day left" else " days left", Buzzer.type.subhead, Modifier.weight(1f), color = c.secondaryLabel)
                }
                Box(Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(3.dp)).background(c.shadingDark)) {
                    Box(Modifier.fillMaxWidth(1f - used).height(6.dp).clip(RoundedCornerShape(3.dp)).background(c.label))
                }
                SecondaryButton("Extend", onOpen, Modifier.fillMaxWidth())
            } else {
                SecondaryButton("Join", onOpen, Modifier.fillMaxWidth())
            }
        }
    }
}

@Composable
private fun Stats(st: ProfileStats) {
    val c = Buzzer.colors
    val none = "None yet"
    Column(Modifier.padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Txt("Your stats", Buzzer.type.title)
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatTile(if (st.markets == 0) none else "${st.markets}", "Markets traded", Modifier.weight(1f))
            StatTile(if (st.settled == 0) none else "${(st.wins * 100.0 / st.settled).roundToInt()}%", "Win rate", Modifier.weight(1f))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatTile(st.bestWin?.let { "+${usd(it)}" } ?: none, "Best win", Modifier.weight(1f), color = if (st.bestWin != null) c.upText else c.label)
            val streak = when {
                st.streak == 0 -> none
                st.streak > 0 -> if (st.streak == 1) "1 win" else "${st.streak} wins"
                else -> if (st.streak == -1) "1 loss" else "${abs(st.streak)} losses"
            }
            StatTile(streak, "Current streak", Modifier.weight(1f), color = when { st.streak > 0 -> c.upText; st.streak < 0 -> c.downText; else -> c.label })
        }
    }
}

@Composable
private fun Following(s: Session, teams: Map<String, List<Team>>, onEdit: () -> Unit) {
    val leagues = LEAGUES.filter { it.slug in s.leagues }.map { it.name to it.logo }
    val picked = s.teams.sorted().map { key ->
        val (league, abbr) = key.substringBefore(':') to key.substringAfter(':')
        abbr to teams[league]?.firstOrNull { it.abbr.equals(abbr, ignoreCase = true) }?.logo
    }
    val tiles = leagues + picked
    Column(Modifier.padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Txt("Following", Buzzer.type.title, Modifier.weight(1f))
            GhostButton("Edit", onEdit)
        }
        if (tiles.isEmpty()) StatTile("None yet", "Pick sports to follow", Modifier.fillMaxWidth().pressable(onClick = onEdit))
        tiles.chunked(4).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                row.forEach { (name, logo) -> LogoTile(name, logo, Modifier.weight(1f)) }
                repeat(4 - row.size) { Spacer(Modifier.weight(1f)) }
            }
        }
    }
}

@Composable
private fun Trading(owner: String?, readiness: Readiness?, bet: Int, ending: Boolean, onEnd: () -> Unit, onBet: (Int) -> Unit) {
    val account = readiness?.account
    Section("Trading") {
        if (owner != null) {
            InfoRow("Trading balance", usd(account?.balance ?: 0.0))
            InfoRow("Live trading", if (account?.delegated == true) "On" else "Off")
            // The rollup delegation has no expiry; ending it moves the account back to the base layer.
            if (account?.delegated == true) InfoRow("End session", if (ending) "Ending" else "End", onClick = onEnd.takeUnless { ending })
        }
        Column(Modifier.padding(horizontal = 20.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Txt("Default bet", Buzzer.type.subhead, color = Buzzer.colors.secondaryLabel)
            Segments(BET_AMOUNTS, bet, { "$$it" }, onBet)
        }
    }
}

@Composable
private fun AppSection(owner: String?, theme: String, onTheme: (String) -> Unit, onReset: () -> Unit) {
    val app = LocalApp.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val open = { url: String -> context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
    Section("App") {
        Column(Modifier.padding(horizontal = 20.dp, vertical = 12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Txt("Theme", Buzzer.type.subhead, color = Buzzer.colors.secondaryLabel)
            Segments(listOf("system", "light", "dark"), theme, { it.replaceFirstChar(Char::uppercase) }, onTheme)
        }
        InfoRow("Replay intro", "Start", onClick = { scope.launch { app.prefs.replayIntro() } })
        InfoRow("Rate on GitHub", "Open", onClick = { open(REPO) })
        InfoRow("Version", "${BuildConfig.VERSION_NAME} build ${BuildConfig.VERSION_CODE}")
        InfoRow("Network", "Solana devnet")
        InfoRow("Program", shortAddress(BuildConfig.PROGRAM_ID), onClick = { open("https://explorer.solana.com/address/${BuildConfig.PROGRAM_ID}?cluster=devnet") })
        if (owner != null) InfoRow("Disconnect wallet", "Disconnect", onClick = { scope.launch { app.wallet.disconnect() } })
        InfoRow("Reset app data", "Reset", onClick = onReset)
    }
}

private fun Modifier.scaled(natural: Dp, scale: Float) = layout { m, _ ->
    val w = natural.roundToPx()
    val p = m.measure(Constraints.fixedWidth(w))
    val (sw, sh) = (w * scale).toInt() to (p.height * scale).toInt()
    layout(sw, sh) { p.placeWithLayer((sw - w) / 2, (sh - p.height) / 2) { scaleX = scale; scaleY = scale } }
}

@Composable
private fun ResetDialog(onConfirm: () -> Unit, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Buzzer.colors.background,
        title = { Txt("Reset app data?", Buzzer.type.title) },
        text = { Txt("Picks, settings and the wallet link are cleared.", Buzzer.type.subhead, color = Buzzer.colors.secondaryLabel) },
        confirmButton = { TintButton("Reset", up = false, onClick = onConfirm) },
        dismissButton = { GhostButton("Cancel", onDismiss) },
    )
}

package markets.buzzer.feature.onboarding

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import kotlinx.coroutines.launch
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PageDots
import markets.buzzer.ui.components.PlainDisc
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.theme.Buzzer

private const val PAGES = 4

@Composable
fun OnboardingScreen(resume: Boolean) {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel { OnboardingViewModel(app) }
    val state by vm.state.collectAsStateWithLifecycle()
    val pager = rememberPagerState(initialPage = if (resume) PAGES - 1 else 0) { PAGES }
    val scope = rememberCoroutineScope()
    val last = pager.currentPage == PAGES - 1

    Column(Modifier.fillMaxSize().systemBarsPadding()) {
        Header("[buzzer]")
        HorizontalPager(pager, Modifier.weight(1f).fillMaxWidth()) { page ->
            Column(
                Modifier.fillMaxSize().padding(horizontal = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(32.dp, Alignment.CenterVertically),
            ) {
                when (page) {
                    0 -> {
                        HeroTile()
                        PageText("A sharper way to watch the game", "[buzzer] runs a market on every live game. Call the outcome while it is still being decided.")
                    }
                    1 -> {
                        MovingPriceDemo()
                        PageText("Prices move with the game", "Every basket, goal and break of serve moves the price. Buy Yes or No at any moment and sell before the whistle.")
                    }
                    2 -> {
                        PageText("Pick your sports", "We put these games first in your feed.")
                        SportPicker(state.sports, vm::toggle)
                    }
                    else -> {
                        PlainDisc(150.dp)
                        PageText("Connect your wallet", "Trades are signed in your Solana wallet on devnet. Your keys never leave it.")
                    }
                }
            }
        }
        Column(
            Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            PageDots(PAGES, pager.currentPage)
            Spacer(Modifier.height(4.dp))
            ErrorLine(state.error)
            PrimaryButton(
                text = if (last) "Connect wallet" else "Continue",
                loading = state.connecting,
                enabled = !(pager.currentPage == 2 && state.sports.isEmpty()),
                modifier = Modifier.widthIn(max = 342.dp).fillMaxWidth(),
                onClick = { if (last) vm.connect(sender) else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } },
            )
            Txt(
                "Test network only. Balances have no real-world value.",
                Buzzer.type.footnote,
                color = Buzzer.colors.secondaryLabel,
                align = TextAlign.Center,
            )
        }
    }
}

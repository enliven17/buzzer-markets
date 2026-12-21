package markets.buzzer.feature.onboarding

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.graphicsLayer
import markets.buzzer.ui.components.shared
import markets.buzzer.ui.theme.LocalMotion
import kotlin.math.abs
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
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import kotlinx.coroutines.launch
import markets.buzzer.LocalApp
import markets.buzzer.LocalSender
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.Header
import markets.buzzer.ui.components.PageCount
import markets.buzzer.feature.intro.rememberHeroTeams
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.GhostButton
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.theme.Buzzer

private const val PAGES = 5

@Composable
fun OnboardingScreen() {
    val app = LocalApp.current
    val sender = LocalSender.current
    val vm = viewModel { OnboardingViewModel(app) }
    val state by vm.state.collectAsStateWithLifecycle()
    val pager = rememberPagerState { PAGES }
    val scope = rememberCoroutineScope()
    val last = pager.currentPage == PAGES - 1

    Column(Modifier.fillMaxSize().systemBarsPadding()) {
        Header("[buzzer]")
        val reduced = LocalMotion.current.reduced
        val initial = remember { pager.currentPage }
        HorizontalPager(pager, Modifier.weight(1f).fillMaxWidth()) { page ->
            // Parallax: the visual drifts slower than the page and the copy fades with distance. Read in graphicsLayer only.
            val offset = { if (reduced) 0f else (pager.currentPage - page) + pager.currentPageOffsetFraction }
            val visual = Modifier.graphicsLayer {
                val o = offset()
                translationX = o * size.width * 0.45f
                val k = 1 - abs(o).coerceAtMost(1f)
                alpha = k
                scaleX = 0.86f + 0.14f * k
                scaleY = scaleX
            }
            val copy = Modifier.graphicsLayer {
                val o = offset()
                translationX = o * size.width * 0.15f
                alpha = 1 - abs(o).coerceAtMost(1f)
            }
            val hero = if (page == initial) Modifier.shared("hero-disc", root = true) else Modifier
            Column(
                Modifier.fillMaxSize().padding(horizontal = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(32.dp, Alignment.CenterVertically),
            ) {
                when (page) {
                    0 -> {
                        Box(visual) { HeroTile(hero) }
                        Box(copy) { PageText("Every disc is a game") }
                    }
                    1 -> {
                        Box(visual) { MovingPriceDemo() }
                        Box(copy) { PageText("Prices move with every play") }
                    }
                    2 -> {
                        Box(visual) { TradeDemo() }
                        Box(copy) { PageText("Tap Yes or No to trade") }
                    }
                    3 -> {
                        Box(visual) { SettleDemo() }
                        Box(copy) { PageText("The AI settles every game") }
                    }
                    else -> {
                        Box(visual) { rememberHeroTeams().let { (away, home) -> VinylDisc(away, home, 150.dp, hero) } }
                        Box(copy) { PageText("Connect when you bet", "Browse free. Your wallet is only needed to trade.") }
                    }
                }
            }
        }
        Column(
            Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            PageCount(PAGES, pager.currentPage)
            Spacer(Modifier.height(4.dp))
            ErrorLine(state.error)
            // The wallet is optional here: "Later" opens Live, and the wallet is asked for at the first bet.
            PrimaryButton(
                text = if (last) "Later" else "Continue",
                modifier = Modifier.widthIn(max = 342.dp).fillMaxWidth(),
                onClick = { if (last) vm.later() else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) } },
            )
            if (last) GhostButton("Connect wallet", { vm.connect(sender) }, Modifier.widthIn(max = 342.dp).fillMaxWidth(), enabled = !state.connecting)
        }
    }
}

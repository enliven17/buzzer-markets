package markets.buzzer.feature.main

import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.unit.IntOffset
import markets.buzzer.ui.components.LocalNavScope
import markets.buzzer.ui.theme.LocalMotion
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import kotlinx.serialization.Serializable
import androidx.compose.runtime.LaunchedEffect
import kotlinx.coroutines.flow.filterNotNull
import markets.buzzer.LocalApp
import markets.buzzer.feature.live.LiveScreen
import markets.buzzer.feature.market.MarketScreen
import markets.buzzer.feature.portfolio.PortfolioScreen
import markets.buzzer.feature.profile.ProfileScreen
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.theme.Buzzer

@Serializable data object LiveRoute
@Serializable data object PortfolioRoute
@Serializable data object ProfileRoute
@Serializable data class MarketRoute(val id: String, val side: String? = null)

private data class Tab(val label: String, val route: Any)

private val tabs = listOf(Tab("Live", LiveRoute), Tab("Portfolio", PortfolioRoute), Tab("Profile", ProfileRoute))

@Composable
fun MainScreen(owner: String?) {
    val nav = rememberNavController()
    val entry by nav.currentBackStackEntryAsState()
    val dest = entry?.destination
    val openMarket = { id: String, side: String? -> nav.navigate(MarketRoute(id, side)) }
    val app = LocalApp.current
    // A kickoff notification tap: wait for the graph, then open its market.
    LaunchedEffect(nav) { app.openMarket.filterNotNull().collect { openMarket(it, null); app.openMarket.value = null } }
    Column(Modifier.fillMaxSize()) {
        val reduced = LocalMotion.current.reduced
        val ease = spring<IntOffset>(dampingRatio = 1f, stiffness = 420f)
        val fade = spring<Float>(dampingRatio = 1f, stiffness = 420f)
        NavHost(
            nav,
            startDestination = LiveRoute,
            modifier = Modifier.weight(1f),
            enterTransition = { if (reduced) EnterTransition.None else fadeIn(fade) + slideInHorizontally(ease) { it / 10 } },
            exitTransition = { if (reduced) ExitTransition.None else fadeOut(fade) + scaleOut(fade, targetScale = 0.96f) },
            popEnterTransition = { if (reduced) EnterTransition.None else fadeIn(fade) + scaleIn(fade, initialScale = 0.96f) },
            popExitTransition = { if (reduced) ExitTransition.None else fadeOut(fade) + slideOutHorizontally(ease) { it / 10 } },
        ) {
            composable<LiveRoute> { Scoped(this) { LiveScreen(owner, openMarket) } }
            composable<PortfolioRoute> { Scoped(this) { PortfolioScreen(owner, openMarket, browse = { nav.navigate(LiveRoute) }) } }
            composable<ProfileRoute> { Scoped(this) { ProfileScreen(owner) } }
            composable<MarketRoute> { Scoped(this) { MarketScreen(it.toRoute<MarketRoute>(), back = { nav.popBackStack() }, open = { id -> openMarket(id, null) }) } }
        }
        if (dest?.hasRoute(MarketRoute::class) != true) {
            TabBar(
                selected = tabs.indexOfFirst { dest?.hasRoute(it.route::class) == true }.coerceAtLeast(0),
                onSelect = { i ->
                    nav.navigate(tabs[i].route) {
                        popUpTo(nav.graph.findStartDestination().id) { saveState = true }
                        launchSingleTop = true
                        restoreState = true
                    }
                },
            )
        }
    }
}

@Composable
private fun Scoped(scope: AnimatedVisibilityScope, content: @Composable () -> Unit) =
    CompositionLocalProvider(LocalNavScope provides scope, content = content)

/** Text tabs on a shading panel; the selected tab gets a background tile. */
@Composable
private fun TabBar(selected: Int, onSelect: (Int) -> Unit) {
    val c = Buzzer.colors
    Box(Modifier.fillMaxWidth().background(c.background).navigationBarsPadding().padding(horizontal = 24.dp, vertical = 12.dp)) {
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(c.shading).padding(4.dp),
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            tabs.forEachIndexed { i, t ->
                val on = i == selected
                Box(
                    Modifier.weight(1f).height(44.dp).clip(RoundedCornerShape(12.dp)).background(if (on) c.background else Color.Transparent).pressable { onSelect(i) },
                    contentAlignment = Alignment.Center,
                ) { Txt(t.label, Buzzer.type.subheadMedium, color = if (on) c.label else c.secondaryLabel) }
            }
        }
    }
}

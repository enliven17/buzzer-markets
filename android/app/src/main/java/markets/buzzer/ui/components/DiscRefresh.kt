package markets.buzzer.ui.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.material3.pulltorefresh.rememberPullToRefreshState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp

/** Pull to refresh with a record that winds up as you pull and spins while loading. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DiscRefresh(refreshing: Boolean, onRefresh: () -> Unit, modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit) {
    val state = rememberPullToRefreshState()
    PullToRefreshBox(
        isRefreshing = refreshing,
        onRefresh = onRefresh,
        state = state,
        modifier = modifier.fillMaxSize(),
        indicator = {
            Box(
                Modifier.align(Alignment.TopCenter).graphicsLayer {
                    val f = if (refreshing) 1f else state.distanceFraction.coerceIn(0f, 1.4f)
                    translationY = f * 72.dp.toPx() - 40.dp.toPx()
                    alpha = f.coerceAtMost(1f)
                    scaleX = 0.6f + 0.4f * f.coerceAtMost(1f)
                    scaleY = scaleX
                },
            ) {
                // The pull turns the record itself, under its fixed sheen.
                VinylDisc(null, null, 40.dp, momentum = if (refreshing) 0.12 else 0.0, spin = refreshing, turn = {
                    (if (refreshing) 1f else state.distanceFraction.coerceIn(0f, 1.4f)) * 300f
                })
            }
        },
        content = content,
    )
}

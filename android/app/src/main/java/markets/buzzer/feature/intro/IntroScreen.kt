package markets.buzzer.feature.intro

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import markets.buzzer.ui.brand.BrandWordmark
import markets.buzzer.ui.brand.MarkPaths
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.pct
import markets.buzzer.ui.components.shared
import markets.buzzer.ui.theme.Buzzer

// The system splash draws the mark in a 288dp icon box (108-unit viewport, mark 50 units wide), centred in the window.
private val SPLASH_MARK_HEIGHT = 288.dp * (50f / 108f) * (MarkPaths.H / MarkPaths.W)
private val WORDMARK_HEIGHT = 48.dp

/**
 * About two seconds, picking up where the system splash stops: the [b] mark sits exactly where the splash drew it,
 * its record label spins, then it opens into [buzzer] while a disc drops in above and a price ticks from 50% to the
 * featured market. Tap to skip. [ready] holds the end until the next screen is known.
 */
@Composable
fun IntroScreen(featured: Double?, ready: Boolean, onDone: () -> Unit) {
    val done by rememberUpdatedState(onDone)
    val isReady by rememberUpdatedState(ready)
    val target by rememberUpdatedState(featured ?: 0.64)
    val drop = remember { Animatable(0f) }
    // One frame-driven timeline in ms. Delay-based sequencing can starve behind continuous frames on slow devices.
    val time = remember { Animatable(0f) }
    fun phase(from: Float, length: Float) = FastOutSlowInEasing.transform(((time.value - from) / length).coerceIn(0f, 1f))
    val spin by remember { derivedStateOf { (phase(200f, 1100f) * 20).toInt() / 20.0 * 0.12 } }
    val label by remember { derivedStateOf { pct(0.5 + (target - 0.5) * phase(800f, 900f)) } }
    val open by remember { derivedStateOf { phase(250f, 750f) } }

    LaunchedEffect(Unit) {
        launch { drop.animateTo(1f, spring(stiffness = 220f, dampingRatio = 0.72f)) }
        time.animateTo(2_000f, tween(2_000, easing = LinearEasing))
        // Hold until the next screen is known, so the disc has somewhere to fly, but at most two more seconds.
        withTimeoutOrNull(2_000) { snapshotFlow { isReady }.first { it } }
        done()
    }

    Box(
        Modifier.fillMaxSize().clickable(remember { MutableInteractionSource() }, indication = null) { done() },
        contentAlignment = Alignment.Center,
    ) {
        VinylDisc(
            null, null, 168.dp,
            Modifier.offset(y = (-190).dp).shared("hero-disc", root = true).graphicsLayer {
                translationY = (1 - drop.value) * -420.dp.toPx()
                alpha = drop.value.coerceIn(0f, 1f)
            },
            momentum = spin,
        )
        // Shrinks from the splash size to the wordmark size as it opens, so its final bounds feed the header morph.
        val h = SPLASH_MARK_HEIGHT + (WORDMARK_HEIGHT - SPLASH_MARK_HEIGHT) * open
        BrandWordmark(h, Modifier.shared("wordmark", bounds = true, root = true), assemble = { open }, spin = true)
        Txt(label, Buzzer.type.display, Modifier.offset(y = 120.dp).graphicsLayer { alpha = phase(600f, 300f) })
        Txt("Tap to skip", Buzzer.type.footnote, Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(24.dp), color = Buzzer.colors.tertiaryLabel)
    }
}


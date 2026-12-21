package markets.buzzer.ui.components

import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.Animatable as ColorAnimatable
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.compose.animation.core.FastOutSlowInEasing
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

@OptIn(ExperimentalSharedTransitionApi::class)
val LocalSharedScope = compositionLocalOf<SharedTransitionScope?> { null }

/** Scope of the app-level AnimatedContent (intro to first screen). */
val LocalRootScope = compositionLocalOf<AnimatedVisibilityScope?> { null }

/** Scope of the current navigation destination. */
val LocalNavScope = compositionLocalOf<AnimatedVisibilityScope?> { null }

/**
 * Shared element between screens. [bounds] uses sharedBounds with scale-to-bounds, for text that changes size.
 * [root] picks the intro transition scope instead of the navigation one.
 */
@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun Modifier.shared(key: String, bounds: Boolean = false, root: Boolean = false): Modifier {
    val shared = LocalSharedScope.current ?: return this
    val scope = (if (root) LocalRootScope.current else LocalNavScope.current) ?: return this
    if (LocalMotion.current.reduced) return this
    return with(shared) {
        val state = rememberSharedContentState(key)
        if (bounds) sharedBounds(state, scope, resizeMode = SharedTransitionScope.ResizeMode.scaleToBounds())
        else sharedElement(state, scope)
    }
}

/** Fade and rise once when an item first appears; later recompositions and re-entries stay still. */
@Composable
fun Modifier.staggerIn(key: Any, index: Int, seen: MutableSet<Any>): Modifier {
    val motion = LocalMotion.current
    val fresh = remember(key) { seen.add(key) }
    if (!fresh || motion.reduced) return this
    val p = remember(key) { Animatable(0f) }
    // The stagger lives in the animation spec, which runs on the frame clock rather than a delayed resume.
    LaunchedEffect(key) { p.animateTo(1f, tween(420, delayMillis = index.coerceAtMost(8) * 45, easing = FastOutSlowInEasing)) }
    return graphicsLayer {
        alpha = p.value
        translationY = (1 - p.value) * 24.dp.toPx()
    }
}

/** Flashes an up or down tint behind the content when [value] changes. Drawn in the draw phase only. */
@Composable
fun Modifier.priceFlash(value: Double): Modifier {
    val c = Buzzer.colors
    val motion = LocalMotion.current
    val tint = remember { ColorAnimatable(Color.Transparent) }
    val last = remember { doubleArrayOf(value) }
    LaunchedEffect(value) {
        val prev = last[0]
        last[0] = value
        if (prev == value || motion.reduced) return@LaunchedEffect
        tint.snapTo((if (value > prev) c.up else c.down).copy(alpha = 0.18f))
        tint.animateTo(Color.Transparent, tween(600))
    }
    return drawBehind { drawRoundRect(tint.value, cornerRadius = CornerRadius(12.dp.toPx())) }
}

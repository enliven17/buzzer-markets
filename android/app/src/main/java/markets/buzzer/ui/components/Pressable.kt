package markets.buzzer.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role

/** Press feedback from the design system: alpha .6 and scale .96 on a critically damped spring, no ripple. */
@OptIn(ExperimentalFoundationApi::class)
fun Modifier.pressable(enabled: Boolean = true, role: Role = Role.Button, onLongClick: (() -> Unit)? = null, onClick: () -> Unit): Modifier = composed {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val spec = spring<Float>(stiffness = 600f, dampingRatio = 1f)
    val scale by animateFloatAsState(if (pressed) 0.96f else 1f, spec, label = "scale")
    val alpha by animateFloatAsState(if (pressed) 0.6f else 1f, spec, label = "alpha")
    graphicsLayer {
        scaleX = scale
        scaleY = scale
        this.alpha = if (enabled) alpha else 0.6f
    }.combinedClickable(interactionSource = source, indication = null, enabled = enabled, role = role, onLongClick = onLongClick, onClick = onClick)
}

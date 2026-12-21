package markets.buzzer.ui.components

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Row
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import kotlinx.coroutines.delay
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

/** Per-digit roll, .4s with a .03s stagger, direction follows the value. */
@Composable
fun RollingText(text: String, value: Double, style: TextStyle, modifier: Modifier = Modifier, color: Color = Buzzer.colors.label) {
    if (LocalMotion.current.reduced) return Txt(text, style, modifier, color = color)
    var last by remember { mutableStateOf(value) }
    val up = value >= last
    LaunchedEffect(value) { last = value }
    Row(modifier) {
        text.forEachIndexed { i, ch ->
            AnimatedContent(
                targetState = ch,
                transitionSpec = {
                    val dur = 400
                    val wait = i * 30
                    (slideInVertically(tween(dur, wait)) { if (up) it / 2 else -it / 2 } + fadeIn(tween(dur, wait)))
                        .togetherWith(slideOutVertically(tween(dur, wait)) { if (up) -it / 2 else it / 2 } + fadeOut(tween(dur / 2, wait)))
                },
                label = "digit",
            ) { Txt(it.toString(), style, color = color) }
        }
    }
}

/** Delta chip that flashes its tint for 600ms when the value changes. */
@Composable
fun DeltaChip(change: Double, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val up = change >= 0
    var flash by remember { mutableStateOf(false) }
    LaunchedEffect(change) {
        flash = true
        delay(600)
        flash = false
    }
    val tint = if (up) c.upTint else c.downTint
    val bg by animateColorAsState(if (flash) tint.copy(alpha = 0.25f) else tint, tween(500), label = "flash")
    Chip(delta(change), bg, if (up) c.upText else c.downText, modifier)
}

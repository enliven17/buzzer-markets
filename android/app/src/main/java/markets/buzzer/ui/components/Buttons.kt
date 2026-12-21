package markets.buzzer.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.theme.Buzzer

/** The one loud element per screen: the near-black gradient pill (white in dark mode). */
@Composable
fun PrimaryButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, loading: Boolean = false, large: Boolean = true) {
    val c = Buzzer.colors
    Pill(
        text = text,
        onClick = onClick,
        modifier = modifier
            .shadow(if (enabled) 8.dp else 0.dp, CircleShape, ambientColor = Color(0x26000000), spotColor = Color(0x26000000))
            .background(Brush.verticalGradient(listOf(c.buttonTop, c.buttonBottom)), CircleShape),
        label = c.buttonLabel,
        enabled = enabled && !loading,
        loading = loading,
        large = large,
    )
}

@Composable
fun SecondaryButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, loading: Boolean = false, large: Boolean = true) =
    Pill(text, onClick, modifier.background(Buzzer.colors.shading, CircleShape), Buzzer.colors.label, enabled && !loading, loading, large)

@Composable
fun GhostButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, large: Boolean = false) =
    Pill(text, onClick, modifier, Buzzer.colors.secondaryLabel, enabled, false, large)

/** Tinted fill with a coloured label: up for buy actions, down for destructive ones. */
@Composable
fun TintButton(text: String, up: Boolean, onClick: () -> Unit, modifier: Modifier = Modifier, enabled: Boolean = true, loading: Boolean = false, large: Boolean = false) {
    val c = Buzzer.colors
    Pill(text, onClick, modifier.background(if (up) c.upTint else c.downTint, CircleShape), if (up) c.upText else c.downText, enabled && !loading, loading, large)
}

@Composable
private fun Pill(text: String, onClick: () -> Unit, modifier: Modifier, label: Color, enabled: Boolean, loading: Boolean, large: Boolean) {
    val t = Buzzer.type
    Box(
        modifier
            .clip(CircleShape)
            .pressable(enabled, onClick = onClick)
            .height(if (large) 54.dp else 44.dp)
            .padding(horizontal = if (large) 24.dp else 16.dp),
        contentAlignment = Alignment.Center,
    ) {
        if (loading) CircularProgressIndicator(Modifier.size(18.dp), color = label, strokeWidth = 2.dp)
        else Txt(text, if (large) t.bodyMedium else t.subheadMedium, color = label, maxLines = 1)
    }
}

/** Small status chip, h32 pill. */
@Composable
fun Chip(text: String, background: Color, color: Color, modifier: Modifier = Modifier, onClick: (() -> Unit)? = null) {
    Box(
        modifier
            .clip(CircleShape)
            .background(background)
            .then(if (onClick != null) Modifier.pressable(onClick = onClick) else Modifier)
            .height(32.dp)
            .padding(horizontal = 12.dp),
        contentAlignment = Alignment.Center,
    ) { Txt(text, Buzzer.type.footnoteMedium, color = color, maxLines = 1) }
}

/** Marks markets that play back a finished game. */
@Composable
fun ReplayChip(modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    Box(modifier.clip(CircleShape).background(c.shading).height(24.dp).padding(horizontal = 8.dp), contentAlignment = Alignment.Center) {
        Txt("replay", Buzzer.type.footnoteMedium, color = c.secondaryLabel, maxLines = 1)
    }
}

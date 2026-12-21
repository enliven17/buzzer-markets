package markets.buzzer.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.LocalRippleConfiguration
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable

object Buzzer {
    val colors: BuzzerColors
        @Composable @ReadOnlyComposable get() = LocalColors.current
    val type: BuzzerType
        @Composable @ReadOnlyComposable get() = LocalType.current
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BuzzerTheme(dark: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val c = if (dark) DarkColors else LightColors
    // Material is only used for the sheet and the spinner; neutralise its palette and tonal elevation.
    val scheme = (if (dark) darkColorScheme() else lightColorScheme()).copy(
        primary = c.label, onPrimary = c.background, background = c.background, onBackground = c.label,
        surface = c.background, onSurface = c.label, surfaceVariant = c.shading, onSurfaceVariant = c.secondaryLabel,
        surfaceContainerLow = c.background, surfaceContainer = c.background, surfaceContainerHigh = c.background,
        surfaceTint = c.background, outline = c.border, scrim = androidx.compose.ui.graphics.Color(0x33000000),
    )
    MaterialTheme(colorScheme = scheme) {
        CompositionLocalProvider(
            LocalColors provides c,
            LocalType provides BuzzerType(),
            LocalRippleConfiguration provides null,
            content = content,
        )
    }
}

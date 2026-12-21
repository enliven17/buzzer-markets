package markets.buzzer.ui.theme

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

@Immutable
data class BuzzerColors(
    val dark: Boolean,
    val background: Color,
    val secondaryBackground: Color,
    val elevated: Color,
    val label: Color,
    val secondaryLabel: Color,
    val tertiaryLabel: Color,
    val shading: Color,
    val shadingDark: Color,
    val border: Color,
    val buttonTop: Color,
    val buttonBottom: Color,
    val buttonLabel: Color,
    val up: Color,
    val down: Color,
    val upText: Color,
    val downText: Color,
    val upTint: Color,
    val downTint: Color,
    val amuletTop: Color,
    val amuletBottom: Color,
)

val LightColors = BuzzerColors(
    dark = false,
    background = Color(0xFFFFFFFF),
    secondaryBackground = Color(0xFFF2F2F2),
    elevated = Color(0xFFEEEEEE),
    label = Color(0xFF191919),
    secondaryLabel = Color(0xFF6E6E6E),
    tertiaryLabel = Color(0xFFA6A6A6),
    shading = Color(0x0D1A1A1A),
    shadingDark = Color(0x331A1A1A),
    border = Color(0x1A1A1A1A),
    buttonTop = Color(0xFF242424),
    buttonBottom = Color(0xFF101010),
    buttonLabel = Color(0xFFFFFFFF),
    up = Color(0xFF178F51),
    down = Color(0xFFF34D4D),
    upText = Color(0xFF127A45),
    downText = Color(0xFFD42A2A),
    upTint = Color(0x1A178F51),
    downTint = Color(0x1AF34D4D),
    amuletTop = Color(0xFFEEEEEE),
    amuletBottom = Color(0xFFD0D0D0),
)

val DarkColors = BuzzerColors(
    dark = true,
    background = Color(0xFF191919),
    secondaryBackground = Color(0xFF202020),
    elevated = Color(0xFF252525),
    label = Color(0xFFFFFFFF),
    secondaryLabel = Color(0xFF8E8E8E),
    tertiaryLabel = Color(0xFFA6A6A6),
    shading = Color(0x0DFFFFFF),
    shadingDark = Color(0x33FFFFFF),
    border = Color(0x1AFFFFFF),
    buttonTop = Color(0xFFFFFFFF),
    buttonBottom = Color(0xFFFFFFFF),
    buttonLabel = Color(0xFF191919),
    up = Color(0xFF178F51),
    down = Color(0xFFF34D4D),
    upText = Color(0xFF2EE565),
    downText = Color(0xFFFF5A5F),
    upTint = Color(0x1A178F51),
    downTint = Color(0x1AF34D4D),
    amuletTop = Color(0x806E6E6E),
    amuletBottom = Color(0x80353535),
)

val LocalColors = staticCompositionLocalOf { LightColors }

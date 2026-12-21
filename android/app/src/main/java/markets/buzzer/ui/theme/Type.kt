package markets.buzzer.ui.theme

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.sp
import markets.buzzer.R

val Inter = FontFamily(
    Font(R.font.inter_regular, FontWeight.Normal),
    Font(R.font.inter_medium, FontWeight.Medium),
)

// Inter runs tighter than the reference grotesk, so tracking is scaled by about 0.7.
private fun style(size: Int, line: Int, track: Double, weight: FontWeight = FontWeight.Normal, numeric: Boolean = false) = TextStyle(
    fontFamily = Inter,
    fontWeight = weight,
    fontSize = size.sp,
    lineHeight = line.sp,
    letterSpacing = TextUnit(track.toFloat(), androidx.compose.ui.unit.TextUnitType.Sp),
    fontFeatureSettings = if (numeric) "tnum, cv11, ss01" else "cv11, ss01",
)

@Immutable
data class BuzzerType(
    val display: TextStyle = style(56, 56, -1.7, FontWeight.Medium, numeric = true),
    val superTitle: TextStyle = style(28, 34, -1.15, FontWeight.Medium),
    val largeTitle: TextStyle = style(22, 28, -0.85, FontWeight.Medium),
    val title: TextStyle = style(20, 25, -0.3, FontWeight.Medium, numeric = true),
    val body: TextStyle = style(17, 22, -0.3),
    val bodyMedium: TextStyle = style(17, 22, -0.3, FontWeight.Medium),
    val subhead: TextStyle = style(15, 20, -0.16),
    val subheadMedium: TextStyle = style(15, 20, -0.16, FontWeight.Medium),
    val footnote: TextStyle = style(13, 16, 0.0, numeric = true),
    val footnoteMedium: TextStyle = style(13, 16, 0.0, FontWeight.Medium, numeric = true),
)

val LocalType = staticCompositionLocalOf { BuzzerType() }

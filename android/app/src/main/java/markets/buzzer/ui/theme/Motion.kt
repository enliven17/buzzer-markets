package markets.buzzer.ui.theme

import android.provider.Settings
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalContext

/** System animator duration scale; 0 means the user turned animations off, so motion is skipped. */
@Immutable
data class Motion(val scale: Float = 1f) {
    val reduced get() = scale == 0f
    fun ms(base: Int) = (base * scale).toInt()
}

val LocalMotion = staticCompositionLocalOf { Motion() }

@Composable
fun rememberSystemMotion(): Motion {
    val context = LocalContext.current
    return remember {
        Motion(Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f))
    }
}

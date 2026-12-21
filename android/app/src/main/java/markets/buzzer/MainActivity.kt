package markets.buzzer

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import markets.buzzer.ui.theme.BuzzerTheme

val LocalSender = staticCompositionLocalOf<ActivityResultSender> { error("no ActivityResultSender") }
val LocalApp = staticCompositionLocalOf<AppContainer> { error("no AppContainer") }

class MainActivity : ComponentActivity() {
    // Registers an activity-result launcher, so it must exist before the activity starts.
    private val sender = ActivityResultSender(this)

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val app = (application as BuzzerApplication).container
        setContent {
            BuzzerTheme {
                CompositionLocalProvider(LocalSender provides sender, LocalApp provides app) {
                    BuzzerRoot()
                }
            }
        }
    }
}

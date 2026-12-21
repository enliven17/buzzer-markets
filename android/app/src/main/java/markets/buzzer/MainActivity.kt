package markets.buzzer

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import markets.buzzer.ui.theme.BuzzerTheme
import markets.buzzer.ui.theme.LocalMotion
import markets.buzzer.ui.theme.rememberSystemMotion

val LocalSender = staticCompositionLocalOf<ActivityResultSender> { error("no ActivityResultSender") }
val LocalApp = staticCompositionLocalOf<AppContainer> { error("no AppContainer") }

/** Debug builds only: `--es preview main|paywall` opens a screen read-only, for devices without a wallet. */
val LocalPreview = staticCompositionLocalOf<String?> { null }

class MainActivity : ComponentActivity() {
    // Registers an activity-result launcher, so it must exist before the activity starts.
    private val sender = ActivityResultSender(this)

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val app = (application as BuzzerApplication).container
        // Wallet sessions wait for this activity to be resumed before associating.
        app.wallet.lifecycle = lifecycle
        val preview = if (BuildConfig.DEBUG) intent.getStringExtra("preview") else null
        setContent {
            BuzzerTheme {
                CompositionLocalProvider(LocalSender provides sender, LocalApp provides app, LocalMotion provides rememberSystemMotion(), LocalPreview provides preview) {
                    BuzzerRoot()
                }
            }
        }
    }

    override fun onDestroy() {
        val app = (application as BuzzerApplication).container
        if (app.wallet.lifecycle === lifecycle) app.wallet.lifecycle = null
        super.onDestroy()
    }
}

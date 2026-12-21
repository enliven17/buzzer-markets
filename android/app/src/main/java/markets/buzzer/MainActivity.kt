package markets.buzzer

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.core.view.WindowCompat
import kotlinx.coroutines.flow.map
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
        // A recreated activity has already handled its launch intent.
        if (savedInstanceState == null) openFrom(intent)
        val preview = if (BuildConfig.DEBUG) intent.getStringExtra("preview") else null
        val theme = app.prefs.session.map { it.theme }
        setContent {
            val choice by theme.collectAsState(initial = "system")
            val dark = when (choice) { "light" -> false; "dark" -> true; else -> isSystemInDarkTheme() }
            // Edge to edge follows the system mode; a forced theme sets the bar icons itself.
            SideEffect { WindowCompat.getInsetsController(window, window.decorView).run { isAppearanceLightStatusBars = !dark; isAppearanceLightNavigationBars = !dark } }
            BuzzerTheme(dark = dark) {
                CompositionLocalProvider(LocalSender provides sender, LocalApp provides app, LocalMotion provides rememberSystemMotion(), LocalPreview provides preview) {
                    BuzzerRoot()
                }
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        openFrom(intent)
    }

    private fun openFrom(intent: Intent) {
        intent.getStringExtra(EXTRA_MARKET)?.let { (application as BuzzerApplication).container.openMarket.value = it }
    }

    companion object {
        /** Public market id from a kickoff notification. */
        const val EXTRA_MARKET = "market"
    }

    override fun onDestroy() {
        val app = (application as BuzzerApplication).container
        if (app.wallet.lifecycle === lifecycle) app.wallet.lifecycle = null
        super.onDestroy()
    }
}

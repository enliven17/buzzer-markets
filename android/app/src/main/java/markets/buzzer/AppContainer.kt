package markets.buzzer

import android.content.Context
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import markets.buzzer.data.AccountRepo
import markets.buzzer.data.MarketsRepo
import markets.buzzer.data.api.BuzzerApi
import markets.buzzer.data.api.SolanaRpc
import markets.buzzer.data.api.Espn
import markets.buzzer.data.chain.ActivityReader
import markets.buzzer.data.chain.ChainReader
import markets.buzzer.data.prefs.Prefs
import markets.buzzer.data.wallet.Trader
import markets.buzzer.data.wallet.Wallet
import markets.buzzer.data.api.AppJson
import markets.buzzer.feature.onboarding.PracticeReplay
import markets.buzzer.notify.Kickoffs
import kotlinx.coroutines.flow.MutableStateFlow
import okhttp3.OkHttpClient
import java.util.concurrent.TimeUnit

/** Manual dependency graph, one per process. */
class AppContainer(context: Context) {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    val http: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()
    val api = BuzzerApi(http, BuildConfig.API_BASE.trimEnd('/'))
    private val rpc = SolanaRpc(http)
    val espn = Espn(http)
    val prefs = Prefs(context)
    val wallet = Wallet(prefs)
    val trader = Trader(api, rpc, wallet)
    val accounts = AccountRepo(api, ChainReader(rpc), trader, wallet)
    val activity = ActivityReader(rpc)
    val markets = MarketsRepo(api, scope)
    val kickoffs = Kickoffs(context.applicationContext, api, prefs)

    /** A market to open from a notification tap; Main consumes it. */
    val openMarket = MutableStateFlow<String?>(null)

    /** Bundled replay for the practice trade: Pistons at Celtics, Dec 20 2026, ESPN event 401910156 (res/raw). */
    val practiceReplay: PracticeReplay by lazy {
        context.resources.openRawResource(R.raw.practice_replay).bufferedReader().use { AppJson.decodeFromString<PracticeReplay>(it.readText()) }
    }

    // The intro plays once per process.
    var introPlayed = false
}

package markets.buzzer

import android.content.Context
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import markets.buzzer.data.AccountRepo
import markets.buzzer.data.MarketsRepo
import markets.buzzer.data.api.BuzzerApi
import markets.buzzer.data.api.SolanaRpc
import markets.buzzer.data.chain.ChainReader
import markets.buzzer.data.prefs.Prefs
import markets.buzzer.data.wallet.Trader
import markets.buzzer.data.wallet.Wallet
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
    val prefs = Prefs(context)
    val wallet = Wallet(prefs)
    val trader = Trader(api, rpc, wallet)
    val accounts = AccountRepo(api, ChainReader(rpc), trader)
    val markets = MarketsRepo(api, scope)

    // The intro plays once per process.
    var introPlayed = false

    // Keeps the paywall on screen after purchase so the activation can play out.
    val paywallHold = MutableStateFlow(false)
}

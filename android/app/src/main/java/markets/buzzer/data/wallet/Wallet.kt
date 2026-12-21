package markets.buzzer.data.wallet

import android.net.Uri
import android.util.Log
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.withResumed
import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import com.solana.mobilewalletadapter.clientlib.AdapterOperations
import com.solana.mobilewalletadapter.clientlib.ConnectionIdentity
import com.solana.mobilewalletadapter.clientlib.MobileWalletAdapter
import com.solana.mobilewalletadapter.clientlib.Solana
import com.solana.mobilewalletadapter.clientlib.TransactionResult
import kotlinx.coroutines.delay
import markets.buzzer.data.api.ApiException
import markets.buzzer.data.chain.Base58
import markets.buzzer.data.prefs.Prefs
import java.util.concurrent.TimeoutException

class WalletException(message: String) : Exception(message)

/** What a caller can do inside one open wallet session. [owner] is the authorized account. */
class WalletOps internal constructor(private val ops: AdapterOperations, val owner: String) {
    /** Base layer: the wallet signs and submits. Returns the base58 signature. */
    suspend fun signAndSend(tx: ByteArray): String =
        Base58.encode(ops.signAndSendTransactions(arrayOf(tx)).signatures.firstOrNull() ?: throw WalletException("Wallet returned no signature"))

    /** Rollup layer: the wallet only signs; the caller submits. */
    suspend fun sign(tx: ByteArray): ByteArray =
        ops.signTransactions(arrayOf(tx)).signedPayloads.firstOrNull() ?: throw WalletException("Wallet returned no signed transaction")
}

/** Mobile Wallet Adapter on solana:devnet. Keys never leave the wallet app. */
class Wallet(private val prefs: Prefs) {
    // MWA requires the icon to be relative; wallets resolve it against the identity URI, giving https://buzzer-markets.vercel.app/favicon.ico.
    // The saved auth token is reused, so later sessions reauthorize silently instead of prompting again.
    // If the wallet refuses it (for example one saved under the old https://buzzer.markets identity), session() drops it and authorizes fresh.
    private val adapter = MobileWalletAdapter(
        ConnectionIdentity(Uri.parse("https://buzzer-markets.vercel.app"), Uri.parse("favicon.ico"), "Buzzer"),
    ).apply { blockchain = Solana.Devnet }

    /** The host activity's lifecycle; sessions only start while it is resumed. Set by MainActivity. */
    @Volatile var lifecycle: Lifecycle? = null

    suspend fun restore() {
        adapter.authToken = prefs.current().authToken
    }

    /** Authorizes and returns the base58 address of the account. */
    suspend fun connect(sender: ActivityResultSender): String = session(sender) { owner }

    /**
     * One wallet session per user action: authorize (or reauthorize) once, then run every signature [block] needs.
     * Opening a session per transaction is what makes wallets drop later associations, so callers must batch here.
     * A session that never associates is retried twice before giving up.
     */
    suspend fun <T> session(sender: ActivityResultSender, block: suspend WalletOps.() -> T): T {
        var attempt = 0
        var fresh = false
        while (true) {
            lifecycle?.withResumed { }
            // Kept outside the wallet result: a timeout while closing must not lose work that already landed.
            var out: Result<T>? = null
            val hadToken = adapter.authToken != null
            Log.i(TAG, "Association started (attempt ${attempt + 1}, ${if (hadToken) "reusing saved token" else "fresh authorize"})")
            val res = adapter.transact(sender) { auth ->
                val key = auth.accounts.firstOrNull()?.publicKey ?: throw WalletException("Wallet returned no account")
                val owner = Base58.encode(key)
                Log.i(TAG, "Authorized $owner")
                prefs.connected(owner, auth.authToken)
                out = runCatching { WalletOps(this, owner).block() }
            }
            val landed = out
            if (landed != null) {
                landed.exceptionOrNull()?.let { e ->
                    Log.e(TAG, "Wallet request failed inside the session", e)
                    // Our own API errors pass through untouched; only wallet refusals are mapped.
                    if (e !is ApiException && clusterError(e.message, e)) throw WalletException(TESTNET_MODE)
                }
                return landed.getOrThrow()
            }
            when (res) {
                is TransactionResult.Success -> throw WalletException("Wallet session ended early")
                is TransactionResult.NoWalletFound -> throw WalletException(NO_WALLET)
                is TransactionResult.Failure -> {
                    Log.e(TAG, "Wallet session failed (attempt ${attempt + 1}): ${res.message}", res.e)
                    if (clusterError(res.message, res.e)) throw WalletException(TESTNET_MODE)
                    // A token from an older identity or a reset wallet is refused without any prompt, so drop it and authorize fresh once.
                    if (!fresh && staleToken(hadToken, res.message)) {
                        Log.w(TAG, "Saved auth token refused, clearing it and authorizing fresh")
                        adapter.authToken = null
                        prefs.current().owner?.let { prefs.connected(it, null) }
                        fresh = true
                        continue
                    }
                    val transient = transient(res)
                    if (transient && attempt < RETRIES) {
                        attempt++
                        delay(1_200)
                        continue
                    }
                    throw WalletException(if (transient) UNREACHABLE else res.message.ifBlank { "Wallet request was not approved" })
                }
            }
        }
    }

    suspend fun disconnect() {
        adapter.authToken = null
        prefs.disconnect()
    }

    /**
     * Phantom and others refuse solana:devnet unless their testnet mode is on. The refusal arrives wrapped as
     * "Failed establishing local association" with a JSON-RPC -7 "unsupported cluster" cause, so read the causes.
     */
    private fun clusterError(message: String?, e: Throwable?): Boolean {
        val text = (listOf(message) + generateSequence(e) { it.cause }.take(6).map { it.message }).filterNotNull().joinToString(" ").lowercase()
        return listOf("cluster", "unsupported chain", "chain not supported", "network not supported").any { it in text } || "-7/" in text
    }

    private fun transient(res: TransactionResult.Failure<*>): Boolean {
        val causes = generateSequence(res.e as Throwable?) { it.cause }.take(6).toList()
        return "local association" in res.message.lowercase() || causes.any { it is TimeoutException }
    }

    companion object {
        /**
         * True when a failed session was most likely caused by the saved token: the wallet answered "auth token invalid" (-1),
         * or it never answered a silent reauthorize. Association failures are not the token's fault.
         */
        internal fun staleToken(hadToken: Boolean, message: String): Boolean =
            hadToken && (message == "Auth token invalid" || message == "Timed out while waiting for result")

        private const val TAG = "BuzzerWallet"
        private const val RETRIES = 2
        const val NO_WALLET = "No Solana wallet found. Install one that supports devnet."
        const val UNREACHABLE = "Couldn't reach your wallet. Open it once, then try again."
        const val TESTNET_MODE = "Turn on Testnet Mode in Phantom: Settings, Developer Settings, Testnet Mode, Solana Devnet."
    }
}

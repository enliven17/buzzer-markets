package markets.buzzer.data.wallet

import android.net.Uri
import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import com.solana.mobilewalletadapter.clientlib.ConnectionIdentity
import com.solana.mobilewalletadapter.clientlib.MobileWalletAdapter
import com.solana.mobilewalletadapter.clientlib.Solana
import com.solana.mobilewalletadapter.clientlib.TransactionResult
import markets.buzzer.data.chain.Base58
import markets.buzzer.data.prefs.Prefs

class WalletException(message: String) : Exception(message)

/** Mobile Wallet Adapter on solana:devnet. Keys never leave the wallet app. */
class Wallet(private val prefs: Prefs) {
    private val adapter = MobileWalletAdapter(
        ConnectionIdentity(Uri.parse("https://buzzer.markets"), Uri.parse("favicon.ico"), "Buzzer"),
    ).apply { blockchain = Solana.Devnet }

    suspend fun restore() {
        adapter.authToken = prefs.current().authToken
    }

    /** Returns the base58 address of the authorized account. */
    suspend fun connect(sender: ActivityResultSender): String {
        val res = adapter.connect(sender)
        val auth = when (res) {
            is TransactionResult.Success -> res.authResult
            is TransactionResult.NoWalletFound -> throw WalletException(NO_WALLET)
            is TransactionResult.Failure -> throw WalletException(res.message.ifBlank { "Wallet connection failed" })
        }
        val key = auth.accounts.firstOrNull()?.publicKey ?: throw WalletException("Wallet returned no account")
        val owner = Base58.encode(key)
        prefs.connected(owner, auth.authToken)
        return owner
    }

    /** Base layer: the wallet signs and submits. Returns the base58 signature. */
    suspend fun signAndSend(sender: ActivityResultSender, tx: ByteArray): String {
        val sigs = transact(sender) { signAndSendTransactions(arrayOf(tx)).signatures }
        return Base58.encode(sigs.firstOrNull() ?: throw WalletException("Wallet returned no signature"))
    }

    /** Rollup layer: the wallet only signs; the caller submits. */
    suspend fun sign(sender: ActivityResultSender, tx: ByteArray): ByteArray =
        transact(sender) { signTransactions(arrayOf(tx)).signedPayloads }.firstOrNull()
            ?: throw WalletException("Wallet returned no signed transaction")

    suspend fun disconnect() {
        adapter.authToken = null
        prefs.disconnect()
    }

    private suspend fun <T> transact(
        sender: ActivityResultSender,
        block: suspend com.solana.mobilewalletadapter.clientlib.AdapterOperations.() -> T,
    ): T = when (val res = adapter.transact(sender) { block() }) {
        is TransactionResult.Success -> {
            res.authResult.authToken?.let { token -> prefs.current().owner?.let { prefs.connected(it, token) } }
            res.payload
        }
        is TransactionResult.NoWalletFound -> throw WalletException(NO_WALLET)
        is TransactionResult.Failure -> throw WalletException(res.message.ifBlank { "Wallet request was not approved" })
    }

    private companion object {
        const val NO_WALLET = "No Solana wallet found. Install one that supports devnet."
    }
}

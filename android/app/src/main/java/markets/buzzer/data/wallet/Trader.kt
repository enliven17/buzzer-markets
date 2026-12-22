package markets.buzzer.data.wallet

import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import markets.buzzer.BuildConfig
import markets.buzzer.data.api.ApiException
import markets.buzzer.data.api.BuzzerApi
import markets.buzzer.data.api.SolanaRpc
import markets.buzzer.data.api.TxRequest
import markets.buzzer.data.chain.ER_RPC
import java.util.Base64

/** Builds a transaction on the server, signs it in the wallet, sends it to the right layer and waits. */
class Trader(private val api: BuzzerApi, private val rpc: SolanaRpc, private val wallet: Wallet) {

    /** One user action, one wallet session. The request owner is taken from the authorized account. */
    suspend fun run(sender: ActivityResultSender, request: TxRequest): String = wallet.session(sender) { submit(request) }

    /** Signs and confirms [request] inside an already open session. */
    suspend fun WalletOps.submit(request: TxRequest): String {
        val built = api.tx(request.copy(owner = owner))
        val bytes = Base64.getDecoder().decode(built.transaction)
        val url = if (built.layer == "er") built.rpc.trimEnd('/') else BuildConfig.BASE_RPC
        // The server picks the rollup endpoint; only send signed transactions to ones the app already knows.
        if (url !in setOf(ER_RPC, BuildConfig.BASE_RPC)) throw ApiException("Unknown network endpoint")
        val sig = if (built.layer == "er") rpc.send(url, sign(bytes)) else signAndSend(bytes)
        if (!rpc.confirm(url, sig)) throw ApiException("Not confirmed in time. Check activity before trying again.")
        return sig
    }
}

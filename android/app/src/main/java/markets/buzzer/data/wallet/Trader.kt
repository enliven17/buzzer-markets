package markets.buzzer.data.wallet

import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import markets.buzzer.BuildConfig
import markets.buzzer.data.api.BuzzerApi
import markets.buzzer.data.api.SolanaRpc
import markets.buzzer.data.api.TxRequest
import java.util.Base64

/** Builds a transaction on the server, signs it in the wallet, sends it to the right layer and waits. */
class Trader(private val api: BuzzerApi, private val rpc: SolanaRpc, private val wallet: Wallet) {

    suspend fun run(sender: ActivityResultSender, request: TxRequest): String {
        val built = api.tx(request)
        val bytes = Base64.getDecoder().decode(built.transaction)
        return if (built.layer == "er") {
            val signed = wallet.sign(sender, bytes)
            rpc.send(built.rpc, signed).also { rpc.confirm(built.rpc, it) }
        } else {
            wallet.signAndSend(sender, bytes).also { rpc.confirm(BuildConfig.BASE_RPC, it) }
        }
    }
}

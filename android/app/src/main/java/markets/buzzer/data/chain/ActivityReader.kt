package markets.buzzer.data.chain

import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import markets.buzzer.BuildConfig
import markets.buzzer.data.api.SolanaRpc

/** One of the user's own transactions, labelled from the program instruction it ran. */
data class Activity(val signature: String, val time: Long, val kind: String, val rollup: Boolean) {
    val explorer: String
        get() = "https://explorer.solana.com/tx/$signature?cluster=" +
            if (rollup) "custom&customUrl=$ER_RPC" else "devnet"
}

const val ER_RPC = "https://devnet-as.magicblock.app"

/** Instruction names the user cares about, as Anchor logs them ("Instruction: OpenPosition"). */
private val KINDS = linkedMapOf(
    "OpenPosition" to "Buy", "ClosePosition" to "Sell", "Deposit" to "Deposit", "Withdraw" to "Withdraw",
    "Claim" to "Claim", "BuyPass" to "Membership", "Liquidate" to "Liquidated", "InitUser" to "Account",
)

internal fun kindOf(logs: List<String>): String? = logs.firstNotNullOfOrNull { line ->
    line.substringAfter("Instruction: ", "").takeIf { it.isNotEmpty() }?.let { KINDS[it] }
}

/**
 * Reads recent activity straight from chain: the user PDA's signatures on the base layer (deposits, membership) and on
 * the rollup (trades), labelled by their logs. Failed transactions and unrelated instructions are dropped.
 */
class ActivityReader(private val rpc: SolanaRpc) {
    suspend fun recent(owner: String, limit: Int = 8): List<Activity> = coroutineScope {
        val user = Base58.encode(Addresses.user(Base58.decode(owner)))
        val pass = Base58.encode(Addresses.pass(Base58.decode(owner)))
        val sources = listOf(BuildConfig.BASE_RPC to user, BuildConfig.BASE_RPC to pass, ER_RPC to user)
        val signed = sources.map { (url, key) ->
            async { runCatching { rpc.signatures(url, key, limit).filterNot { it.failed }.map { url to it } }.getOrDefault(emptyList()) }
        }.awaitAll().flatten().distinctBy { it.second.signature }.sortedByDescending { it.second.time }.take(limit)
        signed.map { (url, s) ->
            async {
                runCatching { kindOf(rpc.logs(url, s.signature)) }.getOrNull()?.let { Activity(s.signature, s.time, it, url == ER_RPC) }
            }
        }.awaitAll().filterNotNull()
    }
}

package markets.buzzer.data.api

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.add
import kotlinx.serialization.json.addJsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.Base64

/** Minimal JSON-RPC client: account reads, raw sends and confirmation polling. */
class SolanaRpc(private val http: OkHttpClient) {

    suspend fun accounts(rpc: String, keys: List<String>): List<ByteArray?> {
        val params = buildJsonArray {
            add(buildJsonArray { keys.forEach { add(it) } })
            addJsonObject { put("encoding", "base64"); put("commitment", "confirmed") }
        }
        val value = call(rpc, "getMultipleAccounts", params).jsonObject["value"]?.jsonArray ?: return keys.map { null }
        return value.map { acc ->
            if (acc is JsonNull) null
            else acc.jsonObject["data"]?.jsonArray?.get(0)?.jsonPrimitive?.content?.let { Base64.getDecoder().decode(it) }
        }
    }

    /** Native balance in SOL. */
    suspend fun balance(rpc: String, address: String): Double {
        val params = buildJsonArray { add(address); addJsonObject { put("commitment", "confirmed") } }
        return (call(rpc, "getBalance", params).jsonObject["value"]?.jsonPrimitive?.content?.toLongOrNull() ?: 0L) / 1e9
    }

    suspend fun send(rpc: String, signedTx: ByteArray): String {
        val params = buildJsonArray {
            add(Base64.getEncoder().encodeToString(signedTx))
            addJsonObject { put("encoding", "base64"); put("skipPreflight", true) }
        }
        return call(rpc, "sendTransaction", params).jsonPrimitive.content
    }

    /** Polls until confirmed; throws on an on-chain error, returns false on timeout. */
    suspend fun confirm(rpc: String, signature: String, timeoutMs: Long = 45_000): Boolean {
        val until = System.currentTimeMillis() + timeoutMs
        while (System.currentTimeMillis() < until) {
            val params = buildJsonArray {
                add(buildJsonArray { add(signature) })
                addJsonObject { put("searchTransactionHistory", true) }
            }
            val status = runCatching { call(rpc, "getSignatureStatuses", params).jsonObject["value"]?.jsonArray?.get(0) }.getOrNull()
            if (status is JsonObject) {
                if (status["err"] != null && status["err"] !is JsonNull) throw ApiException("Transaction failed on chain")
                val level = status["confirmationStatus"]?.jsonPrimitive?.content
                if (level == "confirmed" || level == "finalized") return true
            }
            delay(1_000)
        }
        return false
    }

    /** Newest signatures that touched [address], with block time (seconds) and whether they failed. */
    suspend fun signatures(rpc: String, address: String, limit: Int): List<Signed> {
        val params = buildJsonArray { add(address); addJsonObject { put("limit", limit); put("commitment", "confirmed") } }
        return call(rpc, "getSignaturesForAddress", params).jsonArray.map { e ->
            val o = e.jsonObject
            Signed(
                o["signature"]?.jsonPrimitive?.content.orEmpty(),
                o["blockTime"]?.jsonPrimitive?.content?.toLongOrNull() ?: 0,
                o["err"] != null && o["err"] !is JsonNull,
            )
        }
    }

    /** Program log lines of a confirmed transaction, empty when the node no longer has it. */
    suspend fun logs(rpc: String, signature: String): List<String> {
        val params = buildJsonArray { add(signature); addJsonObject { put("commitment", "confirmed"); put("maxSupportedTransactionVersion", 0) } }
        val tx = call(rpc, "getTransaction", params) as? JsonObject ?: return emptyList()
        return tx["meta"]?.jsonObject?.get("logMessages")?.jsonArray?.map { it.jsonPrimitive.content }.orEmpty()
    }

    private suspend fun call(rpc: String, method: String, params: JsonArray): JsonElement = withContext(Dispatchers.IO) {
        val body = buildJsonObject {
            put("jsonrpc", "2.0"); put("id", 1); put("method", method); put("params", params)
        }
        val req = Request.Builder().url(rpc).post(body.toString().toRequestBody("application/json".toMediaType())).build()
        http.newCall(req).execute().use { res ->
            val obj = AppJson.parseToJsonElement(res.body?.string().orEmpty()).jsonObject
            obj["error"]?.let { throw ApiException(it.jsonObject["message"]?.jsonPrimitive?.content ?: "RPC error") }
            obj["result"] ?: throw ApiException("RPC returned no result")
        }
    }
}

data class Signed(val signature: String, val time: Long, val failed: Boolean)

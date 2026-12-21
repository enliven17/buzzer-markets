package markets.buzzer.data.api

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody

val AppJson = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    explicitNulls = false
}

class BuzzerApi(private val http: OkHttpClient, private val base: String) {

    suspend fun markets(limit: Int = 100): List<Market> =
        get("markets", "limit" to "$limit")["markets"]?.let { AppJson.decodeFromJsonElement<List<Market>>(it) }.orEmpty()

    suspend fun market(id: String): Market =
        AppJson.decodeFromJsonElement(get("market", "id" to id)["market"] ?: throw ApiException("not found", 404))

    suspend fun live(): List<Game> =
        get("live")["games"]?.let { AppJson.decodeFromJsonElement<List<Game>>(it) }.orEmpty()

    suspend fun activity(market: String, limit: Int = 20): List<Trade> =
        get("activity", "market" to market, "limit" to "$limit")["activity"]?.let { AppJson.decodeFromJsonElement<List<Trade>>(it) }.orEmpty()

    suspend fun account(owner: String): Account =
        AppJson.decodeFromJsonElement(get("account", "owner" to owner)["account"] ?: throw ApiException("no account"))

    suspend fun quote(marketId: Long, side: String, margin: Double, leverage: Double): Quote {
        val body = buildJsonObject {
            put("marketId", marketId); put("side", side); put("margin", margin); put("leverage", leverage)
        }
        return AppJson.decodeFromJsonElement(post("quote", body)["quote"] ?: throw ApiException("no quote"))
    }

    suspend fun tx(r: TxRequest): BuiltTx {
        val body = buildJsonObject {
            put("action", r.action); put("owner", r.owner)
            r.marketId?.let { put("marketId", it) }
            r.side?.let { put("side", it) }
            r.margin?.let { put("margin", it) }
            r.leverage?.let { put("leverage", it) }
            r.fraction?.let { put("fraction", it) }
            r.slippageBps?.let { put("slippageBps", it) }
            r.amount?.let { put("amount", it) }
        }
        return AppJson.decodeFromJsonElement(post("tx", body))
    }

    suspend fun faucet(owner: String) {
        post("faucet", buildJsonObject { put("owner", owner) })
    }

    private suspend fun get(path: String, vararg query: Pair<String, String>): JsonObject {
        val url = "$base/$path".toHttpUrl().newBuilder().apply { query.forEach { (k, v) -> addQueryParameter(k, v) } }.build()
        return send(Request.Builder().url(url).get().build())
    }

    private suspend fun post(path: String, body: JsonObject): JsonObject =
        send(Request.Builder().url("$base/$path").post(body.toString().toRequestBody(JSON)).build())

    private suspend fun send(req: Request): JsonObject = withContext(Dispatchers.IO) {
        http.newCall(req).execute().use { res ->
            val text = res.body?.string().orEmpty()
            val obj = runCatching { AppJson.parseToJsonElement(text).jsonObject }.getOrNull()
            val error = obj?.get("error")?.jsonPrimitive?.content
            when {
                res.code == 429 -> throw ApiException("Busy right now. Try again in a minute.", 429)
                !res.isSuccessful || obj == null || error != null -> throw ApiException(error ?: "Request failed (${res.code})", res.code)
                else -> obj
            }
        }
    }

    private companion object {
        val JSON = "application/json".toMediaType()
    }
}

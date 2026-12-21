package markets.buzzer.data.api

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request

/** One mirrored stat bar: label and both sides' value as a number (for the bar) and as ESPN prints it. */
data class StatPair(val label: String, val away: Double, val home: Double, val awayText: String, val homeText: String)

/** The parts of ESPN's game summary the market page draws: stat bars and last-five form ("W", "L", "D", oldest first). */
data class EspnSummary(val stats: List<StatPair>, val awayForm: List<String>, val homeForm: List<String>)

private class Pick(val name: String, val label: String, val read: (String) -> Double? = { it.toDoubleOrNull() })

// Same picks as the web page (lib/espn.ts).
private val PICKS = mapOf(
    "basketball" to listOf(
        Pick("fieldGoalPct", "FG%"),
        Pick("threePointFieldGoalsMade-threePointFieldGoalsAttempted", "3PT") { it.substringBefore('-').toDoubleOrNull() },
        Pick("totalRebounds", "Rebounds"),
        Pick("totalTurnovers", "Turnovers"),
    ),
    "football" to listOf(
        Pick("totalYards", "Yards"),
        Pick("turnovers", "Turnovers"),
        Pick("possessionTime", "Possession") { v -> v.split(':').fold(0.0 as Double?) { a, x -> x.toDoubleOrNull()?.let { n -> a?.let { it * 60 + n } } } },
    ),
    "soccer" to listOf(
        Pick("possessionPct", "Possession"),
        Pick("totalShots", "Shots"),
        Pick("shotsOnTarget", "On target"),
        Pick("yellowCards", "Cards"),
    ),
)

private val JsonElement?.obj get() = this as? JsonObject
private val JsonElement?.arr get() = this as? JsonArray
private fun JsonElement?.str(key: String) = runCatching { obj?.get(key)?.jsonPrimitive?.content }.getOrNull()

/** ESPN event id from a board key like "nba:401910159" or "replay:tur.1:401888220". */
fun espnEventId(key: String): String? = Regex("(\\d{6,})$").find(key)?.groupValues?.get(1)

internal fun parseSummary(raw: JsonObject, sport: String): EspnSummary {
    val teams = raw["boxscore"].obj?.get("teams").arr.orEmpty()
    fun side(ha: String) = teams.firstOrNull { it.str("homeAway") == ha }.obj?.get("statistics").arr.orEmpty()
        .associate { it.str("name").orEmpty() to it.str("displayValue").orEmpty() }
    val home = side("home")
    val away = side("away")
    val stats = PICKS[sport].orEmpty().mapNotNull { p ->
        val a = away[p.name] ?: return@mapNotNull null
        val h = home[p.name] ?: return@mapNotNull null
        val av = p.read(a) ?: return@mapNotNull null
        val hv = p.read(h) ?: return@mapNotNull null
        StatPair(p.label, av, hv, a, h)
    }
    val sideOf = teams.associate { (it.obj?.get("team").str("id") ?: "") to it.str("homeAway") }
    fun form(ha: String) = raw["lastFiveGames"].arr.orEmpty().firstOrNull { sideOf[it.obj?.get("team").str("id") ?: ""] == ha }
        .obj?.get("events").arr.orEmpty().mapNotNull { it.str("gameResult") }.reversed()
    return EspnSummary(stats, form("away"), form("home"))
}

/** Teams from ESPN's /teams list: name, abbreviation, colour and the first logo. */
internal fun parseTeams(raw: JsonObject): List<Team> =
    raw["sports"].arr?.firstOrNull().obj?.get("leagues").arr?.firstOrNull().obj?.get("teams").arr.orEmpty().mapNotNull { e ->
        val t = e.obj?.get("team") ?: return@mapNotNull null
        val abbr = t.str("abbreviation") ?: return@mapNotNull null
        Team(name = t.str("displayName").orEmpty(), abbr = abbr, logo = t.obj?.get("logos").arr?.firstOrNull().str("href"), color = t.str("color"))
    }

/** ESPN's public game summary, read directly (the web reads it through its own proxy). */
class Espn(private val http: OkHttpClient) {
    // Team lists change a few times a year; one fetch per league per process is enough.
    private val teamCache = java.util.concurrent.ConcurrentHashMap<String, List<Team>>()

    suspend fun teams(sport: String, league: String): List<Team> {
        teamCache[league]?.let { return it }
        if (!Regex("^[a-z0-9.]{2,24}$").matches(sport) || !Regex("^[a-z0-9.]{2,24}$").matches(league)) return emptyList()
        val url = "https://site.api.espn.com/apis/site/v2/sports/$sport/$league/teams".toHttpUrl()
        return withContext(Dispatchers.IO) {
            http.newCall(Request.Builder().url(url).build()).execute().use { res ->
                if (!res.isSuccessful) emptyList()
                else parseTeams(AppJson.parseToJsonElement(res.body?.string().orEmpty()).jsonObject).sortedBy { it.name }
            }
        }.also { if (it.isNotEmpty()) teamCache[league] = it }
    }

    suspend fun summary(g: Game): EspnSummary? {
        val sport = g.sport.takeIf { it in PICKS } ?: return null
        val event = espnEventId(g.key) ?: return null
        // Same validation as the web proxy: these values become part of the URL.
        if (!Regex("^[a-z0-9.]{2,24}$").matches(g.league)) return null
        val url = "https://site.api.espn.com/apis/site/v2/sports/$sport/${g.league}/summary".toHttpUrl().newBuilder()
            .addQueryParameter("event", event).build()
        return withContext(Dispatchers.IO) {
            http.newCall(Request.Builder().url(url).build()).execute().use { res ->
                if (!res.isSuccessful) null
                else parseSummary(AppJson.parseToJsonElement(res.body?.string().orEmpty()).jsonObject, sport)
            }
        }
    }
}

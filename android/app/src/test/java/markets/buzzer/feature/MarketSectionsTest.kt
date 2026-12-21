package markets.buzzer.feature

import kotlinx.serialization.json.jsonObject
import markets.buzzer.data.api.AppJson
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Team
import markets.buzzer.data.api.espnEventId
import markets.buzzer.data.api.parseSummary
import markets.buzzer.feature.market.outcomeNames
import org.junit.Assert.assertEquals
import org.junit.Test

class MarketSectionsTest {
    @Test fun `espn summary gives picked stats in order and form oldest first`() {
        val raw = AppJson.parseToJsonElement(
            """{"boxscore":{"teams":[
              {"homeAway":"home","team":{"id":"997"},"statistics":[{"name":"possessionPct","displayValue":"58.7"},{"name":"totalShots","displayValue":"11"}]},
              {"homeAway":"away","team":{"id":"995"},"statistics":[{"name":"possessionPct","displayValue":"41.3"},{"name":"totalShots","displayValue":"8"},{"name":"saves","displayValue":"5"}]}]},
             "lastFiveGames":[{"team":{"id":"997"},"events":[{"gameResult":"W"},{"gameResult":"L"}]},{"team":{"id":"995"},"events":[{"gameResult":"D"}]}]}""",
        ).jsonObject
        val s = parseSummary(raw, "soccer")
        assertEquals(listOf("Possession", "Shots"), s.stats.map { it.label })
        assertEquals(41.3, s.stats[0].away, 1e-9)
        assertEquals("11", s.stats[1].homeText)
        assertEquals(listOf("L", "W"), s.homeForm)
        assertEquals(listOf("D"), s.awayForm)
        assertEquals("401888220", espnEventId("replay:tur.1:401888220"))
    }

    @Test fun `outcome names follow the question and allow a draw in football`() {
        val koc = Team("Kocaelispor", "KOC")
        val trab = Team("Trabzonspor", "TRAB")
        val m = Market("1", "Will Kocaelispor beat Trabzonspor?")
        assertEquals("Kocaelispor" to "TRAB or draw", outcomeNames(m, Game("k", "1", sport = "soccer", home = trab, away = koc)))
        assertEquals("Kocaelispor" to "Trabzonspor", outcomeNames(m, Game("k", "1", sport = "basketball", home = trab, away = koc)))
        assertEquals("Yes" to "No", outcomeNames(Market("2", "Will it rain?"), null))
    }
}

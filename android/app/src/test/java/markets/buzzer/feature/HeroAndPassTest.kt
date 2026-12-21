package markets.buzzer.feature

import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Team
import markets.buzzer.feature.intro.MOCK_NBA
import markets.buzzer.feature.intro.heroTeams
import markets.buzzer.feature.paywall.addressGroups
import markets.buzzer.feature.paywall.passNumber
import org.junit.Assert.assertEquals
import org.junit.Test

class HeroAndPassTest {
    private fun team(abbr: String) = Team(abbr = abbr, logo = "https://x/$abbr.png", color = "000000")
    private fun nba(key: String, state: String) = Game(key, key, leagueName = "NBA", state = state, away = team("A$key"), home = team("H$key"))

    @Test fun `falls back to Lakers at Celtics without an NBA game`() {
        assertEquals(MOCK_NBA, heroTeams(null))
        assertEquals(MOCK_NBA, heroTeams(listOf(Game("s", "s", sport = "soccer", away = team("X"), home = team("Y")))))
    }

    @Test fun `prefers a live NBA game`() {
        val (away, _) = heroTeams(listOf(nba("1", "pre"), nba("2", "in")))
        assertEquals("A2", away.abbr)
    }

    @Test fun `groups first and last eight characters`() {
        assertEquals("7xKX tg2C osgA sU12", addressGroups("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU12"))
        assertEquals(4, passNumber("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU").length)
    }
}

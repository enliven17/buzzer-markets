package markets.buzzer.feature

import markets.buzzer.data.Readiness
import markets.buzzer.data.Step
import markets.buzzer.data.api.Account
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Quote
import markets.buzzer.data.api.Team
import markets.buzzer.data.chain.ChainState
import markets.buzzer.feature.market.OrderUi
import markets.buzzer.feature.market.yesTeam
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class BetFlowTest {
    private val lal = Team(name = "Lakers", abbr = "LAL")
    private val bos = Team(name = "Celtics", abbr = "BOS")

    @Test fun `yes team is the one the question names first`() {
        val g = Game("k", "m", away = lal, home = bos)
        assertEquals("BOS", yesTeam(Market("1", "Will the Celtics beat the Lakers?"), g)?.abbr)
        assertEquals("LAL", yesTeam(Market("1", "Will the Lakers beat the Celtics?"), g)?.abbr)
        assertNull(yesTeam(Market("1", "Over 220.5 points?"), g))
    }

    @Test fun `connect is done once readiness exists and the chain still runs in order`() {
        val fresh = Readiness(Account(), ChainState(passPrice = 5.0))
        assertTrue(fresh.done(Step.Connect))
        assertFalse(fresh.done(Step.Init))
        assertEquals(Step.Connect, Step.entries.first())
        assertFalse(fresh.complete)
    }

    @Test fun `a quote with a lower cap pulls the picked leverage down`() {
        val o = OrderUi(leverage = 3).quoted(Quote(maxLeverage = 2.4))
        assertEquals(2, o.leverage)
        assertEquals(2, o.maxLev)
        assertEquals(1, OrderUi(leverage = 2).quoted(Quote(maxLeverage = 0.5)).leverage)
        assertEquals(3, OrderUi(leverage = 3).quoted(null).leverage)
    }
}

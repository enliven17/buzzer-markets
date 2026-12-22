package markets.buzzer.feature

import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Position
import markets.buzzer.data.api.PricePoint
import markets.buzzer.data.chain.kindOf
import markets.buzzer.feature.portfolio.DAY
import markets.buzzer.feature.portfolio.Holding
import markets.buzzer.feature.portfolio.Range
import markets.buzzer.feature.portfolio.dayChange
import markets.buzzer.feature.portfolio.equitySeries
import markets.buzzer.feature.portfolio.passLeft
import markets.buzzer.feature.portfolio.settledByDay
import markets.buzzer.feature.portfolio.winRate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PortfolioMathTest {
    private val now = 10 * DAY
    private fun market(p: Double, hist: List<PricePoint> = emptyList(), state: String = "open", outcome: String? = null) =
        Market("1", "q", yesPrice = p, history = hist, state = state, outcome = outcome, closeTime = now - DAY)

    @Test fun `value nets debt and avg price includes borrowed funds`() {
        val h = Holding(Position(1, "no", 20.0, debt = 2.0, margin = 8.0), market(0.4))
        assertEquals(0.6 * 20 - 2, h.value, 1e-9)
        assertEquals(0.5, h.avgPrice, 1e-9)
        assertEquals(h.value - 8, h.unrealized, 1e-9)
    }

    @Test fun `value now is the pool exit like the web, net of debt`() {
        // Expected figures from lib/buzzer/math.ts exitValue on the same pools.
        val no = Holding(Position(1, "no", 20.0, debt = 2.0, margin = 8.0), market(0.4).copy(liquidity = 1000.0))
        assertEquals(11.898571 - 2, no.value, 1e-6)
        val yes = Holding(Position(1, "yes", 100.0, margin = 50.0), market(0.5).copy(liquidity = 200.0))
        assertEquals(45.804093, yes.value, 1e-6)
    }

    @Test fun `day change uses the price a day ago and margin before opening`() {
        val hist = listOf(PricePoint(now - 2 * DAY, 0.5), PricePoint(now - DAY / 2, 0.7))
        val old = Holding(Position(1, "yes", 10.0, margin = 5.0, openedAt = now - 3 * DAY), market(0.7, hist))
        val fresh = Holding(Position(2, "yes", 10.0, margin = 6.0, openedAt = now - 3600), market(0.7, hist))
        val (d, pct) = dayChange(100.0, listOf(old, fresh), now)
        // old: 5 -> 7, fresh: margin 6 -> 7.
        assertEquals(3.0, d, 1e-9)
        assertEquals(3.0 / 111.0, pct, 1e-9)
    }

    @Test fun `equity series ends at the current total and is empty without positions`() {
        val h = Holding(Position(1, "yes", 10.0, margin = 5.0, openedAt = now - 2 * DAY), market(0.8, listOf(PricePoint(now - 2 * DAY, 0.5))))
        val s = equitySeries(50.0, listOf(h), Range.Week, now)
        assertEquals(48, s.size)
        assertEquals(58.0, s.last(), 1e-9)
        assertEquals(55.0, s.first(), 1e-9)
        assertEquals(emptyList<Double>(), equitySeries(50.0, emptyList(), Range.All, now))
    }

    @Test fun `win rate, settled grouping and pass days`() {
        val won = Holding(Position(1, "yes", 10.0), market(1.0, state = "resolved", outcome = "yes"))
        val lost = Holding(Position(2, "no", 10.0), market(1.0, state = "resolved", outcome = "yes"))
        assertEquals(1 to 2, winRate(listOf(won, lost)))
        assertNull(winRate(emptyList()))
        assertEquals(10.0, won.value, 1e-9)
        assertEquals(0.0, lost.value, 1e-9)
        assertEquals(listOf(now - DAY), settledByDay(listOf(won, lost), 0).map { it.first })
        assertEquals(3L to 0.9f, passLeft(now + 3 * DAY, 30 * DAY, now))
        assertNull(passLeft(now - 1, 30 * DAY, now))
    }

    @Test fun `invalid outcome refunds at the final price and stays out of the win rate`() {
        val yes = Holding(Position(1, "yes", 10.0, margin = 5.0), market(0.3, state = "resolved", outcome = "invalid"))
        val no = Holding(Position(2, "no", 10.0, margin = 5.0), market(0.3, state = "resolved"))
        assertTrue(yes.voided && no.voided)
        assertEquals(3.0, yes.value, 1e-9)
        assertEquals(7.0, no.value, 1e-9)
        val won = Holding(Position(3, "yes", 10.0), market(1.0, state = "resolved", outcome = "yes"))
        assertEquals(1 to 1, winRate(listOf(yes, no, won)))
        assertNull(winRate(listOf(yes)))
    }

    @Test fun `closed, proposed and disputed markets are settling`() {
        listOf("closed", "proposed", "disputed").forEach { assertTrue(Holding(Position(1, "yes", 1.0), market(0.5, state = it)).settling) }
        assertFalse(Holding(Position(1, "yes", 1.0), market(0.5)).settling)
        assertFalse(Holding(Position(1, "yes", 1.0), market(1.0, state = "resolved", outcome = "yes")).settling)
        assertFalse(Holding(Position(1, "yes", 1.0), null).settling)
    }

    @Test fun `activity kind comes from the anchor instruction log`() {
        assertEquals("Buy", kindOf(listOf("Program yZUK invoke [1]", "Program log: Instruction: OpenPosition")))
        assertEquals("Membership", kindOf(listOf("Program log: Instruction: BuyPass")))
        assertNull(kindOf(listOf("Program log: Instruction: Reanchor")))
    }
}

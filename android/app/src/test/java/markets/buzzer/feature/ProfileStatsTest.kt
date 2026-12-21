package markets.buzzer.feature

import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Position
import markets.buzzer.feature.portfolio.Holding
import markets.buzzer.feature.profile.ProfileStats
import markets.buzzer.feature.profile.profileStats
import org.junit.Assert.assertEquals
import org.junit.Test

class ProfileStatsTest {
    /** $10 margin for 20 shares, no debt: a win pays $20, so $10 profit. */
    private fun held(id: Long, side: String = "yes", outcome: String? = null, close: Long = id, shares: Double = 20.0) =
        Holding(
            Position(marketId = id, side = side, shares = shares, margin = 10.0),
            Market(id = "$id", question = "", closeTime = close, state = if (outcome != null) "resolved" else "open", outcome = outcome),
        )

    @Test fun `empty account has no stats`() {
        assertEquals(ProfileStats(0, 0, 0, null, 0), profileStats(emptyList()))
    }

    @Test fun `open positions count as traded but not settled`() {
        assertEquals(ProfileStats(2, 0, 0, null, 0), profileStats(listOf(held(1), held(1, side = "no"), held(2))))
    }

    @Test fun `win rate, best win and a win streak from the newest results`() {
        val s = profileStats(listOf(held(1, outcome = "no", close = 1), held(2, outcome = "yes", close = 2), held(3, outcome = "yes", close = 3, shares = 50.0)))
        assertEquals(3, s.markets)
        assertEquals(2, s.wins)
        assertEquals(3, s.settled)
        assertEquals(40.0, s.bestWin!!, 1e-9)
        assertEquals(2, s.streak)
    }

    @Test fun `a losing run is negative and losses give no best win`() {
        val s = profileStats(listOf(held(1, outcome = "yes", close = 1), held(2, outcome = "no", close = 5), held(3, outcome = "no", close = 9)))
        assertEquals(-2, s.streak)
        assertEquals(10.0, s.bestWin!!, 1e-9)
        assertEquals(null, profileStats(listOf(held(1, outcome = "no"))).bestWin)
    }
}

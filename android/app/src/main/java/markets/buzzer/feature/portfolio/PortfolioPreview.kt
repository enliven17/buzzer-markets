package markets.buzzer.feature.portfolio

import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Position
import markets.buzzer.data.api.PricePoint
import markets.buzzer.data.api.Team
import markets.buzzer.feature.intro.ESPN_NBA
import kotlin.math.sin

private fun team(abbr: String, name: String, color: String, score: Double) =
    Team(name = name, abbr = abbr, logo = "$ESPN_NBA/${abbr.lowercase()}.png", color = color, score = score)

/** A smooth made-up price path ending at [end], one point every 15 minutes over [hours]. */
private fun path(now: Long, hours: Int, start: Double, end: Double, wobble: Double) = List(hours * 4 + 1) { i ->
    val f = i / (hours * 4.0)
    PricePoint(now - (hours * 3600L) + i * 900L, (start + (end - start) * f + wobble * sin(f * 9)).coerceIn(0.03, 0.97))
}

/**
 * What a portfolio looks like, shown greyed and labelled "Preview" when there is no wallet or nothing held yet.
 * Never mixed with real numbers: it only renders when the account has no positions.
 */
fun previewPortfolio(now: Long): PortfolioUi {
    val lal = team("LAL", "Los Angeles Lakers", "552583", 88.0)
    val bos = team("BOS", "Boston Celtics", "007A33", 91.0)
    val gsw = team("GSW", "Golden State Warriors", "1D428A", 0.0)
    val den = team("DEN", "Denver Nuggets", "0E2240", 0.0)
    val mia = team("MIA", "Miami Heat", "98002E", 104.0)
    val nyk = team("NYK", "New York Knicks", "F58426", 99.0)
    fun market(id: String, q: String, p: List<PricePoint>, state: String = "open", outcome: String? = null, close: Long = now + 7200) =
        Market(id, q, state = state, outcome = outcome, yesPrice = p.last().p, history = p, closeTime = close, change24h = 0.02)
    val live = Holding(
        Position(1, "yes", 40.0, margin = 20.0, openedAt = now - 5 * 3600),
        market("p1", "Will the Lakers beat the Celtics?", path(now, 6, 0.48, 0.62, 0.05)),
        Game("p1", "p1", "NBA", "basketball", "in", "Q4 3:12", home = bos, away = lal),
    )
    val pre = Holding(
        Position(2, "no", 25.0, margin = 10.0, debt = 4.0, openedAt = now - 26 * 3600),
        market("p2", "Will the Warriors beat the Nuggets?", path(now, 30, 0.55, 0.47, 0.03)),
        Game("p2", "p2", "NBA", "basketball", "pre", start = now + 3 * 3600, home = den, away = gsw),
    )
    val won = Holding(
        Position(3, "yes", 30.0, margin = 15.0, openedAt = now - 3 * 86_400),
        market("p3", "Will the Heat beat the Knicks?", path(now - 86_400, 48, 0.5, 0.97, 0.04), "resolved", "yes", now - 86_400),
        Game("p3", "p3", "NBA", "basketball", "post", home = nyk, away = mia),
    )
    return PortfolioUi(loading = false, balance = 64.5, realizedPnl = 18.2, holdings = listOf(live, pre, won), passExpires = now + 19 * 86_400, passSecs = 30 * 86_400L, preview = true)
}

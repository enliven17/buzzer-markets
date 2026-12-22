package markets.buzzer.feature.portfolio

import androidx.compose.runtime.Immutable
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market
import markets.buzzer.data.api.Position
import markets.buzzer.data.chain.Activity

const val DAY = 86_400L

@Immutable
data class Holding(val position: Position, val market: Market?, val game: Game? = null) {
    val key get() = "${position.marketId}-${position.side}"
    val resolved get() = market?.state == "resolved"
    val won get() = resolved && market?.outcome == position.side
    /** Resolved without a winner: each side is refunded at the final YES price, neither a win nor a loss. */
    val voided get() = resolved && (market?.outcome ?: "invalid") == "invalid"
    val decided get() = resolved && !voided
    /** Closed, proposed or disputed: trading has stopped and nothing pays out yet. */
    val settling get() = market?.state?.let { it != "open" && it != "resolved" } == true
    val yes get() = position.side == "yes"
    val live get() = game?.live == true

    /** Price of this side now; resolved markets pay 1 or 0 per share, voided ones the final price. */
    val price: Double get() = priceAt(Long.MAX_VALUE)

    /** Entry price per share from what went in (own margin plus borrowed funds). */
    val avgPrice: Double get() = if (position.shares > 0) (position.margin + position.debt) / position.shares else 0.0

    /** What selling now returns: the pool exit (price impact and fee), net of borrowed funds and interest. */
    val value: Double get() = if (market == null) position.margin else valueAt(Long.MAX_VALUE)

    val unrealized: Double get() = value - position.margin

    /** This side's price at [t] (seconds) from the market history; the last known price before it, else the first. */
    fun priceAt(t: Long): Double {
        val m = market ?: return avgPrice
        if (resolved && t >= m.closeTime) return if (voided) (if (yes) m.yesPrice else 1 - m.yesPrice) else if (won) 1.0 else 0.0
        val yesP = if (t == Long.MAX_VALUE) m.yesPrice else m.history.lastOrNull { it.t <= t }?.p ?: m.history.firstOrNull()?.p ?: m.yesPrice
        return if (yes) yesP else 1 - yesP
    }

    /** Equity this position holds at [t]: its margin before it opened (still cash then), its exit value after. */
    fun valueAt(t: Long): Double {
        if (t < position.openedAt) return position.margin
        val m = market
        // Past points use the mark; now, an open market exits through the pool. Without liquidity data, the mark.
        val gross = if (t == Long.MAX_VALUE && m != null && !resolved && m.liquidity > 0) exitValue(m.yesPrice, m.liquidity, yes, position.shares)
            else position.shares * priceAt(t)
        return (gross - position.debt - position.accrued).coerceAtLeast(0.0)
    }
}

enum class Range(val label: String, val days: Long?) { Week("7d", 7), Month("30d", 30), All("All", null) }

/**
 * Account equity over time: cash plus every open position's value at each moment.
 * shortcut: cash is taken as today's balance throughout (deposits and closed trades have no history here); read past
 * balances from chain once the series needs to be exact.
 */
fun equitySeries(balance: Double, holdings: List<Holding>, range: Range, now: Long, points: Int = 48): List<Double> {
    val first = holdings.minOfOrNull { h -> h.position.openedAt.takeIf { it > 0 } ?: h.market?.history?.firstOrNull()?.t ?: now } ?: now
    val start = range.days?.let { maxOf(now - it * DAY, first) } ?: first
    if (holdings.isEmpty() || start >= now) return emptyList()
    val step = (now - start).toDouble() / (points - 1)
    return List(points) { i ->
        val t = if (i == points - 1) Long.MAX_VALUE else start + (i * step).toLong()
        balance + holdings.sumOf { it.valueAt(t) }
    }
}

/** Change in equity over the last day, in dollars and as a fraction of where it started. */
fun dayChange(balance: Double, holdings: List<Holding>, now: Long): Pair<Double, Double> {
    val then = balance + holdings.sumOf { it.valueAt(now - DAY) }
    val nowV = balance + holdings.sumOf { it.value }
    val d = nowV - then
    return d to if (then > 0) d / then else 0.0
}

/** Wins over settled positions still on the account (voided ones left out), or null before anything settles. */
fun winRate(holdings: List<Holding>): Pair<Int, Int>? =
    holdings.filter { it.decided }.takeIf { it.isNotEmpty() }?.let { s -> s.count { it.won } to s.size }

/** Settled positions, newest day first, keyed by the day they closed (seconds at local midnight). */
fun settledByDay(holdings: List<Holding>, zoneOffsetSec: Long): List<Pair<Long, List<Holding>>> =
    holdings.filter { it.resolved }
        .groupBy { h -> val c = h.market?.closeTime ?: 0; c - Math.floorMod(c + zoneOffsetSec, DAY) }
        .toList().sortedByDescending { it.first }

/** Days left on the pass and how much of the current period is used (0..1). */
fun passLeft(expires: Long?, periodSecs: Long?, now: Long): Pair<Long, Float>? {
    val left = (expires ?: return null) - now
    if (left <= 0) return null
    val period = (periodSecs ?: 30 * DAY).coerceAtLeast(1)
    return (left + DAY - 1) / DAY to (1f - left.toFloat() / period).coerceIn(0f, 1f)
}

@Immutable
data class PortfolioUi(
    val loading: Boolean = true,
    val balance: Double = 0.0,
    val realizedPnl: Double = 0.0,
    val holdings: List<Holding> = emptyList(),
    val activity: List<Activity> = emptyList(),
    val passExpires: Long? = null,
    val passSecs: Long? = null,
    val busy: String? = null,
    val refreshing: Boolean = false,
    val error: String? = null,
    val preview: Boolean = false,
) {
    val open get() = holdings.filterNot { it.resolved }
    val inPositions get() = open.sumOf { it.value }
    val total get() = balance + holdings.sumOf { it.value }
}

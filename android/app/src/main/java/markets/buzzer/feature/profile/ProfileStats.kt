package markets.buzzer.feature.profile

import androidx.compose.runtime.Immutable
import markets.buzzer.feature.portfolio.Holding
import markets.buzzer.feature.portfolio.winRate

/**
 * Profile stats over the positions still on the account (claimed ones drop off chain, so this undercounts old play).
 * [streak] is the run of the latest settled results: positive for wins, negative for losses, 0 before any settle.
 */
@Immutable
data class ProfileStats(val markets: Int, val wins: Int, val settled: Int, val bestWin: Double?, val streak: Int)

fun profileStats(holdings: List<Holding>): ProfileStats {
    val (wins, settled) = winRate(holdings) ?: (0 to 0)
    val best = holdings.filter { it.won }.maxOfOrNull { it.value - it.position.margin }?.takeIf { it > 0 }
    val results = holdings.filter { it.resolved }.sortedByDescending { it.market?.closeTime ?: 0 }.map { it.won }
    val run = results.takeWhile { it == results.firstOrNull() }.size
    return ProfileStats(
        markets = holdings.map { it.position.marketId }.distinct().size,
        wins = wins,
        settled = settled,
        bestWin = best,
        streak = if (results.firstOrNull() == true) run else -run,
    )
}

package markets.buzzer.feature.portfolio

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.round
import kotlin.math.sqrt

// Mirror of the exit value in lib/buzzer/math.ts (itself a mirror of the program); amounts in micro USDC inside.
private const val Z_LIMIT = 8.0
private const val FEE_BPS = 50.0
private const val MICRO = 1_000_000.0

/** erfc with ~1e-14 relative accuracy: positive series below 3, continued fraction above. */
private fun erfc(x: Double): Double {
    if (x < 0) return 2 - erfc(-x)
    if (x < 3) {
        var term = x
        var sum = x
        for (n in 1 until 200) {
            term *= (2 * x * x) / (2 * n + 1)
            sum += term
            if (term < sum * 1e-17) break
        }
        return 1 - (2 / sqrt(PI)) * exp(-x * x) * sum
    }
    val tiny = 1e-300
    var f = x
    var c = x
    var d = 0.0
    for (n in 1 until 500) {
        val a = n / 2.0
        d = x + a * d
        if (abs(d) < tiny) d = tiny
        c = x + a / c
        if (abs(c) < tiny) c = tiny
        d = 1 / d
        val delta = c * d
        f *= delta
        if (abs(delta - 1) < 1e-16) break
    }
    return exp(-x * x) / sqrt(PI) / f
}

private fun cdf(z: Double) = 0.5 * erfc(-z * sqrt(0.5))
private fun pdf(z: Double) = exp(-0.5 * z * z) / sqrt(2 * PI)
private fun g(z: Double) = z * cdf(z) + pdf(z)

private fun zForPrice(p: Double): Double {
    var lo = -Z_LIMIT
    var hi = Z_LIMIT
    repeat(200) { val mid = (lo + hi) / 2; if (cdf(mid) < p) lo = mid else hi = mid }
    return (lo + hi) / 2
}

/**
 * USDC from selling [shares] of one side now: the AMM sell minus the fee, on the pool lib/leverage.ts poolFor
 * derives from the YES price and liquidity.
 */
fun exitValue(yesPrice: Double, liquidity: Double, yes: Boolean, shares: Double): Double {
    val z = zForPrice(yesPrice.coerceIn(1e-4, 1 - 1e-4))
    val l = max(round(liquidity * MICRO) / g(abs(z)), 1.0)
    val zs = if (yes) z else -z
    val n = round(shares * MICRO)
    val zs2 = min(max(zs - n / l, -Z_LIMIT), zs)
    val raw = l * (g(zs) - g(zs2))
    val out = if (raw <= 1) 0.0 else min(floor(raw) - 1, n)
    return (out - ceil(out * FEE_BPS / 10_000)) / MICRO
}

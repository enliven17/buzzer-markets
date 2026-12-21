package markets.buzzer.ui.components

import kotlin.math.roundToInt
import kotlin.math.sqrt

/** A chart line with x normalised to 0..1 (left to right) and raw y values. Pure Kotlin, so it is unit tested. */
class Series(val x: FloatArray, val y: FloatArray) {
    val size get() = x.size

    /** Same shape as [other]; used to skip a glide when the data did not change. */
    fun sameAs(other: Series) = x.contentEquals(other.x) && y.contentEquals(other.y)

    /** This series moved [t] of the way to [to]. Both must have the same size (see [alignTo]). */
    fun lerp(to: Series, t: Float) =
        if (t >= 1f) to else Series(FloatArray(size) { x[it] + (to.x[it] - x[it]) * t }, FloatArray(size) { y[it] + (to.y[it] - y[it]) * t })

    /**
     * This series resized to [n] points so it can glide into a series of that size. Points that exist in both keep their
     * index; added points start on the last point, so a new price grows out of the line's end. A longer series (a shorter
     * timeframe) is resampled evenly.
     */
    fun alignTo(n: Int): Series {
        if (size == 0 || n == size) return this
        if (size < n) return Series(FloatArray(n) { x[minOf(it, size - 1)] }, FloatArray(n) { y[minOf(it, size - 1)] })
        val at = { i: Int -> if (n < 2) size - 1 else (i * (size - 1f) / (n - 1)).roundToInt() }
        return Series(FloatArray(n) { x[at(it)] }, FloatArray(n) { y[at(it)] })
    }

    companion object {
        fun of(values: List<Double>) = Series(
            FloatArray(values.size) { if (values.size < 2) 1f else it / (values.size - 1f) },
            FloatArray(values.size) { values[it].toFloat() },
        )
    }
}

/**
 * Fritsch-Carlson tangents for a monotone cubic through ([xs], [ys]); [xs] must be non-decreasing. The curve never
 * overshoots its points: it is flat at every local extreme and each segment stays between its two end values.
 * Repeated x values (points still growing out of the line's end) get flat tangents.
 */
fun monotoneTangents(xs: FloatArray, ys: FloatArray): FloatArray {
    val n = xs.size
    val m = FloatArray(n)
    if (n < 2) return m
    val d = FloatArray(n - 1) { i -> (xs[i + 1] - xs[i]).let { h -> if (h <= 0f) 0f else (ys[i + 1] - ys[i]) / h } }
    m[0] = d[0]
    m[n - 1] = d[n - 2]
    for (i in 1 until n - 1) m[i] = if (d[i - 1] * d[i] <= 0f) 0f else (d[i - 1] + d[i]) / 2
    for (i in 0 until n - 1) {
        if (d[i] == 0f) {
            m[i] = 0f
            m[i + 1] = 0f
            continue
        }
        val a = m[i] / d[i]
        val b = m[i + 1] / d[i]
        val s = a * a + b * b
        if (s > 9f) {
            val k = 3f / sqrt(s)
            m[i] = k * a * d[i]
            m[i + 1] = k * b * d[i]
        }
    }
    return m
}

/** The monotone cubic through ([xs], [ys]) with tangents [m], evaluated at [x] (clamped to the ends). */
fun monotoneAt(xs: FloatArray, ys: FloatArray, m: FloatArray, x: Float): Float {
    val n = xs.size
    if (n == 0) return 0f
    if (n == 1 || x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    var i = 0
    while (i < n - 2 && x > xs[i + 1]) i++
    val h = xs[i + 1] - xs[i]
    if (h <= 0f) return ys[i + 1]
    val t = (x - xs[i]) / h
    val t2 = t * t
    val t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
}

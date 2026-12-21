package markets.buzzer.ui.components

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class ChartMathTest {
    private val xs = floatArrayOf(0f, 1f, 2f, 3f, 4f, 5f, 6f, 7f)
    private val ys = floatArrayOf(0.5f, 0.5f, 0.9f, 0.95f, 0.2f, 0.25f, 0.25f, 0.6f)

    @Test fun `curve passes through every point`() {
        val m = monotoneTangents(xs, ys)
        xs.indices.forEach { assertEquals(ys[it], monotoneAt(xs, ys, m, xs[it]), 1e-6f) }
    }

    @Test fun `curve never overshoots a segment`() {
        val m = monotoneTangents(xs, ys)
        for (i in 0 until xs.size - 1) {
            val lo = minOf(ys[i], ys[i + 1]) - 1e-5f
            val hi = maxOf(ys[i], ys[i + 1]) + 1e-5f
            for (k in 0..50) {
                val v = monotoneAt(xs, ys, m, xs[i] + k / 50f)
                assertTrue("segment $i at $k: $v outside $lo..$hi", v in lo..hi)
            }
            // The Bezier control points stay inside the band too, so the drawn path cannot overshoot either.
            val h = (xs[i + 1] - xs[i]) / 3
            assertTrue(ys[i] + m[i] * h in lo..hi)
            assertTrue(ys[i + 1] - m[i + 1] * h in lo..hi)
        }
    }

    @Test fun `flat runs and extremes get flat tangents`() {
        val m = monotoneTangents(xs, ys)
        assertEquals(0f, m[0], 0f)
        assertEquals(0f, m[1], 0f)
        assertEquals(0f, m[3], 0f)
        assertEquals(0f, m[5], 0f)
    }

    @Test fun `repeated x values do not blow up`() {
        val m = monotoneTangents(floatArrayOf(0f, 1f, 1f, 1f), floatArrayOf(0.1f, 0.4f, 0.4f, 0.4f))
        assertTrue(m.all { it.isFinite() })
    }

    @Test fun `added points grow from the last point`() {
        val from = Series.of(listOf(0.2, 0.4, 0.6))
        val a = from.alignTo(5)
        assertArrayEquals(floatArrayOf(0.2f, 0.4f, 0.6f, 0.6f, 0.6f), a.y, 1e-6f)
        assertArrayEquals(floatArrayOf(0f, 0.5f, 1f, 1f, 1f), a.x, 1e-6f)
    }

    @Test fun `a shorter target resamples evenly and keeps both ends`() {
        val a = Series.of(listOf(0.0, 0.1, 0.2, 0.3, 0.4)).alignTo(3)
        assertArrayEquals(floatArrayOf(0f, 0.2f, 0.4f), a.y, 1e-6f)
    }

    @Test fun `lerp moves part of the way`() {
        val from = Series.of(listOf(0.2, 0.4))
        val to = Series.of(listOf(0.6, 0.8))
        assertArrayEquals(floatArrayOf(0.4f, 0.6f), from.lerp(to, 0.5f).y, 1e-6f)
        assertTrue(from.lerp(to, 1f) === to)
    }
}

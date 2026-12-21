package markets.buzzer.ui.components

import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.abs
import kotlin.math.roundToInt

fun pct(p: Double) = "${(p * 100).roundToInt()}%"
fun cents(p: Double) = "${(p * 100).roundToInt().coerceIn(0, 100)}\u00A2"
fun delta(d: Double) = (if (d >= 0) "+" else "-") + String.format(Locale.US, "%.1f", abs(d * 100))

fun usd(x: Double): String = when {
    abs(x) >= 1_000_000 -> String.format(Locale.US, "$%.1fM", x / 1_000_000)
    abs(x) >= 10_000 -> String.format(Locale.US, "$%.1fK", x / 1_000)
    else -> String.format(Locale.US, "$%,.2f", x)
}

fun shortAddress(a: String) = if (a.length > 10) "${a.take(4)}..${a.takeLast(4)}" else a

fun clockTime(sec: Long): String = SimpleDateFormat("h:mma", Locale.US).format(Date(sec * 1000)).lowercase(Locale.US)
fun dateText(sec: Long): String = SimpleDateFormat("MMM d, yyyy", Locale.US).format(Date(sec * 1000))

fun ago(sec: Long, now: Long = System.currentTimeMillis() / 1000): String {
    val d = (now - sec).coerceAtLeast(0)
    return when {
        d < 60 -> "${d}s"
        d < 3600 -> "${d / 60}m"
        d < 86_400 -> "${d / 3600}h"
        else -> "${d / 86_400}d"
    }
}

fun score(x: Double) = if (x % 1.0 == 0.0) x.toLong().toString() else x.toString()

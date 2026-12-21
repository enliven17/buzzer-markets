package markets.buzzer.feature.paywall

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import markets.buzzer.ui.brand.BrandWordmark
import markets.buzzer.ui.brand.LockupPaths
import markets.buzzer.ui.brand.MarkPaths
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.dateText
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.theme.Buzzer
import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.sin

private val ActiveGreen = Color(0xFF2EE565)
private val Track = RoundedCornerShape(3.dp)

/** First and last eight characters in four mono groups of four. */
internal fun addressGroups(a: String): String =
    if (a.length <= 16) a.chunked(4).joinToString(" ") else (a.take(8) + a.takeLast(8)).chunked(4).joinToString(" ")

/** Stable four-digit serial derived from the owner address. */
internal fun passNumber(a: String): String = "%04d".format((a.hashCode() and 0x7fffffff) % 10_000)

/**
 * Back of an active pass, on the same dark material as the front: embossed [b], "active", an etched record turning
 * underneath, the address in mono groups (tap to copy), the expiry with a rolling days-left count and the period-used
 * fill, then a serial strip with grooves cut from the address. A faint guilloche shifts with the tilt.
 */
@Composable
internal fun PassBack(owner: String, expires: Long?, passSecs: Long?, tilt: Tilt) {
    val t = Buzzer.type
    val mono = t.title.copy(fontFamily = FontFamily.Monospace, letterSpacing = 1.sp)
    val tiny = t.footnote.copy(fontFamily = FontFamily.Monospace, fontSize = 10.sp, letterSpacing = 1.sp)
    val now = System.currentTimeMillis() / 1000
    val remaining = ((expires ?: now) - now).coerceAtLeast(0)
    val days = ceil(remaining / 86_400.0).toInt()
    val period = (passSecs ?: 2_592_000).coerceAtLeast(1)
    val used = 1f - (remaining % period).toFloat() / period
    var shownDays by remember { mutableIntStateOf(0) }
    LaunchedEffect(days) { shownDays = days }
    val fill by animateFloatAsState(if (shownDays == 0) 0f else used, spring(dampingRatio = 0.9f, stiffness = 60f), label = "used")

    Box(Modifier.fillMaxSize().guilloche(tilt)) {
        // ModulateAlpha fades without an offscreen buffer, which would crop the record at the padded content edge.
        Box(Modifier.fillMaxSize().graphicsLayer { alpha = 0.45f; compositingStrategy = CompositingStrategy.ModulateAlpha }) {
            VinylDisc(null, null, 230.dp, Modifier.align(Alignment.CenterEnd).offset(x = 120.dp), momentum = 0.01)
        }
        Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                EmbossedMark(22.dp)
                Spacer(Modifier.weight(1f))
                Txt("active", t.subheadMedium, color = ActiveGreen)
            }
            if (connected(owner)) CopyAddress(owner, mono)
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(verticalAlignment = Alignment.Bottom) {
                    Txt(expires?.let(::dateText) ?: "-", t.largeTitle, color = Ink)
                    Spacer(Modifier.weight(1f))
                    RollingText("$shownDays", shownDays.toDouble(), t.largeTitle, color = Ink)
                    Txt(" days left", t.footnote, Modifier.padding(bottom = 4.dp), color = InkSoft)
                }
                Box(Modifier.fillMaxWidth().height(8.dp).background(Color(0x1FFFFFFF), Track)) {
                    Box(Modifier.fillMaxHeight().fillMaxWidth(fill.coerceIn(0.02f, 1f)).background(Ink, Track))
                }
            }
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Txt("PASS ${passNumber(owner)}", tiny, color = InkSoft)
                Grooves(owner, Modifier.weight(1f).height(10.dp))
                Txt("solana devnet", tiny, color = InkSoft)
            }
        }
    }
}

@Composable
private fun CopyAddress(owner: String, style: androidx.compose.ui.text.TextStyle) {
    val clipboard = LocalClipboardManager.current
    val haptics = LocalHapticFeedback.current
    var copied by remember { mutableStateOf(false) }
    LaunchedEffect(copied) { if (copied) { delay(1_400); copied = false } }
    Box(Modifier.pressable {
        clipboard.setText(AnnotatedString(owner))
        haptics.performHapticFeedback(HapticFeedbackType.Confirm)
        copied = true
    }) {
        AnimatedContent(copied, transitionSpec = { fadeIn() togetherWith fadeOut() }, label = "copy") { done ->
            Txt(if (done) "copied" else addressGroups(owner), style, color = if (done) InkSoft else Ink, maxLines = 1)
        }
    }
}

/** The [b] mark pressed into the card: a dark edge under a muted face. */
@Composable
private fun EmbossedMark(height: androidx.compose.ui.unit.Dp) {
    // The lockup canvas is wider than the mark; at assemble 0 the mark sits centred, so a mark-sized box crops it flush.
    Box(Modifier.size(height * (MarkPaths.W / LockupPaths.H), height), contentAlignment = Alignment.Center) {
        BrandWordmark(height, Modifier.offset(0.75.dp, 0.75.dp).graphicsLayer { alpha = 0.5f }, color = Color(0x99000000), assemble = { 0f })
        BrandWordmark(height, color = Color(0xFF8A8A8A), assemble = { 0f })
    }
}

/** Short bars whose heights are read from the address characters, like a cut groove. */
@Composable
private fun Grooves(owner: String, modifier: Modifier) = Canvas(modifier) {
    val codes = owner.ifBlank { "buzzer" }.map { it.code }
    val step = 4.dp.toPx()
    val n = (size.width / step).toInt()
    for (i in 0 until n) {
        val h = size.height * (0.3f + (codes[i % codes.size] % 7) / 10f)
        drawRoundRect(Color(0x55FFFFFF), Offset(i * step, (size.height - h) / 2), androidx.compose.ui.geometry.Size(1.5.dp.toPx(), h), CornerRadius(1.dp.toPx()))
    }
}

/** Faint rosette security pattern, nudged by the tilt (read in the draw phase only). */
private fun Modifier.guilloche(tilt: Tilt) = drawBehind {
    val cx = size.width * 0.34f + tilt.y * 2.dp.toPx()
    val cy = size.height * 0.58f + tilt.x * 2.dp.toPx()
    val r = size.minDimension * 0.62f
    val stroke = Stroke(0.6.dp.toPx())
    for (k in 0 until 6) {
        val path = Path()
        for (s in 0..360) {
            val a = s / 360f * 2 * PI.toFloat()
            val rr = r * (0.62f + 0.07f * sin(9 * a + k * 0.55f) + 0.03f * k)
            val p = Offset(cx + rr * cos(a), cy + rr * sin(a))
            if (s == 0) path.moveTo(p.x, p.y) else path.lineTo(p.x, p.y)
        }
        drawPath(path, Color.White.copy(alpha = 0.045f), style = stroke)
    }
}

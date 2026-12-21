package markets.buzzer.feature.paywall

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.text.font.FontFamily
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

internal val CardShape = RoundedCornerShape(24.dp)
internal val Ink = Color(0xFFF4F4F4)
internal val InkSoft = Color(0x99F4F4F4)

/**
 * The pass: tilts with the phone (or a drag), carries a silver sweep, an embossed wordmark and a spinning record.
 * [active] flips it to the back with the expiry; [pending] runs a shimmer while the purchase confirms.
 */
@Composable
fun PassCard(owner: String, price: Double?, period: String, active: Boolean, expires: Long?, passSecs: Long?, pending: Boolean, modifier: Modifier = Modifier) {
    val reduced = LocalMotion.current.reduced
    val tilt = rememberTilt(enabled = !reduced)
    val flip = remember { Animatable(if (active) 1f else 0f) }
    LaunchedEffect(active) { flip.animateTo(if (active) 1f else 0f, spring(dampingRatio = 0.62f, stiffness = 140f)) }
    val loop = rememberInfiniteTransition(label = "pass")
    val sweep = loop.animateFloat(-0.4f, 1.4f, infiniteRepeatable(tween(3200, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "sweep")
    val shimmer = loop.animateFloat(-1f, 2f, infiniteRepeatable(tween(1100, easing = FastOutSlowInEasing)), label = "shimmer")

    Box(
        modifier
            .fillMaxWidth()
            .aspectRatio(1.586f)
            .tiltDrag(tilt)
            .graphicsLayer {
                cameraDistance = 14 * density
                rotationX = tilt.x
                rotationY = tilt.y + flip.value * 180f
            }
            .shadow(18.dp, CardShape, ambientColor = Color(0x55000000), spotColor = Color(0x55000000)),
    ) {
        // Compose only the visible side, so nothing from the front can bleed through mid-flip.
        val showFront by remember { derivedStateOf { flip.value < 0.5f } }
        if (showFront) Face(front = true, Modifier.holo(tilt, sweep, reduced)) { Front(owner, price, period) }
        else Face(front = false, Modifier.holo(tilt, sweep, reduced)) { PassBack(owner, expires, passSecs, tilt) }
        if (pending && !reduced) {
            Box(Modifier.fillMaxSize().clip(CardShape).drawWithContent {
                val x = shimmer.value * size.width
                drawRect(Brush.linearGradient(listOf(Color.Transparent, Color.White.copy(alpha = 0.22f), Color.Transparent), Offset(x - 160f, 0f), Offset(x + 160f, size.height)))
            })
        }
    }
}

/** One side of the card; the back is pre-rotated so it reads correctly after the flip. */
@Composable
private fun Face(front: Boolean, modifier: Modifier, content: @Composable () -> Unit) {
    Box(
        Modifier.fillMaxSize()
            .graphicsLayer { if (!front) rotationY = 180f }
            .clip(CardShape)
            .background(Brush.linearGradient(listOf(Color(0xFF3A3A3A), Color(0xFF161616), Color(0xFF0B0B0B)), Offset.Zero, Offset(900f, 700f)))
            .then(modifier)
            .keyLight()
            .padding(22.dp),
    ) { content() }
}

/** Soft white key light from the top left, as if the card sits under a lamp. */
private fun Modifier.keyLight() = drawWithContent {
    drawContent()
    drawRect(Brush.radialGradient(listOf(Color(0x24FFFFFF), Color.Transparent), Offset(size.width * 0.15f, 0f), size.width * 0.8f))
}

/** Silver specular band that follows tilt and time, drawn as low-alpha white over the face. Greyscale only. */
private fun Modifier.holo(tilt: Tilt, sweep: State<Float>, reduced: Boolean) = drawWithContent {
    drawContent()
    val t = if (reduced) 0.5f else sweep.value + tilt.y / 40f
    val x = t * size.width
    val band = Brush.linearGradient(
        0f to Color.Transparent,
        0.35f to Color(0x14FFFFFF),
        0.5f to Color(0x38FFFFFF),
        0.65f to Color(0x14FFFFFF),
        1f to Color.Transparent,
        start = Offset(x - size.width * 0.5f, 0f),
        end = Offset(x + size.width * 0.5f, size.height),
    )
    drawRect(band)
}

// shortcut: the debug preview passes the all-ones system address, which no wallet can own; real sessions always carry a wallet.
internal fun connected(owner: String) = owner.isNotBlank() && owner.any { it != '1' }

@Composable
private fun Front(owner: String, price: Double?, period: String) {
    Box(Modifier.fillMaxSize()) {
        Record(0.06)
        Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
            Embossed("[buzzer]", Buzzer.type.largeTitle)
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                // Price and period share a row only with each other; the address gets its own row, so they never collide.
                Row(verticalAlignment = Alignment.Bottom) {
                    if (price != null) RollingText(String.format(java.util.Locale.US, "$%.2f", price), price, Buzzer.type.display.copy(fontSize = 48.sp), color = Ink)
                    Txt(" / $period", Buzzer.type.subhead, Modifier.weight(1f, fill = false).padding(bottom = 6.dp), color = InkSoft, maxLines = 1)
                }
                if (connected(owner)) Txt(frontAddress(owner), Buzzer.type.footnote.copy(fontFamily = FontFamily.Monospace, letterSpacing = 1.sp), color = InkSoft, maxLines = 1)
            }
        }
    }
}

/** "7bLh 4rQe": first and last four, as two mono groups. */
internal fun frontAddress(a: String) = if (a.length <= 8) a else "${a.take(4)} ${a.takeLast(4)}"

/** Wordmark pressed into the card: a light edge above, a dark edge below. */
@Composable
private fun Embossed(text: String, style: TextStyle) {
    Box {
        Txt(text, style, Modifier.offset((-0.5).dp, (-0.5).dp), color = Color(0x2EFFFFFF))
        Txt(text, style, Modifier.offset(0.75.dp, 0.75.dp), color = Color(0x99000000))
        Txt(text, style, color = Color(0xFF8A8A8A).copy(alpha = 0.55f))
    }
}

/** A large spinning record set into the card and bleeding off its top-right corner; the card clip crops it. */
@Composable
internal fun BoxScope.Record(momentum: Double) =
    VinylDisc(null, null, 190.dp, Modifier.align(Alignment.TopEnd).offset(x = 47.dp, y = (-57).dp), momentum = momentum)

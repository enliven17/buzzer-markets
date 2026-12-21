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
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.components.CheckBadge
import markets.buzzer.ui.components.RollingText
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.VinylDisc
import markets.buzzer.ui.components.dateText
import markets.buzzer.ui.components.shortAddress
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion

private val CardShape = RoundedCornerShape(24.dp)
private val Ink = Color(0xFFF4F4F4)
private val InkSoft = Color(0x99F4F4F4)

/**
 * The pass: tilts with the phone (or a drag), carries a holographic sweep, an embossed wordmark and a disc inlay.
 * [active] flips it to the back with the expiry; [pending] runs a shimmer while the purchase confirms.
 */
@Composable
fun PassCard(owner: String, price: Double?, period: String, active: Boolean, expires: Long?, pending: Boolean, modifier: Modifier = Modifier) {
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
        Face(front = true, flip, Modifier.holo(tilt, sweep, reduced)) { Front(owner, price, period) }
        Face(front = false, flip, Modifier.holo(tilt, sweep, reduced)) { Back(expires) }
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
private fun Face(front: Boolean, flip: Animatable<Float, *>, modifier: Modifier, content: @Composable () -> Unit) {
    Box(
        Modifier.fillMaxSize()
            .graphicsLayer {
                val showFront = flip.value < 0.5f
                alpha = if (showFront == front) 1f else 0f
                if (!front) rotationY = 180f
            }
            .clip(CardShape)
            .background(Brush.linearGradient(listOf(Color(0xFF3A3A3A), Color(0xFF161616), Color(0xFF0B0B0B)), Offset.Zero, Offset(900f, 700f)))
            .then(modifier)
            .padding(22.dp),
    ) { content() }
}

/** Holographic band that follows tilt and time, mixed additively over the face. */
private fun Modifier.holo(tilt: Tilt, sweep: State<Float>, reduced: Boolean) = drawWithContent {
    drawContent()
    val t = if (reduced) 0.5f else sweep.value + tilt.y / 40f
    val x = t * size.width
    val band = Brush.linearGradient(
        0f to Color.Transparent,
        0.35f to Color(0x2234C759),
        0.5f to Color(0x33FFFFFF),
        0.65f to Color(0x22F34D4D),
        1f to Color.Transparent,
        start = Offset(x - size.width * 0.5f, 0f),
        end = Offset(x + size.width * 0.5f, size.height),
    )
    drawRect(band, blendMode = BlendMode.Plus)
}

@Composable
private fun Front(owner: String, price: Double?, period: String) {
    Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
            Embossed("[buzzer]", Buzzer.type.largeTitle)
            Spacer(Modifier.weight(1f))
            DiscInlay(64)
        }
        Column {
            Txt("[membership]", Buzzer.type.subheadMedium, color = InkSoft)
            Row(verticalAlignment = Alignment.Bottom) {
                if (price != null) RollingText(String.format(java.util.Locale.US, "$%.2f", price), price, Buzzer.type.superTitle, color = Ink)
                else Txt("Price set on chain", Buzzer.type.title, color = Ink)
                Txt(" / $period", Buzzer.type.subhead, Modifier.padding(bottom = 4.dp), color = InkSoft)
            }
        }
        Row(Modifier.fillMaxWidth()) {
            Txt(shortAddress(owner), Buzzer.type.footnote, color = InkSoft)
            Spacer(Modifier.weight(1f))
            Txt("Solana devnet", Buzzer.type.footnote, color = InkSoft)
        }
    }
}

@Composable
private fun Back(expires: Long?) {
    Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            CheckBadge(fill = Buzzer.colors.up, mark = Color.White)
            Txt("Membership active", Buzzer.type.title, color = Ink)
        }
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Bottom) {
            Column(Modifier.weight(1f)) {
                Txt("Valid until", Buzzer.type.footnote, color = InkSoft)
                Txt(expires?.let(::dateText) ?: "-", Buzzer.type.superTitle, color = Ink)
            }
            DiscInlay(72, momentum = 0.1)
        }
    }
}

/** Wordmark pressed into the card: a light edge above, a dark edge below. */
@Composable
private fun Embossed(text: String, style: TextStyle) {
    Box {
        Txt(text, style, Modifier.offset((-0.5).dp, (-0.5).dp), color = Color(0x2EFFFFFF))
        Txt(text, style, Modifier.offset(0.75.dp, 0.75.dp), color = Color(0x99000000))
        Txt(text, style, color = Color(0xFF8A8A8A).copy(alpha = 0.55f))
    }
}

/** A recessed well holding a small spinning record. */
@Composable
private fun DiscInlay(size: Int, momentum: Double = 0.02) {
    Box(
        Modifier.size((size + 10).dp).clip(CircleShape)
            .background(Brush.radialGradient(listOf(Color(0xFF050505), Color(0xFF1C1C1C), Color(0x33FFFFFF)))),
        contentAlignment = Alignment.Center,
    ) { VinylDisc(null, null, size.dp, momentum = momentum) }
}

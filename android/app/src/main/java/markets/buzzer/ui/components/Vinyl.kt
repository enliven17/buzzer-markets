package markets.buzzer.ui.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import markets.buzzer.data.api.Team
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion
import kotlin.math.abs

fun teamColor(hex: String?): Color? = hex?.trim()?.removePrefix("#")?.takeIf { it.length == 6 }?.toLongOrNull(16)?.let { Color(0xFF000000 or it) }

/** Spin speed in degrees per second: a slow idle plus price momentum (probability change per tick). */
fun spinSpeed(momentum: Double): Float = 18f + (abs(momentum) * 100 * 30).toFloat().coerceAtMost(340f)

private const val LABEL = 0.42f

/**
 * Vinyl record drawn on Canvas: radial grooves, a rotating sheen, the two team colours split on the label,
 * crests on the label, centre hole and a soft shadow. Rotation lives in graphicsLayer, so spinning never recomposes.
 */
@Composable
fun VinylDisc(away: Team?, home: Team?, size: Dp, modifier: Modifier = Modifier, momentum: Double = 0.0, spin: Boolean = true) {
    val c = Buzzer.colors
    val reduced = LocalMotion.current.reduced
    val angle = remember { mutableFloatStateOf(0f) }
    val sheen = remember { mutableFloatStateOf(0f) }
    val speed by rememberUpdatedState(spinSpeed(momentum))
    if (spin && !reduced) {
        LaunchedEffect(Unit) {
            var last = 0L
            while (true) withFrameNanos { t ->
                if (last != 0L) {
                    val dt = (t - last) / 1e9f
                    angle.floatValue = (angle.floatValue + speed * dt) % 360f
                    sheen.floatValue = (sheen.floatValue + 9f * dt) % 360f
                }
                last = t
            }
        }
    }
    val awayColor = teamColor(away?.color) ?: if (c.dark) Color(0xFF3A3A3A) else Color(0xFFD9D9D9)
    val homeColor = teamColor(home?.color) ?: if (c.dark) Color(0xFF2C2C2C) else Color(0xFFEDEDED)
    Box(modifier.size(size).shadow(size * 0.08f, CircleShape, ambientColor = Color(0x40000000), spotColor = Color(0x40000000))) {
        Spacer(Modifier.fillMaxSize().drawWithCache {
            val r = this.size.minDimension / 2
            val base = Brush.radialGradient(listOf(Color(0xFF1E1E1E), Color(0xFF0C0C0C)), radius = r)
            val grooves = (0 until 26).map { i -> r * (LABEL + 0.04f + i * (0.95f - LABEL - 0.04f) / 25f) to (if (i % 3 == 0) 0.09f else 0.045f) }
            onDrawBehind {
                drawCircle(base, r)
                grooves.forEach { (gr, a) -> drawCircle(Color.White.copy(alpha = a), gr, style = Stroke(0.6.dp.toPx())) }
                drawCircle(Color.White.copy(alpha = 0.08f), r - 0.5.dp.toPx(), style = Stroke(1.dp.toPx()))
            }
        })
        Spacer(Modifier.fillMaxSize().graphicsLayer { rotationZ = sheen.floatValue }.drawWithCache {
            val r = this.size.minDimension / 2
            // Two linear bands rotated by the layer: a sweep gradient would leave a seam line at 0 degrees.
            val sweep = Brush.linearGradient(
                0f to Color.Transparent, 0.3f to Color.White.copy(alpha = 0.13f), 0.42f to Color.Transparent,
                0.58f to Color.Transparent, 0.7f to Color.White.copy(alpha = 0.07f), 1f to Color.Transparent,
                start = Offset(0f, 0f), end = Offset(this.size.width, this.size.height),
            )
            onDrawBehind { drawCircle(sweep, r * 0.97f) }
        })
        Box(Modifier.fillMaxSize().graphicsLayer { rotationZ = angle.floatValue }, contentAlignment = Alignment.Center) {
            Spacer(Modifier.fillMaxSize().drawBehind {
                val r = this.size.minDimension / 2
                val lr = r * LABEL
                val center = Offset(r, r)
                val label = Path().apply { addOval(androidx.compose.ui.geometry.Rect(center, lr)) }
                clipPath(label) {
                    val tl = Path().apply { moveTo(center.x - lr, center.y - lr); lineTo(center.x + lr, center.y - lr); lineTo(center.x - lr, center.y + lr); close() }
                    drawRect(homeColor, topLeft = Offset(center.x - lr, center.y - lr), size = androidx.compose.ui.geometry.Size(lr * 2, lr * 2))
                    drawPath(tl, awayColor)
                }
                drawCircle(Color.Black.copy(alpha = 0.25f), lr, center, style = Stroke(1.dp.toPx()))
            })
            val crest = size * 0.17f
            val shift = size * 0.1f
            away?.logo?.let { AsyncImage(it, null, Modifier.size(crest).offset(-shift, -shift), contentScale = ContentScale.Fit) }
            home?.logo?.let { AsyncImage(it, null, Modifier.size(crest).offset(shift, shift), contentScale = ContentScale.Fit) }
            Spacer(Modifier.fillMaxSize().drawBehind {
                val r = this.size.minDimension / 2
                val hole = (r * 0.07f).coerceAtLeast(2.dp.toPx())
                drawCircle(Color.Black.copy(alpha = 0.35f), hole + 1.5.dp.toPx())
                drawCircle(c.background, hole)
            })
        }
    }
}

@Composable
fun TeamDisc(away: Team?, home: Team?, size: Dp = 84.dp, modifier: Modifier = Modifier, momentum: Double = 0.0, spin: Boolean = true) =
    VinylDisc(away, home, size, modifier, momentum, spin)

@Composable
fun PlainDisc(size: Dp = 84.dp, modifier: Modifier = Modifier, spin: Boolean = true) = VinylDisc(null, null, size, modifier, spin = spin)

package markets.buzzer.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.requiredSize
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
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.center
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import markets.buzzer.R
import markets.buzzer.data.api.Team
import markets.buzzer.ui.brand.LockupPaths
import markets.buzzer.ui.theme.LocalMotion
import kotlin.math.abs

fun teamColor(hex: String?): Color? = hex?.trim()?.removePrefix("#")?.takeIf { it.length == 6 }?.toLongOrNull(16)?.let { Color(0xFF000000 or it) }

fun spinSpeed(momentum: Double): Float = 18f + (abs(momentum) * 100 * 30).toFloat().coerceAtMost(340f)

/** One photoreal CD texture per NBA colour cast, small and large. */
internal enum class Cast(val abbr: String, val hex: Long, val small: Int, val large: Int) {
    BOS("BOS", 0x007A33, R.drawable.disc_bos_400, R.drawable.disc_bos_1200),
    DAL("DAL", 0x00538C, R.drawable.disc_dal_400, R.drawable.disc_dal_1200),
    DEN("DEN", 0x0E2240, R.drawable.disc_den_400, R.drawable.disc_den_1200),
    GSW("GSW", 0x1D428A, R.drawable.disc_gsw_400, R.drawable.disc_gsw_1200),
    LAL("LAL", 0x552583, R.drawable.disc_lal_400, R.drawable.disc_lal_1200),
    MIA("MIA", 0x98002E, R.drawable.disc_mia_400, R.drawable.disc_mia_1200),
    NYK("NYK", 0xF58426, R.drawable.disc_nyk_400, R.drawable.disc_nyk_1200),
    PHX("PHX", 0xE56020, R.drawable.disc_phx_400, R.drawable.disc_phx_1200),
}

/** The cast for a team: its own disc when there is one, else the cast nearest its primary colour. */
internal fun castFor(team: Team?): Cast? {
    team ?: return null
    Cast.entries.firstOrNull { it.abbr.equals(team.abbr, ignoreCase = true) }?.let { return it }
    val c = teamColor(team.color) ?: return null
    return Cast.entries.minBy { cast ->
        val o = Color(0xFF000000 or cast.hex)
        (c.red - o.red).let { it * it } + (c.green - o.green).let { it * it } + (c.blue - o.blue).let { it * it }
    }
}

private val Silver = ColorFilter.colorMatrix(ColorMatrix().apply { setToSaturation(0f) })

/**
 * A compact disc from the photoreal textures. The whole disc turns as one layer around its own centre, also when a
 * parent crops it: surface, printed hub ring and crests. Only the specular light on top stays still. The cast follows
 * the home team (else the away team); a disc without teams is plain silver. Rotation lives in graphicsLayer, so spinning
 * never recomposes. [turn] adds an external angle, such as the pull-to-refresh drag. [print] replaces the ring text.
 */
@Composable
fun VinylDisc(away: Team?, home: Team?, size: Dp, modifier: Modifier = Modifier, momentum: Double = 0.0, spin: Boolean = true, league: String? = null, turn: () -> Float = { 0f }, seed: String? = null, print: String? = null) {
    val reduced = LocalMotion.current.reduced
    val angle = remember { mutableFloatStateOf(0f) }
    val speed by rememberUpdatedState(spinSpeed(momentum))
    if (spin && !reduced) {
        LaunchedEffect(Unit) {
            var last = 0L
            while (true) withFrameNanos { t ->
                if (last != 0L) angle.floatValue = (angle.floatValue + speed * (t - last) / 1e9f) % 360f
                last = t
            }
        }
    }
    // [seed] (a wallet address) picks a stable texture for discs without teams.
    val cast = seed?.let { Cast.entries[Math.floorMod(it.hashCode(), Cast.entries.size)] } ?: castFor(home) ?: castFor(away)
    val texture = (cast ?: Cast.GSW).let { if (size >= 120.dp) it.large else it.small }
    // requiredSize: a parent smaller than the disc (the pass card) must crop it, never squash it off centre.
    Box(modifier.requiredSize(size).shadow(size * 0.06f, CircleShape, ambientColor = Color(0x40000000), spotColor = Color(0x40000000))) {
        Box(Modifier.fillMaxSize().graphicsLayer { rotationZ = angle.floatValue + turn() }, contentAlignment = Alignment.Center) {
            Image(painterResource(texture), null, Modifier.fillMaxSize(), contentScale = ContentScale.Fit, colorFilter = if (cast == null) Silver else null)
            // Small discs carry the logos only; the ring print would be illegible.
            if (size > 56.dp) HubRing(print ?: hubPrint(away, home, league))
            // Printed straight on the data surface, no backing shape, as on the web disc: home at 9, away at 3 o'clock,
            // midway between the hub ring (0.48 R) and the rim, 24/200 of the diameter.
            val crest = size * 0.12f
            val at = size * 0.365f
            home?.logo?.let { AsyncImage(it, null, Modifier.size(crest).offset(-at, 0.dp), contentScale = ContentScale.Fit) }
            away?.logo?.let { AsyncImage(it, null, Modifier.size(crest).offset(at, 0.dp), contentScale = ContentScale.Fit) }
        }
        // The light does not turn with the disc.
        Spacer(Modifier.fillMaxSize().drawWithCache {
            val r = this.size.minDimension / 2
            val sheen = Brush.linearGradient(
                0f to Color.Transparent, 0.38f to Color.White.copy(alpha = 0.16f), 0.5f to Color.Transparent,
                start = Offset(0f, 0f), end = Offset(this.size.width, this.size.height),
            )
            onDrawBehind { drawCircle(sheen, r * 0.99f) }
        })
    }
}

/** Ring text over the top, as on the web disc: "PHI  v  CHA  NBA" (the game's own league), or "trade every play" without teams. */
internal fun hubPrint(away: Team?, home: Team?, league: String? = null): String {
    val a = away?.abbr?.takeIf { it.isNotBlank() }
    val h = home?.abbr?.takeIf { it.isNotBlank() }
    if (a == null || h == null) return "trade every play"
    return listOfNotNull("${a.uppercase()}  v  ${h.uppercase()}", league?.takeIf { it.isNotBlank() }?.uppercase()).joinToString("  ")
}

private val lockup by lazy { PathParser().parsePathString(LockupPaths.OPEN_SMALL).toPath() }

/** The black hub ring (0.34 to 0.48 R, as on the web disc): [text] set letter by letter over the top, the white [buzzer] lockup upright at the bottom. */
@Composable
private fun HubRing(text: String) = Spacer(Modifier.fillMaxSize().drawWithCache {
    val r = size.minDimension / 2
    val center = this.size.center
    val band = r * 0.41f
    val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG).apply {
        typeface = android.graphics.Typeface.create(android.graphics.Typeface.MONOSPACE, android.graphics.Typeface.BOLD)
        textSize = r * 0.085f
        textAlign = android.graphics.Paint.Align.CENTER
        color = android.graphics.Color.WHITE
    }
    // Arc angle per glyph from its advance, so the string keeps its natural spacing around the circle.
    val degrees = text.map { Math.toDegrees((paint.measureText(it.toString()) * 1.15f / band).toDouble()).toFloat() }
    val start = -degrees.sum() / 2
    val baseline = center.y - band + paint.textSize * 0.36f
    onDrawBehind {
        drawCircle(Color(0xFF0A0A0A), band, center, style = Stroke(r * 0.14f))
        var at = start
        text.forEachIndexed { i, ch ->
            val mid = at + degrees[i] / 2
            if (ch != ' ') rotate(mid, center) { drawIntoCanvas { it.nativeCanvas.drawText(ch.toString(), center.x, baseline, paint) } }
            at += degrees[i]
        }
        // Lockup 5.6/200 of the diameter tall, centred on the ring at 6 o'clock (y 141 of 200).
        val scale = r * 0.056f / LockupPaths.H
        translate(center.x - LockupPaths.W * scale / 2, center.y + band - LockupPaths.H * scale / 2) {
            scale(scale, pivot = Offset.Zero) { drawPath(lockup, Color.White) }
        }
    }
})

@Composable
fun TeamDisc(away: Team?, home: Team?, size: Dp = 84.dp, modifier: Modifier = Modifier, momentum: Double = 0.0, spin: Boolean = true, league: String? = null) =
    VinylDisc(away, home, size, modifier, momentum, spin, league)

@Composable
fun PlainDisc(size: Dp = 84.dp, modifier: Modifier = Modifier, spin: Boolean = true) = VinylDisc(null, null, size, modifier, spin = spin)

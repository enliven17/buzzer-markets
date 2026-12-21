package markets.buzzer.ui.brand

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ClipOp
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.res.imageResource
import markets.buzzer.R
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.theme.Buzzer
import markets.buzzer.ui.theme.LocalMotion


/** One glyph: every subpath whose x-range overlaps, kept in one Path so counters still cut out (nonzero). */
private class Glyph(val path: Path, val left: Float)

private fun parse(d: String) = PathParser().parsePathString(d).toPath()

/** Splits an outline into glyphs: `[`, `b`, `u z z e r`, `]`. */
private fun glyphs(d: String): List<Glyph> {
    val subs = Regex("M[^M]*").findAll(d).map { parse(it.value) }.map { it to it.getBounds() }.sortedBy { it.second.left }
    val out = mutableListOf<Triple<Path, Float, Float>>()
    for ((p, b) in subs) {
        val last = out.lastOrNull()
        if (last != null && b.left < last.third - 0.5f) {
            last.first.addPath(p)
            out[out.size - 1] = Triple(last.first, last.second, maxOf(last.third, b.right))
        } else out += Triple(Path().apply { addPath(p) }, b.left, b.right)
    }
    return out.map { Glyph(it.first, it.second) }
}

private class Lockup {
    // v2: brackets, stem and letters; the photographed CD is drawn into the bowl separately.
    val glyphs = glyphs(LockupPaths.PHOTO)

    // Where the closing bracket sits in the [b] mark, so it can slide out to the end of the wordmark.
    val markBracketLeft = glyphs(MarkPaths.OPEN).last().left
}

private fun ease(x: Float) = FastOutSlowInEasing.transform(x.coerceIn(0f, 1f))

/**
 * The [buzzer] lockup drawn from the brand path data. [assemble] runs from the [b] mark (0) to the full
 * wordmark (1): the closing bracket slides out and `uzzer` rises in letter by letter, kept centred.
 * [spin] turns the photographed CD in the b's bowl; leave it off outside the intro, the logo stays still.
 * Lambdas are read in the draw phase, so animating them never recomposes.
 */
@Composable
fun BrandWordmark(height: Dp, modifier: Modifier = Modifier, color: Color = Buzzer.colors.label, assemble: () -> Float = { 1f }, spin: Boolean = false) {
    val lockup = remember { Lockup() }
    val disc = ImageBitmap.imageResource(R.drawable.logo_disc)
    val angle = remember { mutableFloatStateOf(0f) }
    if (spin && !LocalMotion.current.reduced) {
        LaunchedEffect(Unit) {
            var last = 0L
            while (true) withFrameNanos { t ->
                if (last != 0L) angle.floatValue = (angle.floatValue + 90f * (t - last) / 1e9f) % 360f
                last = t
            }
        }
    }
    Canvas(modifier.requiredSize(height * (LockupPaths.W / LockupPaths.H), height)) {
        val unit = size.height / LockupPaths.H
        val p = assemble().coerceIn(0f, 1f)
        val g = lockup.glyphs
        val letters = g.size - 3
        val bracket = g.last()
        val contentW = MarkPaths.W + (LockupPaths.W - MarkPaths.W) * p
        scale(unit, unit, pivot = Offset.Zero) {
            translate(left = (LockupPaths.W - contentW) / 2) {
                drawPath(g[0].path, color)
                drawPath(g[1].path, color)
                // The stem sits in front: the disc is cut around it with a gap of 0.07 r, as in the brand kit.
                val gap = LockupPaths.DISC_R * 0.07f
                clipRect(LockupPaths.STEM_X - gap, LockupPaths.STEM_Y - gap, LockupPaths.STEM_X + LockupPaths.STEM_W + gap, LockupPaths.STEM_Y + LockupPaths.STEM_H + gap, ClipOp.Difference) {
                    rotate(angle.floatValue, Offset(LockupPaths.DISC_X, LockupPaths.DISC_Y)) {
                        val r = LockupPaths.DISC_R
                        translate(LockupPaths.DISC_X - r, LockupPaths.DISC_Y - r) {
                            scale(2 * r / disc.width, 2 * r / disc.height, pivot = Offset.Zero) { drawImage(disc) }
                        }
                    }
                }
                for (j in 0 until letters) {
                    val k = ease((p - j * 0.08f) / (1f - (letters - 1) * 0.08f))
                    if (k <= 0f) continue
                    translate(top = (1 - k) * 8f) { drawPath(g[2 + j].path, color, alpha = k) }
                }
                translate(left = (lockup.markBracketLeft - bracket.left) * (1 - p)) { drawPath(bracket.path, color) }
            }
        }
    }
}

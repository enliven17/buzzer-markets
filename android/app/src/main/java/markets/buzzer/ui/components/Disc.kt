package markets.buzzer.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil3.compose.AsyncImage
import markets.buzzer.data.api.Team
import markets.buzzer.ui.theme.Buzzer

fun teamColor(hex: String?): Color? = hex?.trim()?.removePrefix("#")?.takeIf { it.length == 6 }?.toLongOrNull(16)?.let { Color(0xFF000000 or it) }

/** Record-style disc: the two team colours split diagonally, crests in each half, centre hole kept. */
@Composable
fun TeamDisc(away: Team?, home: Team?, size: Dp = 84.dp, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val a = teamColor(away?.color) ?: c.shadingDark
    val h = teamColor(home?.color) ?: c.shading
    DiscShell(size, modifier) {
        if (away != null || home != null) {
            Canvas(Modifier.fillMaxSize()) {
                val tl = Path().apply { moveTo(0f, 0f); lineTo(this@Canvas.size.width, 0f); lineTo(0f, this@Canvas.size.height); close() }
                val br = Path().apply { moveTo(this@Canvas.size.width, 0f); lineTo(this@Canvas.size.width, this@Canvas.size.height); lineTo(0f, this@Canvas.size.height); close() }
                drawPath(tl, a)
                drawPath(br, h)
            }
            val crest = size * 0.26f
            val shift = size * 0.22f
            away?.logo?.let { Logo(it, crest, Modifier.align(Alignment.Center).offset(-shift, -shift)) }
            home?.logo?.let { Logo(it, crest, Modifier.align(Alignment.Center).offset(shift, shift)) }
        }
    }
}

@Composable
fun PlainDisc(size: Dp = 84.dp, modifier: Modifier = Modifier, content: @Composable BoxScope.() -> Unit = {}) =
    DiscShell(size, modifier, content)

@Composable
private fun Logo(url: String, size: Dp, modifier: Modifier) =
    AsyncImage(model = url, contentDescription = null, contentScale = ContentScale.Fit, modifier = modifier.size(size))

@Composable
private fun DiscShell(size: Dp, modifier: Modifier, content: @Composable BoxScope.() -> Unit) {
    val c = Buzzer.colors
    Box(
        modifier
            .size(size)
            .shadow(4.dp, CircleShape, ambientColor = Color(0x0F000000), spotColor = Color(0x0F000000))
            .clip(CircleShape)
            .background(c.shading)
            .border(2.dp, Color(0x33000000), CircleShape),
    ) {
        content()
        Canvas(Modifier.fillMaxSize()) {
            val center = Offset(this.size.width / 2, this.size.height / 2)
            drawCircle(c.secondaryBackground, radius = this.size.minDimension / 6, center = center)
            drawCircle(c.background, radius = this.size.minDimension / 12, center = center)
        }
    }
}

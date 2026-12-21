package markets.buzzer.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.dp
import markets.buzzer.ui.theme.Buzzer

/** Header row: bracket wordmark on the left, optional actions on the right. */
@Composable
fun Header(title: String, modifier: Modifier = Modifier, actions: @Composable RowScope.() -> Unit = {}) {
    Row(
        modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 20.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Txt(title, Buzzer.type.superTitle)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically, content = actions)
    }
}

@Composable
fun SectionLabel(text: String, modifier: Modifier = Modifier) =
    Txt(text, Buzzer.type.subheadMedium, modifier.padding(horizontal = 24.dp, vertical = 8.dp), color = Buzzer.colors.secondaryLabel)

@Composable
fun ErrorLine(text: String?, modifier: Modifier = Modifier) {
    if (!text.isNullOrBlank()) Txt(text, Buzzer.type.footnote, modifier, color = Buzzer.colors.downText)
}

@Composable
fun Spinner(modifier: Modifier = Modifier) =
    CircularProgressIndicator(modifier.size(20.dp), color = Buzzer.colors.tertiaryLabel, strokeWidth = 2.dp)

/** 44dp icon tile with a drawn back chevron. */
@Composable
fun BackButton(onClick: () -> Unit, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    Box(
        modifier.size(44.dp).clip(RoundedCornerShape(20.dp)).background(c.shading).pressable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.size(20.dp)) {
            val p = Path().apply { moveTo(size.width * 0.62f, size.height * 0.2f); lineTo(size.width * 0.32f, size.height * 0.5f); lineTo(size.width * 0.62f, size.height * 0.8f) }
            drawPath(p, c.label, style = Stroke(2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
    }
}

/** Small round check badge used on selected discs and finished steps. */
@Composable
fun CheckBadge(modifier: Modifier = Modifier, fill: Color = Buzzer.colors.label, mark: Color = Buzzer.colors.background) {
    Canvas(modifier.size(24.dp)) {
        drawCircle(fill)
        val p = Path().apply {
            moveTo(size.width * 0.3f, size.height * 0.52f)
            lineTo(size.width * 0.44f, size.height * 0.66f)
            lineTo(size.width * 0.72f, size.height * 0.36f)
        }
        drawPath(p, mark, style = Stroke(2.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
    }
}

/** Shading-pill segmented control. */
@Composable
fun <T> Segmented(options: List<T>, selected: T, label: (T) -> String, onSelect: (T) -> Unit, modifier: Modifier = Modifier, tint: (T) -> Color? = { null }) {
    val c = Buzzer.colors
    Row(modifier.clip(CircleShape).background(c.shading).padding(4.dp)) {
        options.forEach { o ->
            val on = o == selected
            val bg = if (on) tint(o) ?: c.background else Color.Transparent
            Box(
                Modifier.weight(1f).height(40.dp).clip(CircleShape).background(bg).pressable { onSelect(o) },
                contentAlignment = Alignment.Center,
            ) { Txt(label(o), Buzzer.type.subheadMedium, color = if (on) c.label else c.secondaryLabel) }
        }
    }
}

/** Dot used in page indicators. */
@Composable
fun PageDots(count: Int, current: Int, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    Row(modifier, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        repeat(count) { i ->
            Canvas(Modifier.size(if (i == current) 18.dp else 6.dp, 6.dp)) {
                drawLine(if (i == current) c.label else c.shadingDark, Offset(3.dp.toPx(), size.height / 2), Offset(size.width - 3.dp.toPx(), size.height / 2), 6.dp.toPx(), StrokeCap.Round)
            }
        }
    }
}

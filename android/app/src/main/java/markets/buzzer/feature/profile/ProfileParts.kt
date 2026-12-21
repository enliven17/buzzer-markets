package markets.buzzer.feature.profile

import android.content.Intent
import android.provider.Settings
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import coil3.compose.AsyncImage
import kotlinx.coroutines.launch
import markets.buzzer.LocalApp
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.pressable
import markets.buzzer.ui.theme.Buzzer

internal val CardShape = RoundedCornerShape(24.dp)
internal val TileShape = RoundedCornerShape(18.dp)

/** A titled section: a short heading over a shading card. */
@Composable
internal fun Section(title: String, content: @Composable ColumnScope.() -> Unit) {
    Column(Modifier.padding(horizontal = 24.dp).fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Txt(title, Buzzer.type.title)
        Column(Modifier.fillMaxWidth().clip(CardShape).background(Buzzer.colors.shading).padding(vertical = 6.dp), content = content)
    }
}

/** Label left, value right; tappable when [onClick] is set. [valueColor] is for numbers only. */
@Composable
internal fun InfoRow(label: String, value: String, onClick: (() -> Unit)? = null, role: Role = Role.Button, valueColor: Color = Buzzer.colors.label) {
    Row(
        Modifier.fillMaxWidth().heightIn(min = 48.dp).then(if (onClick != null) Modifier.pressable(role = role, onClick = onClick) else Modifier)
            .padding(horizontal = 20.dp, vertical = 12.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Txt(label, Buzzer.type.subhead, Modifier.weight(1f), color = Buzzer.colors.secondaryLabel)
        Txt(value, Buzzer.type.subheadMedium, maxLines = 1, color = valueColor)
    }
}

/** Squircle segments on a background track inside a shading card; the picked one fills with shadingDark. */
@Composable
internal fun <T> Segments(options: List<T>, selected: T, label: (T) -> String, onPick: (T) -> Unit, modifier: Modifier = Modifier) {
    val c = Buzzer.colors
    val haptics = LocalHapticFeedback.current
    Row(modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(c.background).padding(4.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        options.forEach { o ->
            val on = o == selected
            Box(
                Modifier.weight(1f).height(40.dp).clip(RoundedCornerShape(12.dp)).background(if (on) c.shadingDark else Color.Transparent)
                    .pressable(role = Role.RadioButton) { haptics.performHapticFeedback(HapticFeedbackType.SegmentTick); onPick(o) },
                contentAlignment = Alignment.Center,
            ) { Txt(label(o), Buzzer.type.subheadMedium, color = if (on) c.label else c.secondaryLabel) }
        }
    }
}

/** One of the 2x2 stats: a big number over a short label. Colour stays on the number. */
@Composable
internal fun StatTile(value: String, label: String, modifier: Modifier = Modifier, color: Color = Buzzer.colors.label) {
    Column(modifier.clip(TileShape).background(Buzzer.colors.shading).padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Txt(value, if (value.length > 8) Buzzer.type.title else Buzzer.type.largeTitle, color = color, maxLines = 1)
        Txt(label, Buzzer.type.footnote, color = Buzzer.colors.secondaryLabel, maxLines = 1)
    }
}

/** A followed league or team: logo over the name on a squircle. */
@Composable
internal fun LogoTile(name: String, logo: String?, modifier: Modifier = Modifier) {
    Column(
        modifier.height(104.dp).clip(TileShape).background(Buzzer.colors.shading).padding(vertical = 12.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        AsyncImage(logo, null, Modifier.size(36.dp))
        Txt(name, Buzzer.type.footnoteMedium, maxLines = 2, align = TextAlign.Center)
    }
}

/** On by default; a denied or blocked permission shows the way to settings instead of a toggle. */
@Composable
internal fun KickoffRow(on: Boolean) {
    val app = LocalApp.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    // Rechecked on resume, so coming back from settings updates the row.
    var allowed by remember { mutableStateOf(app.kickoffs.allowed()) }
    LifecycleResumeEffect(Unit) {
        allowed = app.kickoffs.allowed()
        onPauseOrDispose {}
    }
    if (!allowed) {
        InfoRow("Kickoff alerts", "Allow in settings", onClick = {
            context.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
        })
    } else {
        InfoRow("Kickoff alerts", if (on) "On" else "Off", role = Role.Switch, onClick = {
            scope.launch {
                app.prefs.setKickoffAlerts(!on)
                if (on) app.kickoffs.stop() else app.kickoffs.start()
            }
        })
    }
}

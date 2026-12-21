package markets.buzzer.feature.market

import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import markets.buzzer.data.api.Market
import markets.buzzer.ui.components.ErrorLine
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.components.SecondaryButton
import markets.buzzer.ui.components.Segmented
import markets.buzzer.ui.components.Spinner
import markets.buzzer.ui.components.Txt
import markets.buzzer.ui.components.cents
import markets.buzzer.ui.components.usd
import markets.buzzer.ui.theme.Buzzer
import kotlin.math.floor

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrderSheet(market: Market, order: OrderUi, balance: Double?, vm: MarketViewModel, onBuy: () -> Unit, onDismiss: () -> Unit) {
    val c = Buzzer.colors
    val t = Buzzer.type
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp),
        containerColor = c.background,
        tonalElevation = 0.dp,
        dragHandle = { Box(Modifier.padding(top = 12.dp).size(36.dp, 5.dp).clip(CircleShape).background(c.shadingDark)) },
    ) {
        val yes = order.side == "yes"
        val p = if (yes) market.yesPrice else 1 - market.yesPrice
        val maxLev = floor(order.quote?.maxLeverage ?: 3.0).toInt().coerceIn(1, 3)
        val short = balance != null && order.margin > balance
        Column(
            Modifier.fillMaxWidth().animateContentSize(spring(dampingRatio = 0.8f, stiffness = 400f)).navigationBarsPadding().padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Txt(market.question, t.bodyMedium, maxLines = 2)
            Segmented(
                options = listOf("yes", "no"),
                selected = order.side,
                label = { s -> "${if (s == "yes") "Yes" else "No"} ${cents(if (s == "yes") market.yesPrice else 1 - market.yesPrice)}" },
                onSelect = vm::setSide,
                tint = { s -> if (s == "yes") c.upTint else c.downTint },
                modifier = Modifier.fillMaxWidth(),
            )
            Row(
                Modifier.fillMaxWidth().height(54.dp).clip(RoundedCornerShape(20.dp)).background(c.shading).padding(horizontal = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Txt("$", t.body, color = c.secondaryLabel)
                BasicTextField(
                    value = order.amount,
                    onValueChange = vm::setAmount,
                    singleLine = true,
                    textStyle = t.body.copy(color = c.label, fontFeatureSettings = "tnum"),
                    cursorBrush = SolidColor(c.label),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    modifier = Modifier.weight(1f).padding(start = 4.dp),
                )
                balance?.let { Txt("Balance ${usd(it)}", t.footnote, color = c.secondaryLabel) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(5, 20, 100).forEach { x -> SecondaryButton("+$$x", { vm.addAmount(x) }, Modifier.weight(1f), large = false) }
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Txt("Leverage", t.subhead, color = c.secondaryLabel)
                Segmented((1..3).toList(), order.leverage.coerceAtMost(maxLev), { "${it}x" }, { if (it <= maxLev) vm.setLeverage(it) }, Modifier.weight(1f))
            }
            Summary(order, p)
            ErrorLine(order.error)
            if (short) ErrorLine("Not enough balance. Add funds from your trading setup.")
            PrimaryButton(
                text = "Buy ${if (yes) "Yes" else "No"} · ${usd(order.margin)}",
                onClick = onBuy,
                loading = order.placing,
                enabled = order.margin > 0 && !short && order.quote?.tradingOpen != false,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun Summary(order: OrderUi, price: Double) {
    val q = order.quote
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        if (order.quoting && q == null) Spinner()
        Line("Avg price", q?.let { cents(it.avgPrice) } ?: cents(price))
        Line("Shares", q?.let { String.format(java.util.Locale.US, "%.2f", it.shares) } ?: "-")
        Line("Fee", q?.let { usd(it.fee) } ?: "-")
        if (order.leverage > 1) Line("Liquidation price", q?.liquidationPrice?.let(::cents) ?: "-")
        Line("Potential payout", q?.let { usd(it.payoutIfWin) } ?: "-", up = true)
    }
}

@Composable
private fun Line(label: String, value: String, up: Boolean = false) {
    val c = Buzzer.colors
    Row(Modifier.fillMaxWidth()) {
        Txt(label, Buzzer.type.subhead, Modifier.weight(1f), color = c.secondaryLabel)
        Txt(value, Buzzer.type.subheadMedium, color = if (up) c.upText else c.label)
    }
}

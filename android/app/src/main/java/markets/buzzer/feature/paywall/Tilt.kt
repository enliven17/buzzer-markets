package markets.buzzer.feature.paywall

import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.spring
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

/** Card tilt in degrees from gravity, plus a drag offset that springs back. Read only in graphicsLayer. */
class Tilt(private val scope: CoroutineScope) {
    val sensorX = mutableFloatStateOf(0f)
    val sensorY = mutableFloatStateOf(0f)
    val dragX = Animatable(0f)
    val dragY = Animatable(0f)
    val x get() = (sensorX.floatValue + dragX.value).coerceIn(-MAX, MAX)
    val y get() = (sensorY.floatValue + dragY.value).coerceIn(-MAX, MAX)

    fun drag(dx: Float, dy: Float) = scope.launch {
        dragY.snapTo((dragY.value + dx * 0.08f).coerceIn(-MAX, MAX))
        dragX.snapTo((dragX.value - dy * 0.08f).coerceIn(-MAX, MAX))
    }

    fun release() {
        scope.launch { dragX.animateTo(0f, spring(dampingRatio = 0.5f, stiffness = 200f)) }
        scope.launch { dragY.animateTo(0f, spring(dampingRatio = 0.5f, stiffness = 200f)) }
    }

    companion object {
        const val MAX = 14f
    }
}

@Composable
fun rememberTilt(enabled: Boolean): Tilt {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val tilt = remember { Tilt(scope) }
    DisposableEffect(enabled) {
        val sm = context.getSystemService(SensorManager::class.java)
        val sensor = sm?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        if (!enabled || sm == null || sensor == null) return@DisposableEffect onDispose {}
        val base = FloatArray(2)
        var hasBase = false
        val listener = object : SensorEventListener {
            override fun onSensorChanged(e: SensorEvent) {
                if (!hasBase) {
                    base[0] = e.values[0]; base[1] = e.values[1]; hasBase = true
                }
                // Low-pass so hand shake does not jitter the card; about 2.4 degrees per m/s^2 off the resting pose.
                val ty = ((base[0] - e.values[0]) * 2.4f).coerceIn(-Tilt.MAX, Tilt.MAX)
                val tx = ((e.values[1] - base[1]) * 2.4f).coerceIn(-Tilt.MAX, Tilt.MAX)
                tilt.sensorY.floatValue += (ty - tilt.sensorY.floatValue) * 0.12f
                tilt.sensorX.floatValue += (tx - tilt.sensorX.floatValue) * 0.12f
            }

            override fun onAccuracyChanged(s: Sensor?, a: Int) = Unit
        }
        sm.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_GAME)
        onDispose { sm.unregisterListener(listener) }
    }
    return tilt
}

/** Drag to tilt, for devices without a sensor or when the phone lies flat. */
fun Modifier.tiltDrag(tilt: Tilt): Modifier = pointerInput(tilt) {
    detectDragGestures(onDragEnd = tilt::release, onDragCancel = tilt::release) { change, amount ->
        change.consume()
        tilt.drag(amount.x, amount.y)
    }
}

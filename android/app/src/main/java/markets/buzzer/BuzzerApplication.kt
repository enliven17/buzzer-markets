package markets.buzzer

import android.app.Application
import kotlinx.coroutines.launch

class BuzzerApplication : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        container.scope.launch { if (container.prefs.current().kickoffAlerts) container.kickoffs.start() }
    }
}

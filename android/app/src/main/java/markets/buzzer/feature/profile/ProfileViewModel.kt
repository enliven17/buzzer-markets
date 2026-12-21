package markets.buzzer.feature.profile

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import markets.buzzer.AppContainer
import markets.buzzer.data.api.Team
import markets.buzzer.data.api.TxRequest
import markets.buzzer.feature.onboarding.LEAGUES
import markets.buzzer.feature.onboarding.sportsOf

enum class ProfileBusy { Connect, Faucet, EndSession }

class ProfileViewModel(private val app: AppContainer) : ViewModel() {
    /** ESPN teams per league slug: logos for the Following tiles and options for the editor. */
    private val _teams = MutableStateFlow<Map<String, List<Team>>>(emptyMap())
    val teams = _teams.asStateFlow()
    private val _busy = MutableStateFlow<ProfileBusy?>(null)
    val busy = _busy.asStateFlow()
    private val _error = MutableStateFlow<String?>(null)
    val error = _error.asStateFlow()

    init {
        viewModelScope.launch { app.prefs.session.map { it.leagues }.distinctUntilChanged().collect(::loadTeams) }
        viewModelScope.launch { runCatching { app.accounts.loadTerms() } }
    }

    fun loadTeams(leagues: Set<String>) {
        LEAGUES.filter { it.slug in leagues && it.hasTeams && it.slug !in _teams.value }.forEach { l ->
            viewModelScope.launch {
                val list = runCatching { app.espn.teams(l.espnSport, l.slug) }.getOrDefault(emptyList())
                if (list.isNotEmpty()) _teams.update { it + (l.slug to list) }
            }
        }
    }

    fun connect(sender: ActivityResultSender) = run(ProfileBusy.Connect) { app.wallet.connect(sender) }

    fun faucet(owner: String, onDone: () -> Unit) = run(ProfileBusy.Faucet, onDone) { app.accounts.faucet(owner) }

    /** Ends live trading: undelegates the account from the rollup back to the base layer. */
    fun endSession(sender: ActivityResultSender, owner: String) = run(ProfileBusy.EndSession) {
        app.trader.run(sender, TxRequest("undelegate", owner))
        app.accounts.refresh(owner)
    }

    fun refresh(owner: String) = viewModelScope.launch { runCatching { app.accounts.refresh(owner) } }

    fun setDefaultBet(dollars: Int) = viewModelScope.launch { app.prefs.setDefaultBet(dollars) }
    fun setTheme(theme: String) = viewModelScope.launch { app.prefs.setTheme(theme) }

    fun savePicks(leagues: Set<String>, teams: Set<String>) = viewModelScope.launch {
        app.prefs.setPicks(sportsOf(leagues), leagues, teams)
        // New picks may follow games the hourly refresh has not seen yet.
        if (app.prefs.current().kickoffAlerts) app.kickoffs.start()
    }

    private fun run(kind: ProfileBusy, onDone: () -> Unit = {}, block: suspend () -> Unit) {
        if (_busy.value != null) return
        _busy.value = kind
        _error.value = null
        viewModelScope.launch {
            val err = runCatching { block() }.exceptionOrNull()
            _busy.value = null
            _error.value = err?.message?.let { if ("rate limited" in it || "per 10 minutes" in it) "Faucet used recently. Try again in 10 minutes." else it }
            if (err == null) onDone()
        }
    }
}

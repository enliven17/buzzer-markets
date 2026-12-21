package markets.buzzer.feature.onboarding

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import markets.buzzer.AppContainer

/** The practice replay runs in 30 seconds, whatever the number of points. */
private const val REPLAY_MS = 30_000L
private const val HOOK_MS = 3_000L

class OnboardingViewModel(private val app: AppContainer, notifyAvailable: Boolean) : ViewModel() {
    val replay: PracticeReplay = app.practiceReplay
    private val _state = MutableStateFlow(OnboardingState(notifyAvailable = notifyAvailable))
    val state = _state.asStateFlow()
    private var playback: Job? = null

    init {
        viewModelScope.launch {
            val s = app.prefs.current()
            // Replaying the intro starts from the earlier picks, unless the user already tapped.
            _state.update { if (it.leagues.isEmpty() && it.teams.isEmpty()) it.copy(leagues = s.leagues, teams = s.teams) else it }
        }
        startHook()
    }

    private fun startHook() = viewModelScope.launch {
        delay(HOOK_MS)
        if (_state.value.step == Step.Hook) next()
    }

    fun next() = move(_state.value.next())
    fun back() = move(_state.value.back())

    fun toggleLeague(slug: String) = _state.update { it.toggleLeague(slug) }
    fun toggleTeam(key: String) = _state.update { it.toggleTeam(key) }

    fun pick(side: String) {
        _state.update { it.copy(practice = it.practice.pick(side, replay)) }
        playback?.cancel()
        playback = viewModelScope.launch {
            val every = REPLAY_MS / replay.points.size.coerceAtLeast(1)
            while (_state.value.practice.phase == Phase.Playing) {
                delay(every)
                _state.update { it.copy(practice = it.practice.tick(replay)) }
            }
        }
    }

    fun retry() {
        playback?.cancel()
        _state.update { it.copy(practice = Practice()) }
    }

    private fun move(to: OnboardingState) {
        if (to.step != Step.Practice) playback?.cancel()
        _state.value = to
        if (to.step == Step.Teams) loadTeams(to.leagues)
        if (to.done) finish(to)
    }

    private fun loadTeams(leagues: Set<String>) {
        LEAGUES.filter { it.slug in leagues && it.hasTeams && it.slug !in _state.value.teamOptions }.forEach { l ->
            viewModelScope.launch {
                val teams = runCatching { app.espn.teams(l.espnSport, l.slug) }.getOrDefault(emptyList())
                if (teams.isNotEmpty()) _state.update { it.copy(teamOptions = it.teamOptions + (l.slug to teams)) }
            }
        }
    }

    /** Saving opens Live: the gate follows the onboarded flag. */
    private fun finish(s: OnboardingState) {
        viewModelScope.launch {
            app.prefs.setPicks(sportsOf(s.leagues), s.leagues, s.teams)
            app.prefs.setOnboarded()
            if (app.prefs.current().kickoffAlerts) app.kickoffs.start()
            // This ViewModel lives as long as the activity, so "Replay intro" in Profile must find it back at the start.
            // Wait out the fade to Live first, so the leaving screen never flashes the hook.
            delay(1_000)
            _state.value = OnboardingState(notifyAvailable = s.notifyAvailable, leagues = s.leagues, teams = s.teams, teamOptions = s.teamOptions)
            startHook()
        }
    }
}

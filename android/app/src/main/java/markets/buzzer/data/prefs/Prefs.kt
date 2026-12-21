package markets.buzzer.data.prefs

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.store by preferencesDataStore("buzzer")

data class Session(
    val onboarded: Boolean = false,
    val sports: Set<String> = emptySet(),
    val owner: String? = null,
    val authToken: String? = null,
    /** ESPN league slugs ("nba", "eng.1") and "league:ABBR" team keys picked in onboarding. */
    val leagues: Set<String> = emptySet(),
    val teams: Set<String> = emptySet(),
    /** Set from Profile: show the intro again even though the user has onboarded. */
    val replayIntro: Boolean = false,
    /** The Live checklist card: on after the onboarding finishes, off once dismissed. Never on for users onboarded before it. */
    val checklist: Boolean = false,
    val firstBet: Boolean = false,
    /** Profile's "Kickoff alerts"; posting also needs the notification permission. */
    val kickoffAlerts: Boolean = true,
    /** Order sheet starting amount in dollars, one of [BET_AMOUNTS]. */
    val defaultBet: Int = 20,
    /** "system", "light" or "dark". */
    val theme: String = "system",
)

val BET_AMOUNTS = listOf(5, 10, 20, 50)

class Prefs(private val context: Context) {
    private val onboardedKey = booleanPreferencesKey("onboarded")
    private val sportsKey = stringSetPreferencesKey("sports")
    private val ownerKey = stringPreferencesKey("owner")
    private val tokenKey = stringPreferencesKey("auth_token")
    private val leaguesKey = stringSetPreferencesKey("leagues")
    private val teamsKey = stringSetPreferencesKey("teams")
    private val replayKey = booleanPreferencesKey("replay_intro")
    private val checklistKey = booleanPreferencesKey("checklist")
    private val firstBetKey = booleanPreferencesKey("first_bet")
    private val kickoffKey = booleanPreferencesKey("kickoff_alerts")
    private val betKey = intPreferencesKey("default_bet")
    private val themeKey = stringPreferencesKey("theme")
    private val notifiedKey = stringSetPreferencesKey("kickoff_notified")

    val session: Flow<Session> = context.store.data.map {
        Session(
            it[onboardedKey] ?: false, it[sportsKey] ?: emptySet(), it[ownerKey], it[tokenKey],
            it[leaguesKey] ?: emptySet(), it[teamsKey] ?: emptySet(), it[replayKey] ?: false, it[checklistKey] ?: false, it[firstBetKey] ?: false,
            it[kickoffKey] ?: true, it[betKey] ?: 20, it[themeKey] ?: "system",
        )
    }

    suspend fun current(): Session = session.first()

    suspend fun connected(owner: String, authToken: String?) = context.store.edit {
        it[ownerKey] = owner
        it[onboardedKey] = true
        if (authToken != null) it[tokenKey] = authToken else it.remove(tokenKey)
    }

    suspend fun setPicks(sports: Set<String>, leagues: Set<String>, teams: Set<String>) = context.store.edit {
        it[sportsKey] = sports
        it[leaguesKey] = leagues
        it[teamsKey] = teams
    }

    /** Finished onboarding without a wallet; browsing is free. The first run also turns the Live checklist on. */
    suspend fun setOnboarded() = context.store.edit {
        if (it[checklistKey] == null) it[checklistKey] = true
        it[onboardedKey] = true
        it[replayKey] = false
    }

    suspend fun replayIntro() = context.store.edit { it[replayKey] = true }

    suspend fun dismissChecklist() = context.store.edit { it[checklistKey] = false }

    suspend fun setFirstBet() = context.store.edit { it[firstBetKey] = true }

    suspend fun setDefaultBet(dollars: Int) = context.store.edit { it[betKey] = dollars }

    suspend fun setTheme(theme: String) = context.store.edit { it[themeKey] = theme }

    suspend fun setKickoffAlerts(on: Boolean) = context.store.edit { it[kickoffKey] = on }

    /** Markets whose kickoff was already posted. */
    suspend fun notified(): Set<String> = context.store.data.first()[notifiedKey] ?: emptySet()

    // shortcut: grows by one id per alert and never prunes; trim to recent ids if it ever matters.
    suspend fun markNotified(marketId: String) = context.store.edit { it[notifiedKey] = (it[notifiedKey] ?: emptySet()) + marketId }

    suspend fun disconnect() = context.store.edit {
        it.remove(ownerKey)
        it.remove(tokenKey)
    }
}

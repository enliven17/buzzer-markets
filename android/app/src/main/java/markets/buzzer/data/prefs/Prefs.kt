package markets.buzzer.data.prefs

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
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
)

class Prefs(private val context: Context) {
    private val onboardedKey = booleanPreferencesKey("onboarded")
    private val sportsKey = stringSetPreferencesKey("sports")
    private val ownerKey = stringPreferencesKey("owner")
    private val tokenKey = stringPreferencesKey("auth_token")

    val session: Flow<Session> = context.store.data.map {
        Session(it[onboardedKey] ?: false, it[sportsKey] ?: emptySet(), it[ownerKey], it[tokenKey])
    }

    suspend fun current(): Session = session.first()

    suspend fun setSports(sports: Set<String>) = context.store.edit { it[sportsKey] = sports }

    suspend fun connected(owner: String, authToken: String?) = context.store.edit {
        it[ownerKey] = owner
        it[onboardedKey] = true
        if (authToken != null) it[tokenKey] = authToken else it.remove(tokenKey)
    }

    /** Finished onboarding without a wallet; browsing is free. */
    suspend fun setOnboarded() = context.store.edit { it[onboardedKey] = true }

    suspend fun disconnect() = context.store.edit {
        it.remove(ownerKey)
        it.remove(tokenKey)
    }
}

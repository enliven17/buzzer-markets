package markets.buzzer.feature.profile

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import markets.buzzer.data.api.Team
import markets.buzzer.feature.onboarding.OnboardingState
import markets.buzzer.feature.onboarding.SportsPage
import markets.buzzer.feature.onboarding.Step
import markets.buzzer.feature.onboarding.TeamsPage
import markets.buzzer.feature.onboarding.steps
import markets.buzzer.feature.onboarding.toggleLeague
import markets.buzzer.feature.onboarding.toggleTeam
import markets.buzzer.ui.components.PrimaryButton
import markets.buzzer.ui.theme.Buzzer

/** The onboarding sports and teams steps in a sheet; saving replaces the picks. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
internal fun FollowingSheet(
    leagues: Set<String>,
    teams: Set<String>,
    options: Map<String, List<Team>>,
    loadTeams: (Set<String>) -> Unit,
    onSave: (Set<String>, Set<String>) -> Unit,
    onDismiss: () -> Unit,
) {
    var state by remember { mutableStateOf(OnboardingState(step = Step.Sports, leagues = leagues, teams = teams, notifyAvailable = false)) }
    val current = state.copy(teamOptions = options)
    val hasTeams = Step.Teams in current.steps()
    ModalBottomSheet(
        onDismissRequest = onDismiss,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
        shape = RoundedCornerShape(topStart = 32.dp, topEnd = 32.dp),
        containerColor = Buzzer.colors.background,
        tonalElevation = 0.dp,
        dragHandle = { Spacer(Modifier.height(12.dp)) },
    ) {
        Column(Modifier.fillMaxHeight(0.88f).navigationBarsPadding().padding(horizontal = 24.dp)) {
            Box(Modifier.weight(1f).fillMaxWidth()) {
                if (state.step == Step.Teams) TeamsPage(current) { state = state.toggleTeam(it) }
                else SportsPage(state.leagues) { state = state.toggleLeague(it) }
            }
            val save = { onSave(state.leagues, state.teams); onDismiss() }
            when {
                state.step == Step.Sports && hasTeams -> PrimaryButton("Continue", { loadTeams(state.leagues); state = state.copy(step = Step.Teams) }, Modifier.fillMaxWidth().padding(vertical = 16.dp))
                else -> PrimaryButton("Save", save, Modifier.fillMaxWidth().padding(vertical = 16.dp))
            }
        }
    }
}

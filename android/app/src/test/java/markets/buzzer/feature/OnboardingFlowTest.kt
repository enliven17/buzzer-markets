package markets.buzzer.feature

import markets.buzzer.data.api.AppJson
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Team
import markets.buzzer.data.prefs.Session
import markets.buzzer.feature.live.Task
import markets.buzzer.feature.live.boardRank
import markets.buzzer.feature.live.checklist
import markets.buzzer.feature.onboarding.OnboardingState
import markets.buzzer.feature.onboarding.Phase
import markets.buzzer.feature.onboarding.Practice
import markets.buzzer.feature.onboarding.PracticeReplay
import markets.buzzer.feature.onboarding.ReplayPoint
import markets.buzzer.feature.onboarding.Step
import markets.buzzer.feature.onboarding.back
import markets.buzzer.feature.onboarding.next
import markets.buzzer.feature.onboarding.pick
import markets.buzzer.feature.onboarding.profit
import markets.buzzer.feature.onboarding.segment
import markets.buzzer.feature.onboarding.segments
import markets.buzzer.feature.onboarding.sportsOf
import markets.buzzer.feature.onboarding.steps
import markets.buzzer.feature.onboarding.tick
import markets.buzzer.feature.onboarding.toggleLeague
import markets.buzzer.feature.onboarding.toggleTeam
import markets.buzzer.feature.onboarding.won
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class OnboardingFlowTest {
    private val replay = PracticeReplay(
        home = Team(name = "Boston Celtics", abbr = "BOS"), away = Team(name = "Detroit Pistons", abbr = "DET"),
        points = listOf(ReplayPoint(p = 0.6), ReplayPoint(h = 50, a = 55, p = 0.4, t = "Cade makes 3"), ReplayPoint(h = 118, a = 115, p = 0.98)),
    )

    @Test fun `teams step appears only for leagues with teams and shares the sports segment`() {
        val none = OnboardingState()
        assertEquals(listOf(Step.Hook, Step.Sports, Step.Practice, Step.Settle, Step.Notify), none.steps())
        assertEquals(listOf(Step.Hook, Step.Sports, Step.Practice, Step.Settle, Step.Notify), none.toggleLeague("atp").steps())
        val nba = none.toggleLeague("nba").copy(step = Step.Sports)
        assertEquals(Step.Teams, nba.next().step)
        assertEquals(5, nba.segments())
        assertEquals(nba.segment(), nba.next().segment())
    }

    @Test fun `next walks to done, back stops at the first step, and old Android skips notify`() {
        var s = OnboardingState(notifyAvailable = false)
        assertEquals(s, s.back())
        val seen = mutableListOf(s.step)
        while (!s.done) { s = s.next(); if (!s.done) seen += s.step }
        assertEquals(listOf(Step.Hook, Step.Sports, Step.Practice, Step.Settle), seen)
        assertEquals(Step.Practice, OnboardingState(step = Step.Settle).back().step)
    }

    @Test fun `teams cap at three and leave with their league`() {
        var s = OnboardingState().toggleLeague("nba").toggleLeague("eng.1")
        listOf("nba:BOS", "nba:LAL", "eng.1:ARS", "eng.1:CHE").forEach { s = s.toggleTeam(it) }
        assertEquals(setOf("nba:BOS", "nba:LAL", "eng.1:ARS"), s.teams)
        assertEquals(setOf("eng.1:ARS"), s.toggleLeague("nba").teams)
        assertEquals(setOf("nba", "football"), sportsOf(s.leagues))
    }

    @Test fun `practice buys at the current price, plays to the end and pays honestly`() {
        val yes = Practice().pick("yes", replay)
        assertEquals(Phase.Playing, yes.phase)
        assertEquals(0.6, yes.entry, 1e-9)
        val done = yes.tick(replay).tick(replay)
        assertEquals(Phase.Result, done.phase)
        assertEquals(done, done.tick(replay))
        assertTrue(done.won(replay))
        assertEquals(10 / 0.6 - 10, done.profit(replay), 1e-9)
        val no = Practice().pick("no", replay).tick(replay).tick(replay)
        assertEquals(0.4, no.entry, 1e-9)
        assertFalse(no.won(replay))
        assertEquals(-10.0, no.profit(replay), 1e-9)
        assertEquals("Will the Celtics beat the Pistons?", replay.question)
    }

    @Test fun `bundled replay is a real game with a final score`() {
        val f = listOf("src/main/res/raw/practice_replay.json", "app/src/main/res/raw/practice_replay.json").map(::File).first { it.exists() }
        val r = AppJson.decodeFromString<PracticeReplay>(f.readText())
        assertEquals("BOS", r.home.abbr)
        assertTrue(r.points.size >= 60)
        assertEquals(118 to 115, r.points.last().h to r.points.last().a)
    }

    @Test fun `checklist starts with practice ticked and hides when complete or dismissed`() {
        val fresh = checklist(Session(onboarded = true, checklist = true))
        assertTrue(fresh.visible)
        assertTrue(fresh.done(Task.Practice))
        assertFalse(fresh.done(Task.Connect))
        val connected = checklist(Session(checklist = true, owner = "Abc"))
        assertTrue(connected.done(Task.Connect) && connected.visible)
        assertFalse(checklist(Session(checklist = true, owner = "Abc", firstBet = true)).visible)
        assertFalse(checklist(Session(checklist = false)).visible)
    }

    @Test fun `picked teams lead the board, then leagues, then sports`() {
        fun g(league: String, home: String, sport: String = "soccer") = Game("k", "m", league = league, leagueName = "", sport = sport, home = Team(abbr = home), away = Team(abbr = "XXX"))
        val s = Session(sports = setOf("football"), leagues = setOf("esp.1"), teams = setOf("eng.1:ARS"))
        assertEquals(0, boardRank(g("eng.1", "ARS"), s))
        assertEquals(1, boardRank(g("esp.1", "RMA"), s))
        assertEquals(2, boardRank(g("ita.1", "JUV"), s))
        assertEquals(3, boardRank(g("nba", "BOS", "basketball"), s))
        assertEquals(3, boardRank(null, s))
    }
}

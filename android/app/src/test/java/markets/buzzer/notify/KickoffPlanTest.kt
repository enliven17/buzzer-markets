package markets.buzzer.notify

import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Team
import markets.buzzer.data.prefs.Session
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class KickoffPlanTest {
    private val now = 1_800_000_000_000L
    private val nowSec = now / 1000

    private fun game(id: String, league: String = "nba", home: String = "BOS", away: String = "DET", state: String = "pre", start: Long = nowSec + 3600, key: String = "$league:$id") =
        Game(key = key, marketId = id, league = league, state = state, start = start, home = Team(abbr = home), away = Team(abbr = away))

    @Test fun `nothing picked follows nothing`() {
        assertFalse(follows(game("1"), Session()))
    }

    @Test fun `a picked team is followed and its league mates are not`() {
        val s = Session(leagues = setOf("nba"), teams = setOf("nba:BOS"))
        assertTrue(follows(game("1", home = "BOS"), s))
        assertTrue(follows(game("2", home = "NYK", away = "bos"), s))
        assertFalse(follows(game("3", home = "NYK", away = "LAL"), s))
    }

    @Test fun `a league with no picked teams follows all its games`() {
        val s = Session(leagues = setOf("nba", "eng.1"), teams = setOf("nba:BOS"))
        assertTrue(follows(game("1", league = "eng.1", home = "ARS", away = "CHE"), s))
        assertFalse(follows(game("2", league = "esp.1", home = "RMA", away = "BAR"), s))
    }

    @Test fun `sports alone and replays are not followed`() {
        assertFalse(follows(game("1"), Session(sports = setOf("nba"))))
        assertFalse(follows(game("1", key = "replay:nba:1"), Session(leagues = setOf("nba"))))
    }

    private val nba = Session(leagues = setOf("nba"))

    @Test fun `plan delays each followed upcoming game to its start`() {
        val out = plan(listOf(game("1"), game("2", league = "nfl")), nba, now, emptyMap(), emptySet())
        assertEquals(listOf(Kickoff("1", nowSec + 3600, 3_600_000)), out)
    }

    @Test fun `plan skips started, finished, past and notified games`() {
        val games = listOf(game("1", state = "in"), game("2", state = "post"), game("3", start = nowSec - 60), game("4", start = nowSec), game("5"))
        assertEquals(emptyList<Kickoff>(), plan(games, nba, now, emptyMap(), setOf("5")))
    }

    @Test fun `plan dedupes by market and keeps an unchanged schedule`() {
        val games = listOf(game("1"), game("1"), game("2"))
        assertEquals(listOf("1"), plan(games, nba, now, mapOf("2" to nowSec + 3600), emptySet()).map { it.marketId })
    }

    @Test fun `plan reschedules a game whose start moved`() {
        val out = plan(listOf(game("1", start = nowSec + 7200)), nba, now, mapOf("1" to nowSec + 3600), emptySet())
        assertEquals(listOf(Kickoff("1", nowSec + 7200, 7_200_000)), out)
    }

    @Test fun `post when live or about to start, not when postponed, over or notified`() {
        assertTrue(shouldPost(game("1", state = "in", start = nowSec), nba, now, emptySet()))
        assertTrue(shouldPost(game("1", start = nowSec + 60), nba, now, emptySet()))
        assertFalse(shouldPost(game("1", start = nowSec + 3600), nba, now, emptySet()))
        assertFalse(shouldPost(game("1", state = "post", start = nowSec), nba, now, emptySet()))
        assertFalse(shouldPost(game("1", state = "in", start = nowSec - 3600), nba, now, emptySet()))
        assertFalse(shouldPost(game("1", state = "in", start = nowSec), nba, now, setOf("1")))
        assertFalse(shouldPost(null, nba, now, emptySet()))
    }
}

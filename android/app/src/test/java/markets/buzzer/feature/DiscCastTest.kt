package markets.buzzer.feature

import markets.buzzer.data.api.Team
import markets.buzzer.feature.paywall.frontAddress
import markets.buzzer.ui.components.Cast
import markets.buzzer.ui.components.castFor
import markets.buzzer.ui.components.hubPrint
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DiscCastTest {
    @Test fun `NBA teams get their own cast and others the nearest colour`() {
        assertEquals(Cast.LAL, castFor(Team(abbr = "lal")))
        assertEquals(Cast.BOS, castFor(Team(abbr = "KOC", color = "008A3A")))
        assertEquals(Cast.MIA, castFor(Team(abbr = "TRAB", color = "A0102A")))
        assertNull(castFor(Team(abbr = "XYZ")))
        assertNull(castFor(null))
    }

    @Test fun `front address is two groups of four without dots`() {
        assertEquals("7bLh 4rQe", frontAddress("7bLhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4rQe"))
        assertEquals("abc", frontAddress("abc"))
    }

    @Test fun `hub ring prints the matchup or the tagline`() {
        assertEquals("PHI  v  CHA  NBA", hubPrint(Team(abbr = "phi"), Team(abbr = "cha"), "NBA"))
        assertEquals("KOC  v  TRAB  SUPER LIG", hubPrint(Team(abbr = "KOC"), Team(abbr = "TRAB"), "Super Lig"))
        assertEquals("KOC  v  TRAB", hubPrint(Team(abbr = "KOC"), Team(abbr = "TRAB")))
        assertEquals("trade every play", hubPrint(null, null))
    }
}

package markets.buzzer.feature

import markets.buzzer.data.passTotal
import org.junit.Assert.assertEquals
import org.junit.Test

class PassDiscountTest {
    @Test
    fun matchesTheProgram() {
        assertEquals(5.0, passTotal(5.0, 1), 1e-9)
        assertEquals(13.5, passTotal(5.0, 3), 1e-9)
        assertEquals(25.5, passTotal(5.0, 6), 1e-9)
        assertEquals(48.0, passTotal(5.0, 12), 1e-9)
    }
}

package markets.buzzer.data.wallet

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class StaleTokenTest {
    @Test fun `refused token is dropped`() = assertTrue(Wallet.staleToken(hadToken = true, message = "Auth token invalid"))

    @Test fun `silent reauthorize that never answers is dropped`() =
        assertTrue(Wallet.staleToken(hadToken = true, message = "Timed out while waiting for result"))

    @Test fun `fresh authorize keeps nothing to drop`() = assertFalse(Wallet.staleToken(hadToken = false, message = "Auth token invalid"))

    @Test fun `user decline is not a token problem`() = assertFalse(Wallet.staleToken(hadToken = true, message = "User did not authorize signing"))

    @Test fun `association failure is not a token problem`() =
        assertFalse(Wallet.staleToken(hadToken = true, message = "Timed out waiting for local association to be ready"))
}

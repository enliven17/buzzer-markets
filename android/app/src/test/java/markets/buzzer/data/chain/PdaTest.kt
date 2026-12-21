package markets.buzzer.data.chain

import org.junit.Assert.assertEquals
import org.junit.Test

/** Vectors computed with @solana/web3.js findProgramAddressSync and spl-token. */
class PdaTest {
    private val program = Base58.decode("yZUKaoPTHCX2MZmdrUim2EcoYjQJukz8YoWNAmnZ7Q9")
    private val owner = Base58.decode("MAS1Dt9qreoRMQ14YQuhg8UTZMMzDdKhmkZMECCzk57")

    @Test fun config() = assertEquals("49m5BDQHDj7LqzaZkLufkhLf9NGASGJPwuWBBaBznVL2", Base58.encode(Addresses.config(program)))

    @Test fun pass() = assertEquals("BxgvGyxBprzBa2gosc8SM5jffc2LRg4LEoSUg1c8TmCM", Base58.encode(Addresses.pass(owner, program)))

    // Bump 251: exercises the on-curve rejection path.
    @Test fun lowBump() = assertEquals(
        "B19w8oaUeLbbJfj8WUVSG2vnfxLenFvBmAuh62Z8wH4G",
        Base58.encode(Pda.find(listOf("market".toByteArray(), ByteArray(8)), program)),
    )

    @Test fun ata() = assertEquals(
        "3JsyUiZF6DdR4oymo5rsEa3YghugoSANJxEpWArd6t3W",
        Base58.encode(Addresses.ata(owner, Base58.decode(Addresses.DEVNET_USD))),
    )

    @Test fun base58RoundTrip() {
        val bytes = byteArrayOf(0, 0, 1, 2, -1)
        assertEquals(bytes.toList(), Base58.decode(Base58.encode(bytes)).toList())
    }
}

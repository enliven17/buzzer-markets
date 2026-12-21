package markets.buzzer.data.chain

import markets.buzzer.BuildConfig
import markets.buzzer.data.api.SolanaRpc
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** On-chain facts the HTTP API does not expose: pass expiry, pass price and wallet USD. */
data class ChainState(
    val passExpires: Long? = null,
    val passPrice: Double? = null,
    val passSecs: Long? = null,
    val walletUsd: Double = 0.0,
    /** Wallet SOL for fees; null when the read failed. */
    val walletSol: Double? = null,
) {
    fun hasPass(nowSec: Long = System.currentTimeMillis() / 1000) = (passExpires ?: 0) > nowSec
}

class ChainReader(private val rpc: SolanaRpc) {

    suspend fun read(owner: String): ChainState {
        val ownerKey = Base58.decode(owner)
        val (config, pass) = rpc.accounts(
            BuildConfig.BASE_RPC,
            listOf(Base58.encode(Addresses.config()), Base58.encode(Addresses.pass(ownerKey))),
        )
        val mint = config?.takeIf { it.size >= MINT_AT + 32 }?.copyOfRange(MINT_AT, MINT_AT + 32) ?: Base58.decode(Addresses.DEVNET_USD)
        val ata = rpc.accounts(BuildConfig.BASE_RPC, listOf(Base58.encode(Addresses.ata(ownerKey, mint)))).first()
        return ChainState(
            passExpires = pass?.takeIf { it.size >= 48 }?.let { le(it).getLong(40) },
            passPrice = config?.takeIf { it.size >= PASS_AT + 16 }?.let { le(it).getLong(PASS_AT) / 1e6 },
            passSecs = config?.takeIf { it.size >= PASS_AT + 16 }?.let { le(it).getLong(PASS_AT + 8) },
            walletUsd = ata?.takeIf { it.size >= 72 }?.let { le(it).getLong(64) / 1e6 } ?: 0.0,
            walletSol = runCatching { rpc.balance(BuildConfig.BASE_RPC, owner) }.getOrNull(),
        )
    }

    /** Pass price and period from the program config alone, readable before any wallet is connected. */
    suspend fun terms(): ChainState {
        val config = rpc.accounts(BuildConfig.BASE_RPC, listOf(Base58.encode(Addresses.config()))).first()
        return ChainState(
            passPrice = config?.takeIf { it.size >= PASS_AT + 16 }?.let { le(it).getLong(PASS_AT) / 1e6 },
            passSecs = config?.takeIf { it.size >= PASS_AT + 16 }?.let { le(it).getLong(PASS_AT + 8) },
        )
    }

    private fun le(b: ByteArray) = ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN)

    private companion object {
        // Config: 8 discriminator + admin, creator, oracle, auditor, then usdc_mint.
        const val MINT_AT = 8 + 4 * 32
        // After 7 pubkeys (232), Params (56), five u64 (40) and three single bytes.
        const val PASS_AT = 232 + 56 + 40 + 3
    }
}

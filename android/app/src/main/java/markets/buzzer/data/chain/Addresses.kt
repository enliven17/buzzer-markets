package markets.buzzer.data.chain

import markets.buzzer.BuildConfig

object Addresses {
    val program: ByteArray = Base58.decode(BuildConfig.PROGRAM_ID)
    private val tokenProgram = Base58.decode("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA")
    private val ataProgram = Base58.decode("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL")
    const val DEVNET_USD = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"

    fun config(programId: ByteArray = program) = Pda.find(listOf("config".toByteArray()), programId)
    fun user(owner: ByteArray, programId: ByteArray = program) = Pda.find(listOf("user".toByteArray(), owner), programId)
    fun pass(owner: ByteArray, programId: ByteArray = program) = Pda.find(listOf("pass".toByteArray(), owner), programId)
    fun ata(owner: ByteArray, mint: ByteArray) = Pda.find(listOf(owner, tokenProgram, mint), ataProgram)
}

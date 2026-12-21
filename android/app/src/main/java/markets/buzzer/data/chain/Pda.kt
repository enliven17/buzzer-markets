package markets.buzzer.data.chain

import java.math.BigInteger
import java.security.MessageDigest

/** Program-derived addresses, matching PublicKey.findProgramAddressSync. */
object Pda {
    private val P: BigInteger = BigInteger.ONE.shiftLeft(255).subtract(BigInteger.valueOf(19))
    private val D: BigInteger = BigInteger.valueOf(-121665).multiply(BigInteger.valueOf(121666).modInverse(P)).mod(P)
    private val HALF: BigInteger = P.subtract(BigInteger.ONE).shiftRight(1)

    /** Ed25519 point decompression check: y must be canonical and (y^2-1)/(d*y^2+1) a square. */
    fun isOnCurve(key: ByteArray): Boolean {
        val le = key.reversedArray()
        le[0] = (le[0].toInt() and 0x7f).toByte()
        val y = BigInteger(1, le)
        if (y >= P) return false
        val y2 = y.multiply(y).mod(P)
        val u = y2.subtract(BigInteger.ONE).mod(P)
        val v = D.multiply(y2).add(BigInteger.ONE).mod(P)
        val x2 = u.multiply(v.modInverse(P)).mod(P)
        return x2.signum() == 0 || x2.modPow(HALF, P) == BigInteger.ONE
    }

    fun find(seeds: List<ByteArray>, program: ByteArray): ByteArray {
        for (bump in 255 downTo 0) {
            val sha = MessageDigest.getInstance("SHA-256")
            seeds.forEach(sha::update)
            sha.update(byteArrayOf(bump.toByte()))
            sha.update(program)
            sha.update("ProgramDerivedAddress".toByteArray())
            val hash = sha.digest()
            if (!isOnCurve(hash)) return hash
        }
        error("no viable bump")
    }
}

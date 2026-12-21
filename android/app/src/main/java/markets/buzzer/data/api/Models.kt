package markets.buzzer.data.api

import kotlinx.serialization.Serializable

@Serializable
data class PricePoint(val t: Long, val p: Double, val v: Double = 0.0)

@Serializable
data class TrailEntry(val t: Long, val kind: String = "", val note: String = "")

@Serializable
data class Market(
    val id: String,
    val question: String,
    val category: String = "",
    val summary: String = "",
    val openTime: Long = 0,
    val closeTime: Long = 0,
    val state: String = "open",
    val outcome: String? = null,
    val yesPrice: Double = 0.5,
    val change24h: Double = 0.0,
    val volume: Double = 0.0,
    val liquidity: Double = 0.0,
    val traders: Double = 0.0,
    val history: List<PricePoint> = emptyList(),
    val tags: List<String> = emptyList(),
    val oracleTrail: List<TrailEntry> = emptyList(),
)

@Serializable
data class Team(
    val name: String = "",
    val abbr: String = "",
    val logo: String? = null,
    val color: String? = null,
    val score: Double = 0.0,
)

@Serializable
data class Game(
    val key: String,
    val marketId: String,
    val league: String = "",
    val leagueName: String = "",
    val sport: String = "",
    val state: String = "pre",
    val clock: String = "",
    val start: Long = 0,
    val home: Team = Team(),
    val away: Team = Team(),
    val fair: Double? = null,
    val lastEvent: String? = null,
) {
    val live get() = state == "in"
}

/** One trade from the indexer, newest first in /activity. */
@Serializable
data class Trade(
    val id: String = "",
    val kind: String = "",
    val side: String = "",
    val leverage: Double = 1.0,
    val amount: Double = 0.0,
    val price: Double = 0.0,
    val t: Long = 0,
    val trader: String = "",
    val sig: String? = null,
)

@Serializable
data class Position(
    val marketId: Long,
    val side: String,
    val shares: Double,
    val debt: Double = 0.0,
    val accrued: Double = 0.0,
    val margin: Double = 0.0,
    val openedAt: Long = 0,
)

@Serializable
data class Account(
    val exists: Boolean = false,
    val delegated: Boolean = false,
    val balance: Double = 0.0,
    val deposited: Double = 0.0,
    val realizedPnl: Double = 0.0,
    val positions: List<Position> = emptyList(),
)

@Serializable
data class Quote(
    val priceYes: Double = 0.5,
    val maxLeverage: Double = 1.0,
    val tradingOpen: Boolean = true,
    val notional: Double = 0.0,
    val fee: Double = 0.0,
    val shares: Double = 0.0,
    val avgPrice: Double = 0.0,
    val priceAfter: Double = 0.0,
    val payoutIfWin: Double = 0.0,
    val liquidationPrice: Double? = null,
)

@Serializable
data class BuiltTx(val transaction: String, val layer: String, val rpc: String, val signers: List<String> = emptyList())

/** Body for POST /tx; null fields are left out so the server sees them as undefined. */
data class TxRequest(
    val action: String,
    val owner: String,
    val marketId: Long? = null,
    val side: String? = null,
    val margin: Double? = null,
    val leverage: Double? = null,
    val fraction: Double? = null,
    val slippageBps: Int? = null,
    val amount: Double? = null,
)

class ApiException(message: String, val status: Int = 0) : Exception(message)

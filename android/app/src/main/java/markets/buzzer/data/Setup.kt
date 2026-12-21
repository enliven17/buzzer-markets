package markets.buzzer.data

import markets.buzzer.data.api.Account
import markets.buzzer.data.chain.ChainState
import kotlin.math.floor

/** One-time trading setup, in the order the program needs it. */
enum class Step(val label: String) {
    Connect("Connect wallet"),
    Faucet("Get test funds"),
    Init("Create trading account"),
    Deposit("Deposit funds"),
    Pass("Start membership"),
    Delegate("Enable live trading"),
}

/** Mirrors the program's pass_discount_bps: 3 months 10%, 6 months 15%, a year 20%. */
fun passDiscountPct(periods: Int): Int = when {
    periods >= 12 -> 20
    periods >= 6 -> 15
    periods >= 3 -> 10
    else -> 0
}

/** What buy_pass charges for [periods] at [price] per period, in USD. */
fun passTotal(price: Double, periods: Int): Double = price * periods * (100 - passDiscountPct(periods)) / 100

data class Readiness(val account: Account, val chain: ChainState, val periods: Int = 1) {
    private val passCost get() = passTotal(chain.passPrice ?: 0.0, periods)
    val hasPass get() = chain.hasPass()
    private val deposited get() = account.deposited > 0

    /** Wallet USD still needed for the steps ahead (a deposit and the pass). */
    private val walletNeed get() = (if (deposited) 0.0 else 1.0) + (if (hasPass) 0.0 else passCost)

    fun done(step: Step): Boolean = when (step) {
        Step.Connect -> true
        Step.Faucet -> walletNeed == 0.0 || chain.walletUsd >= walletNeed
        Step.Init -> account.exists
        Step.Deposit -> deposited
        Step.Pass -> hasPass
        Step.Delegate -> account.delegated
    }

    val complete get() = Step.entries.all(::done)

    /** Deposit what the wallet holds, keeping the pass price back when the pass is still due. */
    fun depositAmount(): Double {
        val keep = if (hasPass) 0.0 else passCost
        return floor((chain.walletUsd - keep) * 100) / 100
    }
}

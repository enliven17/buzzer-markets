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

data class Readiness(val account: Account, val chain: ChainState, val periods: Int = 1) {
    private val passCost get() = (chain.passPrice ?: 0.0) * periods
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

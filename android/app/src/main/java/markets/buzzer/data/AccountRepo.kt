package markets.buzzer.data

import com.solana.mobilewalletadapter.clientlib.ActivityResultSender
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import markets.buzzer.data.api.ApiException
import markets.buzzer.data.api.BuzzerApi
import markets.buzzer.data.api.TxRequest
import markets.buzzer.data.chain.ChainReader
import markets.buzzer.data.wallet.Trader

/** Wallet account, pass and the resumable setup chain. */
class AccountRepo(private val api: BuzzerApi, private val chain: ChainReader, private val trader: Trader) {
    private val _readiness = MutableStateFlow<Readiness?>(null)
    val readiness: StateFlow<Readiness?> = _readiness.asStateFlow()
    private val running = Mutex()

    suspend fun refresh(owner: String): Readiness {
        val r = Readiness(api.account(owner), chain.read(owner))
        _readiness.value = r
        return r
    }

    fun clear() {
        _readiness.value = null
    }

    suspend fun faucet(owner: String) {
        api.faucet(owner)
        waitFor(owner) { it.chain.walletUsd > 0 }
    }

    /** Runs every unfinished step up to [until]; safe to call again after a failure. */
    suspend fun runSetup(sender: ActivityResultSender, owner: String, until: Step = Step.Delegate, onStep: (Step?) -> Unit) =
        running.withLock {
            try {
                for (step in Step.entries.takeWhile { it.ordinal <= until.ordinal }) {
                    if (refresh(owner).done(step)) continue
                    onStep(step)
                    execute(sender, owner, step)
                    waitFor(owner) { it.done(step) }
                }
            } finally {
                onStep(null)
            }
        }

    private suspend fun execute(sender: ActivityResultSender, owner: String, step: Step) {
        when (step) {
            Step.Faucet -> api.faucet(owner)
            Step.Init -> trader.run(sender, TxRequest("init", owner))
            Step.Deposit -> {
                val amount = readiness.value?.depositAmount() ?: 0.0
                if (amount <= 0) throw ApiException("Not enough test funds to deposit. Get test funds first.")
                trader.run(sender, TxRequest("deposit", owner, amount = amount))
            }
            Step.Pass -> trader.run(sender, TxRequest("pass", owner, amount = 1.0))
            Step.Delegate -> trader.run(sender, TxRequest("delegate", owner))
        }
    }

    /** The account endpoint is rate limited, so poll gently. */
    private suspend fun waitFor(owner: String, attempts: Int = 6, ok: (Readiness) -> Boolean) {
        repeat(attempts) {
            if (ok(refresh(owner))) return
            delay(2_500)
        }
    }
}

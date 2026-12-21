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
import markets.buzzer.data.wallet.Wallet
import markets.buzzer.data.wallet.WalletOps

/** Wallet account, pass and the resumable setup chain. */
class AccountRepo(private val api: BuzzerApi, private val chain: ChainReader, private val trader: Trader, private val wallet: Wallet) {
    private val _readiness = MutableStateFlow<Readiness?>(null)
    val readiness: StateFlow<Readiness?> = _readiness.asStateFlow()
    private val running = Mutex()

    /** Pass periods the user picked; the funding steps keep enough back for them. */
    @Volatile var periods = 1

    suspend fun refresh(owner: String): Readiness {
        val r = Readiness(api.account(owner), chain.read(owner), periods)
        _readiness.value = r
        return r
    }

    /** Pass terms for the membership sheet; kept from the last read so the price never flickers. */
    private val _terms = MutableStateFlow<markets.buzzer.data.chain.ChainState?>(null)
    val terms: StateFlow<markets.buzzer.data.chain.ChainState?> = _terms.asStateFlow()

    suspend fun loadTerms() {
        if (_terms.value == null) _terms.value = chain.terms()
    }

    fun clear() {
        _readiness.value = null
    }

    suspend fun faucet(owner: String) {
        api.faucet(owner)
        waitFor(owner) { it.chain.walletUsd > 0 }
    }

    /**
     * Connects if needed and runs every unfinished step in ONE wallet session, then [then] (for example the bet that
     * started it) in the same session. Each step is confirmed on chain before the next. Safe to call again after a
     * failure: finished steps are skipped. The faucet needs no wallet, so it runs first when the owner is known.
     */
    suspend fun runSetup(
        sender: ActivityResultSender,
        owner: String?,
        periods: Int = 1,
        onStep: (Step?) -> Unit,
        then: (suspend WalletOps.() -> Unit)? = null,
    ) = running.withLock {
        this.periods = periods
        try {
            if (owner != null && !refresh(owner).done(Step.Faucet)) {
                onStep(Step.Faucet)
                faucet(owner)
            }
            onStep(if (owner == null) Step.Connect else null)
            wallet.session(sender) {
                for (step in Step.entries) {
                    if (refresh(this.owner).done(step)) continue
                    onStep(step)
                    execute(this, step, periods)
                    waitFor(this.owner) { it.done(step) }
                    if (readiness.value?.done(step) != true) throw ApiException("${step.label} has not confirmed yet. Try again in a moment.")
                }
                then?.invoke(this)
            }
        } finally {
            onStep(null)
        }
    }

    /** Buys or extends the pass by [periods] in one session. */
    suspend fun extend(sender: ActivityResultSender, periods: Int) = running.withLock {
        wallet.session(sender) {
            with(trader) { submit(TxRequest("pass", owner, amount = periods.toDouble())) }
            refresh(owner)
        }
    }

    private suspend fun execute(ops: WalletOps, step: Step, periods: Int) = with(trader) {
        val owner = ops.owner
        when (step) {
            Step.Connect -> Unit
            Step.Faucet -> api.faucet(owner)
            Step.Init -> ops.submit(TxRequest("init", owner))
            Step.Deposit -> {
                val amount = readiness.value?.depositAmount() ?: 0.0
                if (amount <= 0) throw ApiException("Not enough test funds to deposit. Get test funds first.")
                ops.submit(TxRequest("deposit", owner, amount = amount))
            }
            Step.Pass -> ops.submit(TxRequest("pass", owner, amount = periods.toDouble()))
            Step.Delegate -> ops.submit(TxRequest("delegate", owner))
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

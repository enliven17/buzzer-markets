package markets.buzzer.notify

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import kotlinx.coroutines.flow.first
import markets.buzzer.BuzzerApplication
import markets.buzzer.MainActivity
import markets.buzzer.R
import markets.buzzer.data.api.BuzzerApi
import markets.buzzer.data.api.Game
import markets.buzzer.data.api.Market
import markets.buzzer.data.prefs.Prefs
import markets.buzzer.ui.components.cents
import java.util.concurrent.TimeUnit

/** On-device kickoff alerts: an hourly board refresh schedules one worker per followed game at its start time. */
class Kickoffs(private val context: Context, private val api: BuzzerApi, private val prefs: Prefs) {
    private val work get() = WorkManager.getInstance(context)
    private val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    /** Hourly refresh plus one now, so the first schedule needs no wait. Safe to call on every app start. */
    fun start() {
        work.enqueueUniquePeriodicWork(
            BOARD, ExistingPeriodicWorkPolicy.KEEP,
            PeriodicWorkRequestBuilder<BoardWorker>(1, TimeUnit.HOURS).setConstraints(online).build(),
        )
        work.enqueueUniqueWork(BOARD_NOW, ExistingWorkPolicy.REPLACE, OneTimeWorkRequestBuilder<BoardWorker>().setConstraints(online).build())
    }

    fun stop() {
        work.cancelUniqueWork(BOARD)
        work.cancelUniqueWork(BOARD_NOW)
        work.cancelAllWorkByTag(TAG)
    }

    /** Notifications are on for the app: the Android 13 permission granted and not blocked in settings. */
    fun allowed(): Boolean =
        NotificationManagerCompat.from(context).areNotificationsEnabled() &&
            (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED)

    suspend fun refresh() {
        val s = prefs.current()
        if (!s.kickoffAlerts) return stop()
        val pending = work.getWorkInfosByTagFlow(TAG).first().filter { !it.state.isFinished }
        val scheduled = pending.mapNotNull { info ->
            fun tag(prefix: String) = info.tags.firstOrNull { it.startsWith(prefix) }?.removePrefix(prefix)
            val id = tag(MARKET_TAG)
            val start = tag(START_TAG)?.toLongOrNull()
            if (id != null && start != null) id to start else null
        }.toMap()
        plan(api.live(), s, System.currentTimeMillis(), scheduled, prefs.notified()).forEach { k ->
            val req = OneTimeWorkRequestBuilder<KickoffWorker>()
                .setInitialDelay(k.delayMs, TimeUnit.MILLISECONDS)
                .setConstraints(online)
                .setInputData(workDataOf(KEY_MARKET to k.marketId))
                .addTag(TAG).addTag(MARKET_TAG + k.marketId).addTag(START_TAG + k.start)
                .build()
            // Only new or moved games reach here, so REPLACE never drops a still-valid schedule.
            work.enqueueUniqueWork(KICKOFF + k.marketId, ExistingWorkPolicy.REPLACE, req)
        }
    }

    /** Re-checks the game on the board, then posts. [marketId] is the board's id. */
    suspend fun fire(marketId: String) {
        val s = prefs.current()
        if (!s.kickoffAlerts || !allowed()) return
        val game = api.live().firstOrNull { it.marketId == marketId }
        if (!shouldPost(game, s, System.currentTimeMillis(), prefs.notified()) || game == null) return
        val market = api.market(marketId)
        prefs.markNotified(marketId)
        post(game, market)
    }

    private fun post(g: Game, m: Market) {
        val nm = context.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "Kickoffs", NotificationManager.IMPORTANCE_DEFAULT))
        val title = "${g.away.label()} at ${g.home.label()} is live"
        val open = Intent(context, MainActivity::class.java)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(MainActivity.EXTRA_MARKET, m.id)
        val tap = PendingIntent.getActivity(context, m.id.hashCode(), open, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        nm.notify(
            m.id.hashCode(),
            NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_notification)
                .setContentTitle(title)
                .setContentText("Yes ${cents(m.yesPrice)}. Trade every play.")
                .setContentIntent(tap)
                .setAutoCancel(true)
                .setGroup(GROUP)
                .build(),
        )
        // Android only bundles a group that has a summary.
        val live = nm.activeNotifications.filter { it.notification.group == GROUP && it.id != SUMMARY_ID }
        if (live.size >= 2) {
            val inbox = NotificationCompat.InboxStyle()
            live.forEach { inbox.addLine(it.notification.extras.getCharSequence(NotificationCompat.EXTRA_TITLE)) }
            nm.notify(
                SUMMARY_ID,
                NotificationCompat.Builder(context, CHANNEL)
                    .setSmallIcon(R.drawable.ic_notification)
                    .setContentTitle("${live.size} games are live")
                    .setStyle(inbox)
                    .setGroup(GROUP)
                    .setGroupSummary(true)
                    .setAutoCancel(true)
                    .build(),
            )
        }
    }

    private fun markets.buzzer.data.api.Team.label() = abbr.uppercase().ifBlank { name }

    companion object {
        const val TAG = "kickoff"
        private const val MARKET_TAG = "kickoff-market:"
        private const val START_TAG = "kickoff-start:"
        private const val BOARD = "kickoff-board"
        private const val BOARD_NOW = "kickoff-board-now"
        private const val KICKOFF = "kickoff:"
        const val KEY_MARKET = "market"
        private const val CHANNEL = "kickoffs"
        private const val GROUP = "markets.buzzer.KICKOFFS"
        private const val SUMMARY_ID = 1
    }
}

private val Context.kickoffs get() = (applicationContext as BuzzerApplication).container.kickoffs

class BoardWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result =
        runCatching { applicationContext.kickoffs.refresh() }.fold({ Result.success() }, { Result.retry() })
}

class KickoffWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val id = inputData.getString(Kickoffs.KEY_MARKET) ?: return Result.failure()
        // A few network retries; past that the game is too far in for a kickoff alert anyway.
        return runCatching { applicationContext.kickoffs.fire(id) }.fold({ Result.success() }, { if (runAttemptCount < 3) Result.retry() else Result.failure() })
    }
}

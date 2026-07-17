package com.astrojournal.matrix

import android.content.Context
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import java.util.concurrent.TimeUnit

object AlarmRuntime {
    const val PREFS = "astro_alarm_runtime"
    const val KEY_ALARMS = "alarms_json"
    const val KEY_SNAPSHOT = "snapshot_json"
    const val KEY_RULE_STATE = "rule_state_json"
    const val EXTRA_LAUNCH_PAYLOAD = "launch_payload"
    const val WORK_NAME = "astro_alarm_checks"

    fun schedule(context: Context) {
        val request = PeriodicWorkRequestBuilder<AlarmCheckWorker>(15, TimeUnit.MINUTES).build()
        WorkManager.getInstance(context).enqueueUniquePeriodicWork(
            WORK_NAME,
            ExistingPeriodicWorkPolicy.UPDATE,
            request,
        )
    }
}

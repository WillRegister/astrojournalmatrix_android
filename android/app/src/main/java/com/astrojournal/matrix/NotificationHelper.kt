package com.astrojournal.matrix

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject

object NotificationHelper {
    private const val DEFAULT_CHANNEL = "astro_signal_default"
    private const val ALARM_CHANNEL = "astro_signal_alarm"
    private const val RING_CHANNEL = "astro_signal_ring"
    private const val SILENT_CHANNEL = "astro_signal_silent"

    fun ensureChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return

        val manager = context.getSystemService(NotificationManager::class.java)
        val audioUsage = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()

        val channels = listOf(
            NotificationChannel(DEFAULT_CHANNEL, "Signal Default", NotificationManager.IMPORTANCE_DEFAULT).apply {
                setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION), audioUsage)
            },
            NotificationChannel(ALARM_CHANNEL, "Signal Alarm", NotificationManager.IMPORTANCE_HIGH).apply {
                setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), audioUsage)
            },
            NotificationChannel(RING_CHANNEL, "Signal Ring", NotificationManager.IMPORTANCE_HIGH).apply {
                setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), audioUsage)
            },
            NotificationChannel(SILENT_CHANNEL, "Signal Silent", NotificationManager.IMPORTANCE_LOW).apply {
                setSound(null, null)
                enableVibration(false)
            }
        )
        manager.createNotificationChannels(channels)
    }

    fun notify(context: Context, title: String, body: String, sound: String, journalPayload: String? = null) {
        ensureChannels(context)
        val channelId = when (sound) {
            "alarm" -> ALARM_CHANNEL
            "ring" -> RING_CHANNEL
            "silent" -> SILENT_CHANNEL
            else -> DEFAULT_CHANNEL
        }

        val contentIntent = PendingIntent.getActivity(
            context,
            ((System.currentTimeMillis() / 1000) % Int.MAX_VALUE).toInt(),
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra(AlarmRuntime.EXTRA_LAUNCH_PAYLOAD, journalPayload ?: buildJournalPayload(title, body))
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(contentIntent)
            .addAction(0, "LOG", contentIntent)
            .setAutoCancel(true)

        NotificationManagerCompat.from(context).notify((System.currentTimeMillis() % Int.MAX_VALUE).toInt(), builder.build())
    }

    fun buildJournalPayload(title: String, note: String): String =
        JSONObject()
            .put("type", "journal")
            .put("timestamp", java.time.Instant.now().toString())
            .put("title", title)
            .put("note", note)
            .toString()
}

package com.astrojournal.matrix

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.abs
import kotlin.math.floor

class AlarmCheckWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val prefs = applicationContext.getSharedPreferences(AlarmRuntime.PREFS, Context.MODE_PRIVATE)
        val alarmsJson = prefs.getString(AlarmRuntime.KEY_ALARMS, null) ?: return Result.success()
        val snapshotJson = prefs.getString(AlarmRuntime.KEY_SNAPSHOT, null) ?: return Result.success()

        val alarms = JSONArray(alarmsJson)
        val snapshot = JSONObject(snapshotJson)
        val state = JSONObject(prefs.getString(AlarmRuntime.KEY_RULE_STATE, "{}") ?: "{}")
        val current = extrapolateSnapshot(snapshot)

        for (index in 0 until alarms.length()) {
            val alarm = alarms.optJSONObject(index) ?: continue
            if (!alarm.optBoolean("enabled", true)) continue

            val id = alarm.optString("id")
            val subject = alarm.optString("subject")
            val trigger = alarm.optString("trigger")
            val label = alarm.optString("label")
            val sound = alarm.optString("sound", "default")
            val orb = alarm.optDouble("orb", 1.0)
            val subjectLongitude = current.optDouble(subject, Double.NaN)
            if (subjectLongitude.isNaN()) continue

            val ruleState = state.optJSONObject(id) ?: JSONObject()

            when (trigger) {
                "degree-step" -> {
                    val degree = floor(normalize(subjectLongitude)).toInt()
                    val lastDegree = ruleState.optInt("lastDegree", Int.MIN_VALUE)
                    if (lastDegree != Int.MIN_VALUE && degree != lastDegree) {
                        NotificationHelper.notify(
                            applicationContext,
                            label.ifBlank { "$subject degree step" },
                            "${glyph(subject)} $degree°",
                            sound,
                            NotificationHelper.buildJournalPayload(
                                title = label.ifBlank { "$subject degree step" },
                                note = "${glyph(subject)} moved into $degree°.",
                            ),
                        )
                    }
                    ruleState.put("lastDegree", degree)
                }

                "ingress" -> {
                    val sign = floor(normalize(subjectLongitude) / 30.0).toInt()
                    val lastSign = ruleState.optInt("lastSign", Int.MIN_VALUE)
                    if (lastSign != Int.MIN_VALUE && sign != lastSign) {
                        NotificationHelper.notify(
                            applicationContext,
                            label.ifBlank { "$subject ingress" },
                            "${glyph(subject)} ${zodiac(sign)}",
                            sound,
                            NotificationHelper.buildJournalPayload(
                                title = label.ifBlank { "$subject ingress" },
                                note = "${glyph(subject)} entered ${zodiac(sign)}.",
                            ),
                        )
                    }
                    ruleState.put("lastSign", sign)
                }

                "conjunction", "opposition" -> {
                    val targetAngle = if (trigger == "opposition") 180.0 else 0.0
                    val activePairs = ruleState.optJSONArray("activePairs") ?: JSONArray()
                    val activeSet = mutableSetOf<String>().apply {
                        for (i in 0 until activePairs.length()) add(activePairs.optString(i))
                    }
                    val nextSet = mutableSetOf<String>()

                    bodyNames().filter { it != subject }.forEach { other ->
                        val otherLongitude = current.optDouble(other, Double.NaN)
                        if (otherLongitude.isNaN()) return@forEach
                        val separation = angularSeparation(subjectLongitude, otherLongitude)
                        val delta = abs(separation - targetAngle)
                        val key = listOf(subject, other).sorted().joinToString(":")
                        if (delta <= orb) {
                            nextSet.add(key)
                            if (!activeSet.contains(key)) {
                                val symbol = if (trigger == "opposition") "☍" else "☌"
                                NotificationHelper.notify(
                                    applicationContext,
                                    label.ifBlank { "$subject $trigger $other" },
                                    "${glyph(subject)} $symbol ${glyph(other)} ${round2(separation)}°",
                                    sound,
                                    NotificationHelper.buildJournalPayload(
                                        title = label.ifBlank { "$subject $trigger $other" },
                                        note = "${glyph(subject)} $symbol ${glyph(other)} at ${round2(separation)}°.",
                                    ),
                                )
                            }
                        }
                    }

                    ruleState.put("activePairs", JSONArray(nextSet.toList()))
                }
            }

            state.put(id, ruleState)
        }

        prefs.edit().putString(AlarmRuntime.KEY_RULE_STATE, state.toString()).apply()
        return Result.success()
    }

    private fun extrapolateSnapshot(snapshot: JSONObject): JSONObject {
        val baseTimestamp = snapshot.optString("timestamp")
        val baseBodies = snapshot.optJSONObject("bodies") ?: JSONObject()
        val nowMillis = System.currentTimeMillis()
        val baseMillis = runCatching { java.time.Instant.parse(baseTimestamp).toEpochMilli() }.getOrElse { nowMillis }
        val deltaDays = (nowMillis - baseMillis) / 86400000.0
        val result = JSONObject()
        motionRates().forEach { (body, rate) ->
            val base = baseBodies.optDouble(body, Double.NaN)
            if (!base.isNaN()) result.put(body, normalize(base + rate * deltaDays))
        }
        return result
    }

    private fun motionRates() = mapOf(
        "sun" to 0.98564736,
        "moon" to 13.176358,
        "mercury" to 4.09233445,
        "venus" to 1.60213034,
        "mars" to 0.52402068,
        "jupiter" to 0.08308529,
        "saturn" to 0.03344414,
        "uranus" to 0.01172834,
        "neptune" to 0.00598103,
        "pluto" to 0.003964,
    )

    private fun bodyNames() = motionRates().keys

    private fun glyph(body: String) = mapOf(
        "sun" to "☉",
        "moon" to "☾",
        "mercury" to "☿",
        "venus" to "♀",
        "mars" to "♂",
        "jupiter" to "♃",
        "saturn" to "♄",
        "uranus" to "♅",
        "neptune" to "♆",
        "pluto" to "♇",
    )[body] ?: body

    private fun zodiac(index: Int) = listOf("♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓")[index.coerceIn(0, 11)]

    private fun normalize(value: Double): Double {
        val result = value % 360.0
        return if (result < 0) result + 360.0 else result
    }

    private fun angularSeparation(a: Double, b: Double): Double {
        val diff = abs(normalize(a) - normalize(b))
        return if (diff > 180.0) 360.0 - diff else diff
    }

    private fun round2(value: Double): String = ((value * 100.0).toInt() / 100.0).toString()
}

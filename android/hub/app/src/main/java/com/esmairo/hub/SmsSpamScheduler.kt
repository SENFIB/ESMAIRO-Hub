package com.esmairo.hub

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Telephony
import org.json.JSONArray
import org.json.JSONObject

/** Explicitly opted-in permanent deletions. Queue survives process death and reboot. */
object SmsSpamScheduler {
    // Existing rules cannot safely distinguish sensitive messages or offer recovery.
    // Fail closed until those protections are implemented; preserve the queue for review.
    private const val SAFETY_PAUSED = true
    private const val PREFS = "sms_spam_v1"
    private const val MIN = 60_000L
    private const val MAX = 43_200L * MIN
    private fun prefs(c: Context) = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    private fun queue(c: Context) = try { JSONArray(prefs(c).getString("queue", "[]")) } catch (_: Exception) { JSONArray() }
    private fun rules(c: Context) = try { JSONObject(prefs(c).getString("rules", "{}")) } catch (_: Exception) { JSONObject() }
    private fun address(s: String): String {
        val raw = s.trim().lowercase(java.util.Locale.ROOT)
        // Numeric senders may arrive with Persian digits, spacing or an Iranian country prefix.
        // Preserve alphanumeric sender IDs exactly apart from case/whitespace.
        if (raw.any { it.isLetter() }) return raw
        val digits = buildString { for (ch in raw) { val n = Character.digit(ch, 10); if (n >= 0) append(n) } }
        if (digits.isEmpty()) return raw
        return when {
            digits.startsWith("0098") && digits.length == 14 -> "0" + digits.drop(4)
            digits.startsWith("98") && digits.length == 12 -> "0" + digits.drop(2)
            else -> digits
        }
    }
    private fun defaultSms(c: Context) = DefaultSmsRole.isHeld(c)
    private fun pending(c: Context) = PendingIntent.getBroadcast(c, 82491, Intent(c, SmsSpamAlarmReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun arm(c: Context, notBefore: Long = 0L) {
        val a = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val p = pending(c); a.cancel(p)
        if (SAFETY_PAUSED) return
        val q = queue(c)
        var next = Long.MAX_VALUE
        for (i in 0 until q.length()) next = minOf(next, q.optJSONObject(i)?.optLong("due", Long.MAX_VALUE) ?: Long.MAX_VALUE)
        if (next == Long.MAX_VALUE) return
        val at = maxOf(next, notBefore, System.currentTimeMillis() + 1000L)
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || a.canScheduleExactAlarms()) a.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
            else a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p)
        } catch (_: SecurityException) { a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p) }
    }
    @Synchronized fun reschedule(c: Context) { try { arm(c) } catch (_: Exception) { } }
    @Synchronized fun state(c: Context): JSONObject = JSONObject().put("rules", rules(c)).put("queue", queue(c)).put("isDefault", defaultSms(c)).put("safetyPaused", SAFETY_PAUSED)
    @Synchronized fun setRule(c: Context, sender: String, minutes: Long): JSONObject {
        val key = address(sender)
        if (SAFETY_PAUSED && minutes != 0L) return JSONObject().put("ok", false).put("safetyPaused", true)
        if (!defaultSms(c) && minutes != 0L) return JSONObject().put("ok", false).put("needDefaultSms", true)
        if (key.isEmpty() || key.length > 200 || (minutes != 0L && minutes !in 1L..43200L)) return JSONObject().put("ok", false)
        val r = rules(c)
        if (minutes == 0L) r.remove(key) else r.put(key, minutes)
        val ok = prefs(c).edit().putString("rules", r.toString()).commit()
        return JSONObject().put("ok", ok)
    }
    private fun record(c: Context, id: Long, delay: Long, q: JSONArray): Boolean {
        val uri = ContentUris.withAppendedId(Telephony.Sms.CONTENT_URI, id)
        c.contentResolver.query(uri, arrayOf(Telephony.Sms.DATE, Telephony.Sms.ADDRESS), null, null, null)?.use { cur ->
            if (!cur.moveToFirst()) return false
            val entry = JSONObject().put("id", id).put("date", cur.getLong(0)).put("address", cur.getString(1) ?: "").put("due", System.currentTimeMillis() + delay)
            for (i in 0 until q.length()) if (q.optJSONObject(i)?.optLong("id", -1L) == id) { q.put(i, entry); return true }
            q.put(entry); return true
        }
        return false
    }
    @Synchronized fun schedule(c: Context, ids: JSONArray, minutes: Long): JSONObject {
        if (SAFETY_PAUSED) return JSONObject().put("ok", false).put("safetyPaused", true)
        if (!defaultSms(c)) return JSONObject().put("ok", false).put("needDefaultSms", true)
        if (minutes !in 1L..43200L || ids.length() > 500) return JSONObject().put("ok", false)
        return try {
            val q = queue(c); var count = 0
            for (i in 0 until ids.length()) { val id = ids.optString(i).toLongOrNull() ?: continue; if (id >= 0 && record(c, id, minutes * MIN, q)) count++ }
            val ok = count > 0 && prefs(c).edit().putString("queue", q.toString()).commit()
            if (ok) arm(c)
            JSONObject().put("ok", ok).put("count", count)
        } catch (_: Exception) { JSONObject().put("ok", false) }
    }
    @Synchronized fun incoming(c: Context, id: Long, sender: String) {
        if (SAFETY_PAUSED) return
        val r = rules(c)
        val normalized = address(sender)
        var mins = r.optLong(normalized, 0L)
        if (mins == 0L) {
            val keys = r.keys()
            while (keys.hasNext()) { val key = keys.next(); if (address(key) == normalized) { mins = r.optLong(key, 0L); break } }
        }
        if (mins in 1L..43200L && defaultSms(c)) schedule(c, JSONArray().put(id.toString()), mins)
    }
    @Synchronized fun cancel(c: Context, id: Long): JSONObject {
        val q = queue(c); val out = JSONArray()
        for (i in 0 until q.length()) { val o = q.optJSONObject(i) ?: continue; if (o.optLong("id", -1L) != id) out.put(o) }
        val ok = prefs(c).edit().putString("queue", out.toString()).commit()
        if (ok) reschedule(c)
        return JSONObject().put("ok", ok)
    }
    @Synchronized fun execute(c: Context) {
        if (SAFETY_PAUSED) { arm(c); return }
        val q = queue(c); val remaining = JSONArray(); var retry = false; val now = System.currentTimeMillis()
        for (i in 0 until q.length()) {
            val o = q.optJSONObject(i) ?: continue
            if (o.optLong("due", Long.MAX_VALUE) > now) { remaining.put(o); continue }
            if (!defaultSms(c)) { remaining.put(o); retry = true; continue }
            try {
                val uri = ContentUris.withAppendedId(Telephony.Sms.CONTENT_URI, o.getLong("id"))
                // Match the original row to avoid deleting an unrelated message if an ID is reused.
                c.contentResolver.delete(uri, "${Telephony.Sms.DATE} = ? AND ${Telephony.Sms.ADDRESS} = ?", arrayOf(o.getLong("date").toString(), o.getString("address")))
            } catch (_: Exception) { remaining.put(o); retry = true }
        }
        if (prefs(c).edit().putString("queue", remaining.toString()).commit()) try { arm(c, if (retry) now + 15 * MIN else 0L) } catch (_: Exception) { }
    }
}
class SmsSpamAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) { SmsSpamScheduler.execute(context) }
}

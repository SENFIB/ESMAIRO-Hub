package com.esmairo.hub

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/** Native notification reminders continue while the WebView is not running. */
object ReminderScheduler {
    private const val PREF = "esmairo_native_reminders"
    private const val KEY = "items"
    private val fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm")
    fun load(ctx: Context): JSONArray = try { JSONArray(ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).getString(KEY, "[]")) } catch (_: Exception) { JSONArray() }
    private fun pending(ctx: Context, id: String): PendingIntent {
        val intent = Intent(ctx, ReminderReceiver::class.java).setAction("com.esmairo.hub.REMINDER").setData(Uri.parse("esmairo://reminder/" + Uri.encode(id)))
        return PendingIntent.getBroadcast(ctx, id.hashCode(), intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
    private fun time(item: JSONObject): Long? = try {
        val event = LocalDateTime.parse(item.optString("datetime"), fmt).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val unit = when (item.optString("leadUnit")) { "min" -> 60000L; "hr" -> 3600000L; "wk" -> 604800000L; "mo" -> 2592000000L; else -> 86400000L }
        event - item.optLong("leadVal", 0).coerceIn(0, 365) * unit
    } catch (_: Exception) { null }
    @Synchronized fun save(ctx: Context, items: JSONArray) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val old = load(ctx)
        for (i in 0 until old.length()) old.optJSONObject(i)?.optString("id")?.takeIf { it.isNotBlank() }?.let { am.cancel(pending(ctx, it)) }
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit().putString(KEY, items.toString()).apply()
        for (i in 0 until items.length()) {
            val item = items.optJSONObject(i) ?: continue
            val id = item.optString("id")
            val at = time(item) ?: continue
            if (id.isBlank() || !item.optBoolean("enabled", false) || at <= System.currentTimeMillis()) continue
            val pi = pending(ctx, id)
            try {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
            } catch (_: SecurityException) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi) }
        }
    }
    @Synchronized fun fire(ctx: Context, id: String) {
        val items = load(ctx)
        val item = (0 until items.length()).mapNotNull { items.optJSONObject(it) }.firstOrNull { it.optString("id") == id } ?: return
        val at = time(item) ?: return
        if (!item.optBoolean("enabled", false) || at > System.currentTimeMillis() + 1000) return
        item.put("lastFiredAt", System.currentTimeMillis())
        try {
            var date = LocalDateTime.parse(item.optString("datetime"), fmt)
            when (item.optString("repeat")) {
                "daily", "weekly", "yearly" -> {
                    do {
                        date = when (item.optString("repeat")) { "daily" -> date.plusDays(1); "weekly" -> date.plusWeeks(1); else -> date.plusYears(1) }
                        item.put("datetime", date.format(fmt))
                    } while ((time(item) ?: Long.MAX_VALUE) <= System.currentTimeMillis())
                }
                else -> item.put("enabled", false)
            }
        } catch (_: Exception) { item.put("enabled", false) }
        save(ctx, items)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) nm.createNotificationChannel(NotificationChannel("esmairo_reminders", "Reminders", NotificationManager.IMPORTANCE_HIGH))
        val open = PendingIntent.getActivity(ctx, id.hashCode(), Intent(ctx, HubWebActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        nm.notify(id.hashCode(), NotificationCompat.Builder(ctx, "esmairo_reminders").setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(item.optString("title", "Reminder")).setContentText("ESMAIRO Hub").setContentIntent(open).setAutoCancel(true).build())
    }
}
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) { intent.data?.lastPathSegment?.let { ReminderScheduler.fire(context, it) } }
}

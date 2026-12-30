package com.esmairo.hub

import android.Manifest
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Telephony
import android.telephony.SmsManager
import android.widget.Toast
import androidx.core.app.NotificationCompat
import androidx.core.app.RemoteInput
import org.json.JSONObject
import java.util.UUID

/** Each notification acts on exactly one stored SMS. */
object SmsNotification {
    private const val CHANNEL = "esmairo_sms"
    private const val REPLY_KEY = "sms_reply"
    private const val PREFS = "sms_notification_sends"
    private const val ACTION_READ = "com.esmairo.hub.sms.READ"
    private const val ACTION_DELETE = "com.esmairo.hub.sms.DELETE"
    private const val ACTION_REPLY = "com.esmairo.hub.sms.REPLY"
    private const val ACTION_SENT = "com.esmairo.hub.sms.SENT"
    private fun manager(c: Context) = c.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    private fun uri(id: Long) = ContentUris.withAppendedId(Telephony.Sms.CONTENT_URI, id)
    // Use the full provider ID in the tag: folding a Long into an Int can collide.
    private fun notificationTag(id: Long) = "sms:$id"
    private fun cancel(c: Context, id: Long) = manager(c).cancel(notificationTag(id), 0)
    private fun action(c: Context, id: Long, type: String, mutable: Boolean = false): PendingIntent {
        val i = Intent(c, SmsNotificationActionReceiver::class.java).setAction(type)
            .setData(Uri.parse("esmairo-sms://message/$id/$type"))
        val flags = PendingIntent.FLAG_UPDATE_CURRENT or if (mutable) { if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0 } else PendingIntent.FLAG_IMMUTABLE
        return PendingIntent.getBroadcast(c, 0, i, flags)
    }
    fun post(c: Context, id: Long?, sender: String, body: String) {
        try {
            if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
            val nm = manager(c)
            if (nm.getNotificationChannel(CHANNEL) == null) nm.createNotificationChannel(NotificationChannel(CHANNEL, "ESMAIRO SMS", NotificationManager.IMPORTANCE_HIGH))
            val open = Intent(c, HubWebActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra(HubWebActivity.EXTRA_TAB, "essms")
            }
            val openPi = PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val b = NotificationCompat.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_notification_sms)
                .setContentTitle(sender).setContentText(body).setStyle(NotificationCompat.BigTextStyle().bigText(body))
                .setCategory(NotificationCompat.CATEGORY_MESSAGE).setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true).setContentIntent(openPi).setColor(0xff2563eb.toInt())
            if (id != null) {
                val normalized = sender.filter { it.isDigit() || it == '+' }
                if (normalized.count { it.isDigit() } >= 3 && sender.all { it.isDigit() || it in "+- ()" }) {
                    val input = RemoteInput.Builder(REPLY_KEY).setLabel(c.getString(R.string.sms_notify_reply_hint)).build()
                    b.addAction(NotificationCompat.Action.Builder(0, c.getString(R.string.sms_notify_reply), action(c, id, ACTION_REPLY, true)).addRemoteInput(input).setAllowGeneratedReplies(true).build())
                }
                b.addAction(0, c.getString(R.string.sms_notify_read), action(c, id, ACTION_READ))
                b.addAction(0, c.getString(R.string.sms_notify_delete), action(c, id, ACTION_DELETE))
            }
            if (id != null) nm.notify(notificationTag(id), 0, b.build())
            else nm.notify("sms:unstored:${UUID.randomUUID()}", 0, b.build())
        } catch (_: Exception) { }
    }
    private fun error(c: Context, message: Int) = Toast.makeText(c, message, Toast.LENGTH_LONG).show()
    private fun isDefault(c: Context) = DefaultSmsRole.isHeld(c)
    private fun markRead(c: Context, id: Long): Boolean {
        val values = ContentValues().apply { put(Telephony.Sms.READ, 1); put(Telephony.Sms.SEEN, 1) }
        return c.contentResolver.update(uri(id), values, null, null) > 0
    }
    private fun reply(c: Context, id: Long, intent: Intent) {
        val text = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(REPLY_KEY)?.toString()?.trim().orEmpty()
        if (text.isEmpty()) return
        if (c.checkSelfPermission(Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) { error(c, R.string.sms_notify_permission); return }
        val cursor = c.contentResolver.query(uri(id), null, null, null, null) ?: return error(c, R.string.sms_notify_failed)
        val (address, subId) = cursor.use {
            if (!it.moveToFirst()) return error(c, R.string.sms_notify_failed)
            val ai = it.getColumnIndex(Telephony.Sms.ADDRESS)
            if (ai < 0) return error(c, R.string.sms_notify_failed)
            val si = it.getColumnIndex(Telephony.Sms.SUBSCRIPTION_ID)
            Pair(it.getString(ai).orEmpty(), if (si >= 0 && !it.isNull(si)) it.getInt(si) else -1)
        }
        if (address.isBlank()) return error(c, R.string.sms_notify_failed)
        @Suppress("DEPRECATION") val sms = if (subId >= 0) SmsManager.getSmsManagerForSubscriptionId(subId) else SmsManager.getDefault()
        val parts = sms.divideMessage(text)
        if (parts.isEmpty() || parts.size > 50) return error(c, R.string.sms_notify_failed)
        val job = UUID.randomUUID().toString()
        val state = JSONObject().put("id", id).put("address", address).put("text", text).put("left", parts.size).put("total", parts.size).put("completed", org.json.JSONArray()).put("failed", false)
        if (!c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(job, state.toString()).commit()) return error(c, R.string.sms_notify_failed)
        val callbacks = ArrayList<PendingIntent>()
        for (i in parts.indices) {
            val sent = Intent(c, SmsNotificationActionReceiver::class.java).setAction(ACTION_SENT).setData(Uri.parse("esmairo-sms://sent/$job/$i"))
            callbacks.add(PendingIntent.getBroadcast(c, 0, sent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
        }
        try { sms.sendMultipartTextMessage(address, null, parts, callbacks, null) }
        catch (_: Exception) { c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(job).apply(); error(c, R.string.sms_notify_failed) }
    }
    @Synchronized private fun sent(c: Context, intent: Intent, result: Int) {
        val job = intent.data?.pathSegments?.firstOrNull() ?: return
        val prefs = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val raw = prefs.getString(job, null) ?: return
        val state = try { JSONObject(raw) } catch (_: Exception) { return }
        val part = intent.data?.pathSegments?.getOrNull(1)?.toIntOrNull() ?: return
        val total = state.optInt("total", 0)
        if (part !in 0 until total) return
        val completed = state.optJSONArray("completed") ?: return
        for (i in 0 until completed.length()) if (completed.optInt(i, -1) == part) return
        completed.put(part)
        val left = total - completed.length()
        state.put("completed", completed).put("left", left).put("failed", state.optBoolean("failed") || result != Activity.RESULT_OK)
        if (left > 0) { prefs.edit().putString(job, state.toString()).commit(); return }
        prefs.edit().remove(job).commit()
        if (state.optBoolean("failed")) { error(c, R.string.sms_notify_failed); return }
        try {
            val values = ContentValues().apply { put(Telephony.Sms.ADDRESS, state.getString("address")); put(Telephony.Sms.BODY, state.getString("text")); put(Telephony.Sms.DATE, System.currentTimeMillis()); put(Telephony.Sms.READ, 1); put(Telephony.Sms.TYPE, Telephony.Sms.MESSAGE_TYPE_SENT) }
            c.contentResolver.insert(Telephony.Sms.Sent.CONTENT_URI, values)
            markRead(c, state.getLong("id")); cancel(c, state.getLong("id"))
            error(c, R.string.sms_notify_sent)
        } catch (_: Exception) { error(c, R.string.sms_notify_saved_failed) }
    }
    fun handle(c: Context, intent: Intent, result: Int) {
        try {
            if (intent.action == ACTION_SENT) { sent(c, intent, result); return }
            val id = intent.data?.pathSegments?.firstOrNull()?.toLongOrNull() ?: return
            if (!isDefault(c)) return error(c, R.string.sms_notify_default)
            when (intent.action) {
                ACTION_READ -> if (markRead(c, id)) cancel(c, id) else error(c, R.string.sms_notify_failed)
                ACTION_DELETE -> if (c.contentResolver.delete(uri(id), null, null) > 0) cancel(c, id) else error(c, R.string.sms_notify_failed)
                ACTION_REPLY -> reply(c, id, intent)
            }
        } catch (_: Exception) { error(c, R.string.sms_notify_failed) }
    }
}
class SmsNotificationActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) { SmsNotification.handle(context, intent, resultCode) }
}

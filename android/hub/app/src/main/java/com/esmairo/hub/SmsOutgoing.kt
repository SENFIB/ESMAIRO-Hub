package com.esmairo.hub

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.provider.Telephony
import android.telephony.SmsManager
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/** Tracks modem send callbacks per segment. A successful enqueue is not delivery. */
object SmsOutgoing {
    private const val PREFS = "sms_outgoing_jobs_v1"
    private const val ACTION_SENT = "com.esmairo.hub.SMS_OUTGOING_SENT"

    fun enqueue(c: Context, manager: SmsManager, address: String, text: String, subId: Int): Boolean {
        val parts = manager.divideMessage(text)
        if (parts.isEmpty() || parts.size > 50) return false
        var row: Uri? = null
        val prefs = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val job = UUID.randomUUID().toString()
        try {
            // Only the default SMS app may persist its own outgoing messages.
            // Other apps let the platform persist them automatically.
            if (DefaultSmsRole.isHeld(c)) {
                val values = ContentValues().apply {
                    put(Telephony.Sms.ADDRESS, address)
                    put(Telephony.Sms.BODY, text)
                    put(Telephony.Sms.DATE, System.currentTimeMillis())
                    put(Telephony.Sms.READ, 1)
                    put(Telephony.Sms.TYPE, Telephony.Sms.MESSAGE_TYPE_OUTBOX)
                    if (subId >= 0) put(Telephony.Sms.SUBSCRIPTION_ID, subId)
                }
                row = c.contentResolver.insert(Telephony.Sms.Outbox.CONTENT_URI, values) ?: return false
            }
            val state = JSONObject().put("row", row?.toString() ?: "").put("total", parts.size)
                .put("completed", JSONArray()).put("failed", false)
            if (!prefs.edit().putString(job, state.toString()).commit()) {
                if (row != null) c.contentResolver.delete(row, null, null)
                return false
            }
            val callbacks = ArrayList<PendingIntent>()
            for (part in parts.indices) {
                val intent = Intent(c, SmsOutgoingReceiver::class.java).setAction(ACTION_SENT)
                    .setData(Uri.parse("esmairo-outgoing://sent/$job/$part"))
                callbacks.add(PendingIntent.getBroadcast(c, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
            }
            manager.sendMultipartTextMessage(address, null, parts, callbacks, null)
            return true
        } catch (_: Exception) {
            prefs.edit().remove(job).commit()
            if (row != null) mark(c, row, false)
            return false
        }
    }

    private fun mark(c: Context, row: Uri, sent: Boolean) {
        try {
            val values = ContentValues().apply {
                put(Telephony.Sms.TYPE, if (sent) Telephony.Sms.MESSAGE_TYPE_SENT else Telephony.Sms.MESSAGE_TYPE_FAILED)
            }
            c.contentResolver.update(row, values, null, null)
        } catch (_: Exception) { /* Role or provider may have changed. Never claim the row was updated. */ }
    }

    @Synchronized fun onSent(c: Context, intent: Intent, result: Int) {
        if (intent.action != ACTION_SENT) return
        val job = intent.data?.pathSegments?.firstOrNull() ?: return
        val part = intent.data?.pathSegments?.getOrNull(1)?.toIntOrNull() ?: return
        val prefs = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val raw = prefs.getString(job, null) ?: return
        val state = try { JSONObject(raw) } catch (_: Exception) { return }
        val total = state.optInt("total")
        if (part !in 0 until total) return
        val done = state.optJSONArray("completed") ?: return
        for (i in 0 until done.length()) if (done.optInt(i, -1) == part) return
        done.put(part)
        state.put("completed", done).put("failed", state.optBoolean("failed") || result != Activity.RESULT_OK)
        if (done.length() < total) { prefs.edit().putString(job, state.toString()).commit(); return }
        // Finalize the provider row before removing state. Duplicate callbacks are harmless.
        val success = !state.optBoolean("failed")
        val row = state.optString("row")
        if (row.isNotEmpty()) mark(c, Uri.parse(row), success)
        prefs.edit().remove(job).commit()
        if (!success) Toast.makeText(c, R.string.sms_notify_failed, Toast.LENGTH_LONG).show()
    }
}

class SmsOutgoingReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = SmsOutgoing.onSent(context, intent, resultCode)
}

package com.esmairo.hub

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Telephony
import android.util.Log

/**
 * Required for Android Default SMS App role (RoleManager.ROLE_SMS).
 * Persists incoming SMS into Telephony.Sms.Inbox so messages are never lost when
 * ESMAIRO Hub is set as the default SMS app (which also enables permanent SMS deletion).
 */
class SmsDeliverReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        if (intent?.action != Telephony.Sms.Intents.SMS_DELIVER_ACTION) return
        val msgs = try {
            Telephony.Sms.Intents.getMessagesFromIntent(intent)
        } catch (e: Exception) {
            Log.e("EsmairoSmsDeliver", "getMessagesFromIntent failed", e)
            return
        }
        if (msgs.isNullOrEmpty()) return

        val grouped = LinkedHashMap<String, Pair<Long, StringBuilder>>()
        for (m in msgs) {
            if (m == null) continue
            val addr = m.displayOriginatingAddress ?: m.originatingAddress ?: "Unknown"
            val ts = m.timestampMillis.takeIf { it > 0L } ?: System.currentTimeMillis()
            val body = m.displayMessageBody ?: m.messageBody ?: ""
            val existing = grouped[addr]
            if (existing == null) {
                grouped[addr] = Pair(ts, StringBuilder(body))
            } else {
                existing.second.append(body)
            }
        }

        val subId = intent.getIntExtra("subscription", -1)
        for ((addr, pair) in grouped) {
            val (ts, sb) = pair
            val text = sb.toString()
            try {
                val cv = ContentValues().apply {
                    put(Telephony.Sms.ADDRESS, addr)
                    put(Telephony.Sms.BODY, text)
                    put(Telephony.Sms.DATE, ts)
                    put(Telephony.Sms.DATE_SENT, ts)
                    put(Telephony.Sms.READ, 0)
                    put(Telephony.Sms.SEEN, 0)
                    put(Telephony.Sms.TYPE, Telephony.Sms.MESSAGE_TYPE_INBOX)
                    if (subId >= 0) put(Telephony.Sms.SUBSCRIPTION_ID, subId)
                }
                val uri = context.contentResolver.insert(Telephony.Sms.Inbox.CONTENT_URI, cv)
                val id = uri?.lastPathSegment?.toLongOrNull()
                if (id != null) SmsSpamScheduler.incoming(context, id, addr)
            } catch (e: Exception) {
                Log.e("EsmairoSmsDeliver", "inbox insert failed", e)
            }
            postNotification(context, addr, text)
        }
    }

    private fun postNotification(context: Context, sender: String, body: String) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                return
            }
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
            val chId = "esmairo_sms"
            if (nm.getNotificationChannel(chId) == null) {
                nm.createNotificationChannel(
                    NotificationChannel(chId, "ESMAIRO SMS", NotificationManager.IMPORTANCE_HIGH)
                )
            }
            val openIntent = Intent(context, HubWebActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
                putExtra(HubWebActivity.EXTRA_TAB, "essms")
            }
            val pi = PendingIntent.getActivity(
                context,
                sender.hashCode(),
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val notif = Notification.Builder(context, chId)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(sender)
                .setContentText(body)
                .setStyle(Notification.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setContentIntent(pi)
                .build()
            nm.notify((System.currentTimeMillis() and 0x7fffffff).toInt(), notif)
        } catch (e: Exception) {
            Log.e("EsmairoSmsDeliver", "notify failed", e)
        }
    }
}

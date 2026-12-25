package com.esmairo.hub

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Person
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.net.Uri
import android.telecom.Call
import android.telecom.VideoProfile

/** Notification channel is silent: Telecom/the current phone app supplies the ringtone. */
object CallNotification {
    private const val CHANNEL = "esmairo_incoming_calls_v1"
    private const val ID = 18421
    const val ANSWER = "com.esmairo.hub.call.ANSWER"
    const val DECLINE = "com.esmairo.hub.call.DECLINE"
    const val TOKEN = "call_token"

    fun cancel(context: Context) {
        context.getSystemService(NotificationManager::class.java)?.cancel(ID)
    }

    fun show(context: Context, call: Call, token: Long, alert: Boolean) {
      try {
        val nm = context.getSystemService(NotificationManager::class.java) ?: return
        val channel = NotificationChannel(CHANNEL, context.getString(R.string.call_notification_channel), NotificationManager.IMPORTANCE_HIGH).apply {
            description = context.getString(R.string.call_notification_desc)
            setSound(null, null)
            enableVibration(false)
            lockscreenVisibility = Notification.VISIBILITY_PRIVATE
        }
        nm.createNotificationChannel(channel)
        val activityIntent = Intent(context, InCallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        val open = PendingIntent.getActivity(context, 0, activityIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        fun action(name: String, code: Int): PendingIntent {
            val intent = Intent(context, CallNotificationReceiver::class.java).setAction(name).setData(Uri.parse("esmairo-call:$token/$code")).putExtra(TOKEN, token)
            return PendingIntent.getBroadcast(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
        val ringing = call.state == Call.STATE_RINGING
        val builder = Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_call_answer)
            .setCategory(Notification.CATEGORY_CALL)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .setContentTitle(context.getString(if (ringing) R.string.call_incoming else R.string.call_active))
            .setContentText(context.getString(R.string.call_notification_open))
            .setContentIntent(open)
            .setOngoing(true)
            .setOnlyAlertOnce(!alert)
        if (ringing) {
            val decline = action(DECLINE, 201)
            val answer = action(ANSWER, 202)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val caller = Person.Builder().setName(context.getString(R.string.call_unknown)).setImportant(true).build()
                builder.setStyle(Notification.CallStyle.forIncomingCall(caller, decline, answer))
            } else {
                builder.addAction(R.drawable.ic_call_end, context.getString(R.string.call_end), decline)
                builder.addAction(R.drawable.ic_call_answer, context.getString(R.string.call_answer), answer)
            }
            // Android may present a heads-up instead when the device is in use or the permission is denied.
            if (alert) builder.setFullScreenIntent(open, true)
        }
        nm.notify(ID, builder.build())
      } catch (_: Exception) { /* Notification restrictions must never crash Telecom. */ }
    }
}

/** Explicit, non-exported actions; a stale notification cannot control a newer call. */
class CallNotificationReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        if (intent == null || intent.getLongExtra(CallNotification.TOKEN, -1) != EsmairoInCallService.callToken) return
        val call = EsmairoInCallService.currentCall ?: return
        if (call.state != Call.STATE_RINGING) return
        try {
            when (intent.action) {
                CallNotification.ANSWER -> call.answer(VideoProfile.STATE_AUDIO_ONLY)
                CallNotification.DECLINE -> call.reject(false, null)
            }
        } catch (_: Exception) { }
    }
}

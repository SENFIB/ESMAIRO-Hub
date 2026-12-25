package com.esmairo.hub

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings

/**
 * MMS decoding/downloading is not implemented yet. Do not silently pretend that
 * the WAP push was processed: alert the user so they can switch SMS apps.
 * Do not log or expose the carrier payload, sender, or message contents.
 */
class MmsDeliverReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        if (intent?.action != "android.provider.Telephony.WAP_PUSH_DELIVER" ||
            intent.type != "application/vnd.wap.mms-message") return
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        try {
            val manager = context.getSystemService(NotificationManager::class.java) ?: return
            val channel = "mms_unsupported_v1"
            manager.createNotificationChannel(NotificationChannel(channel, context.getString(R.string.mms_alert_channel), NotificationManager.IMPORTANCE_HIGH))
            var settings = Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            if (settings.resolveActivity(context.packageManager) == null) settings = Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            val openSettings = PendingIntent.getActivity(context, 7212, settings, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val notification = android.app.Notification.Builder(context, channel)
                .setSmallIcon(R.drawable.ic_notification_sms)
                .setContentTitle(context.getString(R.string.mms_alert_title))
                .setContentText(context.getString(R.string.mms_alert_body))
                .setStyle(android.app.Notification.BigTextStyle().bigText(context.getString(R.string.mms_alert_body)))
                .setContentIntent(openSettings)
                .setAutoCancel(true)
                .build()
            manager.notify(7212, notification)
        } catch (_: Exception) { /* notification settings or device policy may block alerts */ }
    }
}

package com.esmairo.hub

import android.app.Service
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.provider.Telephony
import android.telephony.SmsManager
import android.util.Log

/**
 * Required for Android Default SMS App role (RoleManager.ROLE_SMS).
 * Handles quick-reply SMS requests sent from incoming call screens.
 */
class HeadlessSmsSendService : Service() {

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        try {
            if (intent?.action == "android.intent.action.RESPOND_VIA_MESSAGE") {
                val uri: Uri? = intent.data
                val rawDest = uri?.schemeSpecificPart ?: ""
                val dest = Uri.decode(rawDest.substringBefore('?')).replace(Regex("[^0-9+*#]"), "")
                val msg = intent.getStringExtra(Intent.EXTRA_TEXT) ?: ""
                if (dest.isNotEmpty() && msg.isNotBlank()) {
                    val sm: SmsManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        getSystemService(SmsManager::class.java)
                    } else {
                        @Suppress("DEPRECATION")
                        SmsManager.getDefault()
                    }
                    val parts = sm.divideMessage(msg)
                    if (parts.size > 1) sm.sendMultipartTextMessage(dest, null, parts, null, null)
                    else sm.sendTextMessage(dest, null, msg, null, null)
                    try {
                        val cv = ContentValues().apply {
                            put(Telephony.Sms.ADDRESS, dest)
                            put(Telephony.Sms.BODY, msg)
                            put(Telephony.Sms.DATE, System.currentTimeMillis())
                            put(Telephony.Sms.READ, 1)
                            put(Telephony.Sms.TYPE, Telephony.Sms.MESSAGE_TYPE_SENT)
                        }
                        contentResolver.insert(Telephony.Sms.Sent.CONTENT_URI, cv)
                    } catch (_: Exception) { }
                }
            }
        } catch (e: Exception) {
            Log.e("EsmairoHeadlessSms", "respond via message failed", e)
        } finally {
            stopSelf(startId)
        }
        return START_NOT_STICKY
    }
}

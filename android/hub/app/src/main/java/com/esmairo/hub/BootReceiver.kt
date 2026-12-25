package com.esmairo.hub

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONObject

/** Brings ESMAIRO Hub up on device boot when the user enabled "start with system". */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        val a = intent?.action ?: return
        if (a != Intent.ACTION_BOOT_COMPLETED && a != "android.intent.action.QUICKBOOT_POWERON") return
        try { SmsSpamScheduler.reschedule(context) } catch (_: Exception) { }
        try { CommsBackupScheduler.reschedule(context) } catch (_: Exception) { }
        try { ReminderScheduler.save(context, ReminderScheduler.load(context)) } catch (_: Exception) { }
        try { DownloadScheduler.scheduleAlarms(context, DownloadScheduler.loadCfg(context)) } catch (_: Exception) { }
        try {
            val raw = try { LicenseStore.loadHubJson(context) } catch (_: Exception) { "" }
            val autostart = try { JSONObject(raw).getJSONObject("s").optBoolean("autostart", false) } catch (_: Exception) { false }
            if (!autostart) return
            val i = Intent(context, HubWebActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(i)
        } catch (_: Exception) { }
    }
}

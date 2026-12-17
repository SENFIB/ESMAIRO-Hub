package com.esmairo.hub

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Fires at the user's scheduled download Start/End time and re-arms the next day's window. */
class DownloadAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val cfg = DownloadScheduler.loadCfg(context)
        when (intent.action) {
            DownloadScheduler.ACTION_START -> {
                DownloadScheduler.startMatchingDownloads(context, ignoreWindow = false)
            }
            DownloadScheduler.ACTION_END -> {
                if (cfg.autoPause) DownloadScheduler.pauseAll(context)
            }
        }
        // Re-schedule next day's window automatically
        DownloadScheduler.scheduleAlarms(context, cfg)
    }
}

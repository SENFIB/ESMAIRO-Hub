package com.esmairo.hub

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.os.Handler
import android.os.Looper

/** Keeps scheduled downloads attached to an OS-managed job after the alarm receiver returns. */
class DownloadJobService : JobService() {
    private val handler = Handler(Looper.getMainLooper())
    private var monitor: Runnable? = null
    companion object {
        fun enqueue(context: Context) {
            val scheduler = context.getSystemService(Context.JOB_SCHEDULER_SERVICE) as JobScheduler
            val info = JobInfo.Builder(4110, ComponentName(context, DownloadJobService::class.java))
                .setOverrideDeadline(0).build()
            scheduler.schedule(info)
        }
    }
    override fun onStartJob(params: JobParameters): Boolean {
        DownloadScheduler.startMatchingDownloads(applicationContext, ignoreWindow = false)
        val task = object : Runnable {
            override fun run() {
                if (DownloadScheduler.hasActiveDownloads()) handler.postDelayed(this, 1000)
                else { monitor = null; jobFinished(params, false) }
            }
        }
        monitor = task
        handler.postDelayed(task, 1000)
        return true
    }
    override fun onStopJob(params: JobParameters): Boolean {
        monitor?.let { handler.removeCallbacks(it) }
        monitor = null
        DownloadScheduler.pauseForSchedule(applicationContext)
        return true
    }
}

package com.esmairo.hub

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.MediaRecorder
import android.os.Build
import android.os.IBinder
import android.widget.Toast
import androidx.core.app.NotificationCompat
import java.io.File

/** Microphone capture only. Android may provide one side or silence during a call. */
class CallRecordingService : Service() {
    companion object {
        const val START = "com.esmairo.hub.RECORD_START"
        const val STOP = "com.esmairo.hub.RECORD_STOP"
        const val CHANNEL = "call_recording_v1"
        const val NOTIFICATION_ID = 4292
        @Volatile var state = "idle"
        @Volatile var lastError = false
        @Volatile var activeFilename: String? = null
        fun directory(c: android.content.Context) = File(c.noBackupFilesDir, "call-recordings").apply { mkdirs() }
    }
    private var recorder: MediaRecorder? = null
    private var target: File? = null
    override fun onBind(intent: Intent?): IBinder? = null
    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == STOP) { stopSelf(); return START_NOT_STICKY }
        if (intent?.action != START) { stopSelf(); return START_NOT_STICKY }
        if (EsmairoInCallService.currentCall?.state != android.telecom.Call.STATE_ACTIVE) { state = "idle"; stopSelf(); return START_NOT_STICKY }
        if (recorder != null) return START_NOT_STICKY
        state = "starting"; lastError = false
        try {
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel(CHANNEL, getString(R.string.rec_channel), NotificationManager.IMPORTANCE_LOW))
            val open = PendingIntent.getActivity(this, 1, Intent(this, InCallActivity::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val stop = PendingIntent.getService(this, 2, Intent(this, CallRecordingService::class.java).setAction(STOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
            val note: Notification = NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(android.R.drawable.presence_audio_online)
                .setContentTitle(getString(R.string.rec_notification_title)).setContentText(getString(R.string.rec_notification_body))
                .setContentIntent(open).setOngoing(true).setOnlyAlertOnce(true)
                .addAction(0, getString(R.string.rec_stop), stop).build()
            if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIFICATION_ID, note, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
            else startForeground(NOTIFICATION_ID, note)
            val file = File(directory(this), "recording_${System.currentTimeMillis()}_${java.util.UUID.randomUUID()}.m4a")
            target = file; activeFilename = file.name
            @Suppress("DEPRECATION") val r = if (Build.VERSION.SDK_INT >= 31) MediaRecorder(this) else MediaRecorder()
            recorder = r
            r.setAudioSource(MediaRecorder.AudioSource.MIC)
            r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
            r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
            r.setAudioSamplingRate(44100); r.setAudioEncodingBitRate(96000)
            r.setOutputFile(file.absolutePath)
            r.prepare(); r.start(); state = "recording"
        } catch (_: Exception) {
            lastError = true; state = "error"
            Toast.makeText(this, R.string.rec_failed, Toast.LENGTH_LONG).show()
            stopSelf()
        }
        return START_NOT_STICKY
    }
    override fun onDestroy() {
        val r = recorder; recorder = null
        var saved = false
        if (r != null) {
            try { if (state == "recording") { r.stop(); saved = true } } catch (_: Exception) { lastError = true }
            try { r.reset(); r.release() } catch (_: Exception) { }
        }
        if (!saved) target?.delete()
        target = null; activeFilename = null
        state = if (lastError) "error" else "idle"
        super.onDestroy()
    }
}

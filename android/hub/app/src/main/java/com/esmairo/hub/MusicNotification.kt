package com.esmairo.hub

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.Bundle
import java.lang.ref.WeakReference

/** A native media session controlling the existing WebView audio player. */
class MusicNotification(private val activity: HubWebActivity) {
    companion object {
        private const val CHANNEL = "esmairo_music"
        private const val ID = 8117
        private const val BACK_10 = "com.esmairo.hub.REWIND_10"
        private const val FORWARD_10 = "com.esmairo.hub.FORWARD_10"
        private var current: WeakReference<MusicNotification>? = null
        fun dispatch(action: String) { current?.get()?.send(action) }
    }
    private val manager = activity.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    private val session = MediaSession(activity, "ESMAIRO Music")
    private var playing = false
    private var title = ""
    init {
        current = WeakReference(this)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) manager.createNotificationChannel(NotificationChannel(CHANNEL, "Music playback", NotificationManager.IMPORTANCE_LOW))
        session.setCallback(object : MediaSession.Callback() {
            override fun onPlay() = send("play")
            override fun onPause() = send("pause")
            override fun onSkipToNext() = send("next")
            override fun onSkipToPrevious() = send("previous")
            override fun onFastForward() = send("forward")
            override fun onRewind() = send("rewind")
            override fun onSeekTo(pos: Long) = send("seek:${pos.coerceAtLeast(0) / 1000.0}")
            override fun onStop() = send("stop")
            override fun onCustomAction(action: String, extras: Bundle?) {
                when (action) { BACK_10 -> send("rewind"); FORWARD_10 -> send("forward") }
            }
        })
        session.isActive = true
    }
    private fun send(action: String) { activity.dispatchMusicAction(action) }
    private fun label(en: String, fa: String, ar: String) = when (LicenseStore.loadLang(activity)) { "fa" -> fa; "ar" -> ar; else -> en }
    private fun action(name: String, icon: Int, label: String, request: Int): Notification.Action {
        val intent = Intent(activity, MusicActionReceiver::class.java).setAction("com.esmairo.hub.MUSIC_$name").putExtra("action", name)
        val pending = PendingIntent.getBroadcast(activity, request, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        return Notification.Action.Builder(icon, label, pending).build()
    }
    fun update(name: String, isPlaying: Boolean, seconds: Double, duration: Double) {
        title = name.take(200); playing = isPlaying
        val pos = if (seconds.isFinite()) (seconds.coerceAtLeast(0.0) * 1000).toLong() else 0L
        val dur = if (duration.isFinite()) (duration.coerceAtLeast(0.0) * 1000).toLong() else 0L
        val metadata = MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, title)
        if (dur > 0) metadata.putLong(MediaMetadata.METADATA_KEY_DURATION, dur)
        session.setMetadata(metadata.build())
        val actions = PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_STOP or PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS or PlaybackState.ACTION_FAST_FORWARD or PlaybackState.ACTION_REWIND or PlaybackState.ACTION_SEEK_TO
        // Android 13+ builds its media controls from PlaybackState rather than the
        // notification action list. Custom actions preserve the two 10-second buttons.
        val backLabel = label("Back 10 seconds", "۱۰ ثانیه عقب", "الرجوع ١٠ ثوانٍ")
        val forwardLabel = label("Forward 10 seconds", "۱۰ ثانیه جلو", "التقدم ١٠ ثوانٍ")
        session.setPlaybackState(PlaybackState.Builder().setActions(actions)
            .addCustomAction(PlaybackState.CustomAction.Builder(BACK_10, backLabel, R.drawable.ic_replay_10).build())
            .addCustomAction(PlaybackState.CustomAction.Builder(FORWARD_10, forwardLabel, R.drawable.ic_forward_10).build())
            .setState(if (playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, pos, if (playing) 1f else 0f).build())
        val open = Intent(activity, HubWebActivity::class.java).putExtra(HubWebActivity.EXTRA_TAB, "music").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        val content = PendingIntent.getActivity(activity, 0, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notification = Notification.Builder(activity, CHANNEL).setSmallIcon(R.mipmap.ic_launcher).setContentTitle(title).setContentText("ESMAIRO Hub").setContentIntent(content).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(action("previous", android.R.drawable.ic_media_previous, "Previous", 1))
            .addAction(action("rewind", R.drawable.ic_replay_10, backLabel, 2))
            .addAction(action(if (playing) "pause" else "play", if (playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play, if (playing) "Pause" else "Play", 3))
            .addAction(action("forward", R.drawable.ic_forward_10, forwardLabel, 4))
            .addAction(action("next", android.R.drawable.ic_media_next, "Next", 5))
            .setStyle(Notification.MediaStyle().setMediaSession(session.sessionToken).setShowActionsInCompactView(0, 2, 4)).build()
        try { manager.notify(ID, notification) } catch (_: SecurityException) { }
    }
    fun release() { session.isActive = false; session.release(); manager.cancel(ID); if (current?.get() === this) current = null }
}

class MusicActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.getStringExtra("action") ?: return
        if (action in setOf("play", "pause", "stop", "previous", "next", "rewind", "forward")) MusicNotification.dispatch(action)
    }
}

package com.esmairo.hub

import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.view.View
import android.view.MotionEvent
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.Toast
import org.json.JSONObject
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout

/** VLC draws only into the video rectangle; the original WebView player controls remain visible. */
class InlineVideo(private val activity: HubWebActivity, private val root: FrameLayout) {
    private var vlc: LibVLC? = null
    private var player: MediaPlayer? = null
    private var fd: ParcelFileDescriptor? = null
    private var video: VLCVideoLayout? = null
    private val handler = Handler(Looper.getMainLooper())
    private var previousVolume = 100
    private val ticker = object : Runnable {
        override fun run() {
            val p = player ?: return
            activity.notifyInlineVideoState(JSONObject().put("time", p.time.coerceAtLeast(0) / 1000.0)
                .put("duration", p.length.coerceAtLeast(0) / 1000.0).put("playing", p.isPlaying))
            if (p.isPlaying) handler.postDelayed(this, 500)
        }
    }
    fun play(raw: String) {
        release()
        val surface = VLCVideoLayout(activity)
        surface.setOnTouchListener { _, event ->
            if (event.actionMasked == MotionEvent.ACTION_UP) activity.notifyInlineVideoTouch()
            true
        }
        root.addView(surface, FrameLayout.LayoutParams(1, 1)); video = surface
        try {
            val engine = LibVLC(activity, arrayListOf("--file-caching=1000", "--network-caching=1000")); vlc = engine
            val mp = MediaPlayer(engine); player = mp
            mp.attachViews(surface, null, true, false)
            mp.videoScale = MediaPlayer.ScaleType.SURFACE_BEST_FIT
            var softwareRetry = false
            val parsed = Uri.parse(raw)
            val uri = if (raw.contains("__esmairo_uri?")) Uri.parse(parsed.getQueryParameter("u") ?: raw) else parsed
            val media = if (uri.scheme == "content") {
                val file = activity.contentResolver.openFileDescriptor(uri, "r") ?: throw IllegalStateException("File unavailable")
                fd = file; Media(engine, file.fileDescriptor)
            } else Media(engine, uri)
            mp.setEventListener { event ->
                if (event.type == MediaPlayer.Event.Playing || event.type == MediaPlayer.Event.Paused) activity.runOnUiThread {
                    if (player === mp) {
                        activity.notifyInlineVideoState(JSONObject().put("time", mp.time.coerceAtLeast(0) / 1000.0).put("duration", mp.length.coerceAtLeast(0) / 1000.0).put("playing", event.type == MediaPlayer.Event.Playing))
                        handler.removeCallbacks(ticker)
                        if (event.type == MediaPlayer.Event.Playing) handler.postDelayed(ticker, 500)
                    }
                }
                if (event.type == MediaPlayer.Event.EncounteredError) activity.runOnUiThread {
                    if (player !== mp) return@runOnUiThread
                    if (!softwareRetry) {
                        softwareRetry = true
                        try {
                            val retry = if (fd != null) Media(engine, fd!!.fileDescriptor) else Media(engine, uri)
                            retry.setHWDecoderEnabled(false, false); mp.media = retry; retry.release(); mp.play()
                        } catch (_: Exception) { Toast.makeText(activity, "Cannot play this video", Toast.LENGTH_LONG).show() }
                    } else Toast.makeText(activity, "Cannot play this video", Toast.LENGTH_LONG).show()
                }
                if (event.type == MediaPlayer.Event.EndReached) activity.runOnUiThread { if (player === mp) activity.notifyInlineVideoEnded() }
            }
            mp.media = media; media.release(); mp.play(); handler.post(ticker)
        } catch (_: Exception) { Toast.makeText(activity, "Cannot play this video", Toast.LENGTH_LONG).show(); release() }
    }
    fun command(name: String, value: Double) {
        val p = player ?: return
        when (name) {
            "toggle" -> if (p.isPlaying) p.pause() else p.play()
            "play" -> if (!p.isPlaying) p.play()
            "pause" -> p.pause()
            "seek" -> if (value.isFinite()) p.time = (value.coerceAtLeast(0.0) * 1000).toLong().coerceAtMost(p.length.coerceAtLeast(0))
            "volume" -> if (value.isFinite()) p.volume = (value * 100).toInt().coerceIn(0, 100)
            "mute" -> { if (p.volume > 0) { previousVolume = p.volume; p.volume = 0 } else p.volume = previousVolume }
            "rate" -> if (value.isFinite()) p.rate = value.toFloat().coerceIn(0.5f, 2f)
        }
        handler.removeCallbacks(ticker); handler.post(ticker)
    }
    fun position(x: Double, y: Double, w: Double, h: Double, scale: Double, visible: Boolean) {
        val surface = video ?: return
        val factor = scale.coerceIn(0.5, 8.0)
        surface.visibility = if (visible && w > 1 && h > 1) View.VISIBLE else View.GONE
        if (!visible && player?.isPlaying == true) player?.pause()
        val lp = FrameLayout.LayoutParams((w * factor).toInt().coerceAtLeast(1), (h * factor).toInt().coerceAtLeast(1))
        lp.leftMargin = (x * factor).toInt(); lp.topMargin = (y * factor).toInt()
        surface.layoutParams = lp
    }
    fun release() {
        handler.removeCallbacks(ticker)
        try { player?.stop(); player?.detachViews(); player?.release() } catch (_: Exception) { }
        player = null
        try { fd?.close() } catch (_: Exception) { }; fd = null
        try { vlc?.release() } catch (_: Exception) { }; vlc = null
        video?.let { root.removeView(it) }; video = null
    }
}

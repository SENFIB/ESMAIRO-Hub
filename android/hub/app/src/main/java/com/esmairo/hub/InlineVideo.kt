package com.esmairo.hub

import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout

/** A separate native surface inside the launcher's video rectangle, not a separate activity. */
class InlineVideo(private val activity: HubWebActivity, private val root: FrameLayout) {
    private var vlc: LibVLC? = null
    private var player: MediaPlayer? = null
    private var fd: ParcelFileDescriptor? = null
    private var box: LinearLayout? = null
    private var seek: SeekBar? = null
    private var time: TextView? = null
    private var playButton: Button? = null
    private var isSeeking = false
    private val handler = Handler(Looper.getMainLooper())
    private var rect = intArrayOf(0, 0, 1, 1)
    var fullscreen = false
        private set
    private val ticker = object : Runnable {
        override fun run() {
            val p = player
            if (p != null) {
                if (!isSeeking && p.length > 0) seek?.progress = (p.time.coerceAtLeast(0) * 1000 / p.length).toInt().coerceIn(0, 1000)
                time?.text = "${(p.time.coerceAtLeast(0) / 1000) / 60}:${String.format("%02d", (p.time.coerceAtLeast(0) / 1000) % 60)}"
                playButton?.text = if (p.isPlaying) "⏸" else "▶"
                handler.postDelayed(this, 500)
            }
        }
    }
    fun play(raw: String) {
        release()
        val container = LinearLayout(activity).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(android.graphics.Color.BLACK) }
        val video = VLCVideoLayout(activity)
        container.addView(video, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        val row = LinearLayout(activity).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setBackgroundColor(android.graphics.Color.rgb(12, 20, 35)) }
        fun btn(label: String, action: () -> Unit) = Button(activity).apply { text = label; setPadding(4, 0, 4, 0); minWidth = 0; minimumWidth = 0; setOnClickListener { action() } }
        playButton = btn("⏸") { player?.let { if (it.isPlaying) it.pause() else it.play() } }
        time = TextView(activity).apply { setTextColor(android.graphics.Color.WHITE); text = "0:00" }
        seek = SeekBar(activity).apply {
            max = 1000
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(bar: SeekBar?, value: Int, fromUser: Boolean) { }
                override fun onStartTrackingTouch(bar: SeekBar?) { isSeeking = true }
                override fun onStopTrackingTouch(bar: SeekBar?) { player?.let { p -> if (p.length > 0 && bar != null) p.time = p.length * bar.progress / 1000 }; isSeeking = false }
            })
        }
        row.addView(playButton); row.addView(time)
        row.addView(seek, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        row.addView(btn("⛶") { setFullscreen(!fullscreen) })
        container.addView(row)
        val extra = LinearLayout(activity).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setBackgroundColor(android.graphics.Color.rgb(12, 20, 35)) }
        extra.addView(btn("−10s") { player?.let { it.time = (it.time - 10000L).coerceAtLeast(0L) } })
        extra.addView(btn("+10s") { player?.let { if (it.length > 0) it.time = (it.time + 10000L).coerceAtMost(it.length) } })
        extra.addView(btn("🔉−") { player?.let { it.volume = (it.volume - 10).coerceAtLeast(0) } })
        extra.addView(btn("🔊+") { player?.let { it.volume = (it.volume + 10).coerceAtMost(100) } })
        extra.addView(btn("✕") { release() })
        container.addView(HorizontalScrollView(activity).apply { isHorizontalScrollBarEnabled = false; addView(extra) })
        root.addView(container, FrameLayout.LayoutParams(1, 1)); box = container
        try {
            val engine = LibVLC(activity, arrayListOf("--file-caching=1500", "--network-caching=1500")); vlc = engine
            val mp = MediaPlayer(engine); player = mp
            mp.attachViews(video, null, true, false)
            mp.videoScale = MediaPlayer.ScaleType.SURFACE_BEST_FIT
            var softwareRetry = false
            val parsed = Uri.parse(raw)
            val uri = if (raw.contains("__esmairo_uri?")) Uri.parse(parsed.getQueryParameter("u") ?: raw) else parsed
            val media = if (uri.scheme == "content") {
                val file = activity.contentResolver.openFileDescriptor(uri, "r") ?: throw IllegalStateException("File unavailable")
                fd = file; Media(engine, file.fileDescriptor)
            } else Media(engine, uri)
            mp.setEventListener { event ->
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
            mp.media = media; media.release(); mp.play()
            handler.post(ticker)
        } catch (_: Exception) { Toast.makeText(activity, "Cannot play this video", Toast.LENGTH_LONG).show(); release() }
    }
    fun position(x: Double, y: Double, w: Double, h: Double, scale: Double, visible: Boolean) {
        val factor = scale.coerceIn(0.5, 8.0)
        rect = intArrayOf((x * factor).toInt(), (y * factor).toInt(), (w * factor).toInt().coerceAtLeast(1), (h * factor).toInt().coerceAtLeast(1))
        if (fullscreen) return
        box?.visibility = if (visible && w > 1 && h > 1) View.VISIBLE else View.GONE
        if (!visible) player?.pause()
        layout()
    }
    private fun layout() {
        box?.layoutParams = if (fullscreen) FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        else FrameLayout.LayoutParams(rect[2], rect[3]).apply { leftMargin = rect[0]; topMargin = rect[1] }
    }
    fun setFullscreen(value: Boolean) {
        fullscreen = value
        activity.setInlineVideoFullscreen(value)
        layout()
        if (!value) activity.refreshInlineVideoPosition()
    }
    fun release() {
        if (fullscreen) { fullscreen = false; activity.setInlineVideoFullscreen(false) }
        handler.removeCallbacks(ticker)
        try { player?.stop(); player?.detachViews(); player?.release() } catch (_: Exception) { }
        player = null
        try { fd?.close() } catch (_: Exception) { }; fd = null
        try { vlc?.release() } catch (_: Exception) { }; vlc = null
        box?.let { root.removeView(it) }; box = null
    }
}

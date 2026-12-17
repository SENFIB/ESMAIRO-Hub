package com.esmairo.hub

import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.text.TextUtils
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout

/**
 * Built-in All-Codec Video Player powered by LibVLC (FFmpeg inside ESMAIRO Hub).
 * Plays MKV, TS, M2TS, MTS, AVI, FLV, WMV, VOB, MP4, WebM, MOV, HEVC/H.265, 10-bit,
 * AC3, EAC3, DTS, AAC, MP3, FLAC, SRT/ASS/SSA subs — 100% natively INSIDE the app!
 * Never kicks the user out to VLC/MX/external players.
 */
class NativeMediaActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_URI = "extra_uri"
        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_MIME = "extra_mime"
    }

    private var libVLC: LibVLC? = null
    private var mediaPlayer: MediaPlayer? = null
    private var pfd: ParcelFileDescriptor? = null
    private lateinit var videoLayout: VLCVideoLayout
    private lateinit var topBar: LinearLayout
    private lateinit var bottomBar: LinearLayout
    private lateinit var seekBar: SeekBar
    private lateinit var curTv: TextView
    private lateinit var durTv: TextView
    private lateinit var playBtn: TextView
    private lateinit var speedBtn: TextView
    private lateinit var fitBtn: TextView
    private lateinit var audBtn: TextView
    private lateinit var subBtn: TextView
    private var controlsVisible = true
    private var dragging = false
    private var mediaUri: Uri? = null
    private var mediaTitle: String = "ESMAIRO Player"
    private var speedIdx = 1
    private val speeds = floatArrayOf(0.75f, 1.0f, 1.25f, 1.5f, 2.0f)
    private var scaleIdx = 0
    private val scaleModes = arrayOf(
        MediaPlayer.ScaleType.SURFACE_BEST_FIT,
        MediaPlayer.ScaleType.SURFACE_FILL,
        MediaPlayer.ScaleType.SURFACE_16_9,
        MediaPlayer.ScaleType.SURFACE_4_3
    )
    private val scaleLabels = arrayOf("FIT", "FILL", "16:9", "4:3")
    private val uiHandler = Handler(Looper.getMainLooper())

    private val progressTask = object : Runnable {
        override fun run() {
            val mp = mediaPlayer
            if (mp != null && !dragging) {
                val len = mp.length
                val tm = mp.time
                if (len > 0) {
                    seekBar.max = 1000
                    seekBar.progress = ((tm * 1000L) / len).toInt().coerceIn(0, 1000)
                    curTv.text = fmtMs(tm)
                    durTv.text = fmtMs(len)
                }
                playBtn.text = if (mp.isPlaying) "⏸" else "▶"
            }
            uiHandler.postDelayed(this, 450)
        }
    }

    private fun fmtMs(ms: Long): String {
        val total = (ms / 1000L).coerceAtLeast(0L)
        val h = total / 3600L
        val m = (total % 3600L) / 60L
        val s = total % 60L
        return if (h > 0) String.format("%d:%02d:%02d", h, m, s) else String.format("%02d:%02d", m, s)
    }

    private fun pillBg(color: String = "#55111d36"): GradientDrawable {
        return GradientDrawable().apply {
            cornerRadius = 24f
            setColor(Color.parseColor(color))
            setStroke(2, Color.parseColor("#3360a5fa"))
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val darkBg = Color.parseColor("#040814")
        window.statusBarColor = darkBg
        window.navigationBarColor = darkBg
        window.decorView.setBackgroundColor(darkBg)

        try {
            WindowCompat.setDecorFitsSystemWindows(window, false)
            val ctrl = WindowInsetsControllerCompat(window, window.decorView)
            ctrl.hide(WindowInsetsCompat.Type.statusBars() or WindowInsetsCompat.Type.navigationBars())
            ctrl.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        } catch (_: Exception) { }

        val rawUri = intent.getStringExtra(EXTRA_URI)
        mediaTitle = intent.getStringExtra(EXTRA_TITLE)?.takeIf { it.isNotBlank() } ?: "ESMAIRO Player"
        if (rawUri.isNullOrBlank()) {
            Toast.makeText(this, "No media URI", Toast.LENGTH_SHORT).show()
            finish()
            return
        }
        mediaUri = Uri.parse(rawUri)

        val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }

        videoLayout = VLCVideoLayout(this).apply {
            setBackgroundColor(Color.BLACK)
            setOnClickListener { toggleControls() }
        }
        root.addView(
            videoLayout,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        fun pill(label: String, bg: String = "#66111d36", onClick: () -> Unit): TextView {
            return TextView(this).apply {
                text = label
                setTextColor(Color.WHITE)
                textSize = 13f
                gravity = Gravity.CENTER
                setPadding(24, 14, 24, 14)
                background = pillBg(bg)
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                ).apply { marginStart = 10 }
                setOnClickListener { onClick() }
            }
        }

        // Top HUD bar
        topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(24, 34, 24, 20)
            background = GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(Color.parseColor("#cc040814"), Color.TRANSPARENT)
            )
        }
        val backBtn = pill("←") { finish() }
        val titleTv = TextView(this).apply {
            text = mediaTitle
            setTextColor(Color.WHITE)
            textSize = 14.5f
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginStart = 16
                marginEnd = 10
            }
        }
        audBtn = pill("♪") { cycleAudioTrack() }
        subBtn = pill("CC") { cycleSubTrack() }
        speedBtn = pill("1x") {
            speedIdx = (speedIdx + 1) % speeds.size
            val sp = speeds[speedIdx]
            mediaPlayer?.rate = sp
            speedBtn.text = if (sp == 1.0f) "1x" else "${sp}x"
        }
        fitBtn = pill("FIT") {
            scaleIdx = (scaleIdx + 1) % scaleModes.size
            mediaPlayer?.videoScale = scaleModes[scaleIdx]
            fitBtn.text = scaleLabels[scaleIdx]
        }
        topBar.addView(backBtn)
        topBar.addView(titleTv)
        topBar.addView(audBtn)
        topBar.addView(subBtn)
        topBar.addView(speedBtn)
        topBar.addView(fitBtn)

        // Bottom HUD bar
        bottomBar = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(28, 22, 28, 42)
            background = GradientDrawable(
                GradientDrawable.Orientation.BOTTOM_TOP,
                intArrayOf(Color.parseColor("#dd040814"), Color.TRANSPARENT)
            )
        }
        val seekRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        curTv = TextView(this).apply {
            text = "00:00"
            setTextColor(Color.parseColor("#e2e8f0"))
            textSize = 12f
        }
        durTv = TextView(this).apply {
            text = "00:00"
            setTextColor(Color.parseColor("#94a3b8"))
            textSize = 12f
        }
        seekBar = SeekBar(this).apply {
            max = 1000
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginStart = 14
                marginEnd = 14
            }
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(sb: SeekBar?, p: Int, fromUser: Boolean) {
                    val mp = mediaPlayer
                    if (fromUser && mp != null && mp.length > 0) {
                        curTv.text = fmtMs((mp.length * p) / 1000L)
                    }
                }
                override fun onStartTrackingTouch(sb: SeekBar?) { dragging = true }
                override fun onStopTrackingTouch(sb: SeekBar?) {
                    val mp = mediaPlayer
                    if (mp != null && mp.length > 0 && sb != null) {
                        mp.time = (mp.length * sb.progress) / 1000L
                    }
                    dragging = false
                }
            })
        }
        seekRow.addView(curTv)
        seekRow.addView(seekBar)
        seekRow.addView(durTv)

        val btnRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, 16, 0, 0)
        }
        val rewBtn = pill("⟲ 10s") {
            val mp = mediaPlayer ?: return@pill
            mp.time = (mp.time - 10_000L).coerceAtLeast(0L)
        }
        playBtn = pill("⏸", "#cc2563eb") {
            val mp = mediaPlayer ?: return@pill
            if (mp.isPlaying) mp.pause() else mp.play()
        }.apply {
            textSize = 18f
            setPadding(52, 16, 52, 16)
        }
        val fwdBtn = pill("10s ⟳") {
            val mp = mediaPlayer ?: return@pill
            val len = mp.length
            mp.time = if (len > 0) (mp.time + 10_000L).coerceAtMost(len) else mp.time + 10_000L
        }
        btnRow.addView(rewBtn)
        btnRow.addView(playBtn)
        btnRow.addView(fwdBtn)

        bottomBar.addView(seekRow)
        bottomBar.addView(btnRow)

        root.addView(
            topBar,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP)
        )
        root.addView(
            bottomBar,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM)
        )
        setContentView(root)
        initVlc()
    }

    private fun toggleControls() {
        controlsVisible = !controlsVisible
        val v = if (controlsVisible) View.VISIBLE else View.GONE
        topBar.visibility = v
        bottomBar.visibility = v
    }

    private fun cycleAudioTrack() {
        val mp = mediaPlayer ?: return
        val tracks = mp.audioTracks ?: return
        if (tracks.isEmpty()) { Toast.makeText(this, "No audio tracks", Toast.LENGTH_SHORT).show(); return }
        val cur = mp.audioTrack
        val idx = tracks.indexOfFirst { it.id == cur }
        val next = tracks[(idx + 1) % tracks.size]
        mp.audioTrack = next.id
        Toast.makeText(this, "Audio: ${next.name}", Toast.LENGTH_SHORT).show()
    }

    private fun cycleSubTrack() {
        val mp = mediaPlayer ?: return
        val tracks = mp.spuTracks ?: return
        if (tracks.isEmpty()) { Toast.makeText(this, "No subtitles", Toast.LENGTH_SHORT).show(); return }
        val cur = mp.spuTrack
        val idx = tracks.indexOfFirst { it.id == cur }
        val next = tracks[(idx + 1) % tracks.size]
        mp.spuTrack = next.id
        Toast.makeText(this, "Sub: ${next.name}", Toast.LENGTH_SHORT).show()
    }

    private fun initVlc() {
        val uri = mediaUri ?: return
        try {
            val opts = arrayListOf(
                "--file-caching=1500",
                "--network-caching=1500",
                "--no-drop-late-frames",
                "--no-skip-frames",
                "--avcodec-fast"
            )
            val vlc = LibVLC(this, opts)
            libVLC = vlc
            val mp = MediaPlayer(vlc)
            mediaPlayer = mp
            mp.attachViews(videoLayout, null, true, false)
            mp.videoScale = MediaPlayer.ScaleType.SURFACE_BEST_FIT

            val media: Media = if (uri.scheme == "content") {
                val fd = contentResolver.openFileDescriptor(uri, "r")
                if (fd != null) {
                    pfd = fd
                    Media(vlc, fd.fileDescriptor)
                } else {
                    Media(vlc, uri)
                }
            } else {
                Media(vlc, uri)
            }
            media.setHWDecoderEnabled(true, false)
            mp.media = media
            media.release()

            mp.setEventListener { ev ->
                if (ev.type == MediaPlayer.Event.EncounteredError) {
                    runOnUiThread {
                        Toast.makeText(this@NativeMediaActivity, "Playback error — retrying software decode…", Toast.LENGTH_SHORT).show()
                        try {
                            val retryMedia: Media = if (pfd != null) Media(vlc, pfd!!.fileDescriptor) else Media(vlc, uri)
                            retryMedia.setHWDecoderEnabled(false, false)
                            mp.media = retryMedia
                            retryMedia.release()
                            mp.play()
                        } catch (_: Exception) { }
                    }
                }
            }
            mp.play()
            uiHandler.post(progressTask)
        } catch (e: Exception) {
            Toast.makeText(this, "Player init error: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }

    override fun onPause() {
        try { mediaPlayer?.pause() } catch (_: Exception) { }
        super.onPause()
    }

    override fun onDestroy() {
        uiHandler.removeCallbacks(progressTask)
        try {
            mediaPlayer?.stop()
            mediaPlayer?.detachViews()
            mediaPlayer?.release()
        } catch (_: Exception) { }
        mediaPlayer = null
        try { libVLC?.release() } catch (_: Exception) { }
        libVLC = null
        try { pfd?.close() } catch (_: Exception) { }
        pfd = null
        super.onDestroy()
    }
}

package com.esmairo.hub

import android.content.pm.ActivityInfo
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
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
import org.json.JSONArray
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer
import org.videolan.libvlc.util.VLCVideoLayout

/**
 * Built-in All-Codec Video Player powered by LibVLC (FFmpeg inside ESMAIRO Hub).
 * Auto-rotates landscape + true borderless immersive fullscreen (no status bar / nav bar / cutout bar).
 * Supports playlists (Prev/Next), SeekBar, Audio/Sub switcher, Speed, Aspect & Rotate toggle.
 */
class NativeMediaActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_URI = "extra_uri"
        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_MIME = "extra_mime"
        const val EXTRA_LIST_JSON = "extra_list_json"
        const val EXTRA_INDEX = "extra_index"
    }

    private var libVLC: LibVLC? = null
    private var mediaPlayer: MediaPlayer? = null
    private var pfd: ParcelFileDescriptor? = null
    private lateinit var videoLayout: VLCVideoLayout
    private lateinit var topBar: LinearLayout
    private lateinit var bottomBar: LinearLayout
    private lateinit var titleTv: TextView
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
    private var isLandscape = false
    private var fullscreen = false
    private var playlist = ArrayList<Pair<String, String>>()
    private var curIdx = 0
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

    private fun hideSystemBars() {
        if (!fullscreen) return
        try {
            window.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                val lp = window.attributes
                lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                window.attributes = lp
            }
            WindowCompat.setDecorFitsSystemWindows(window, false)
            val ctrl = WindowInsetsControllerCompat(window, window.decorView)
            ctrl.hide(WindowInsetsCompat.Type.systemBars())
            ctrl.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        } catch (_: Exception) { }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideSystemBars()
    }

    private fun fmtMs(ms: Long): String {
        val total = (ms / 1000L).coerceAtLeast(0L)
        val h = total / 3600L
        val m = (total % 3600L) / 60L
        val s = total % 60L
        return if (h > 0) String.format("%d:%02d:%02d", h, m, s) else String.format("%02d:%02d", m, s)
    }

    private fun pillBg(color: String = "#660e1a33"): GradientDrawable {
        return GradientDrawable().apply {
            cornerRadius = 24f
            setColor(Color.parseColor(color))
            setStroke(2, Color.parseColor("#3360a5fa"))
        }
    }

    private fun unwrapContentUri(raw: String): Pair<Uri, String> {
        if (raw.contains("__esmairo_uri?")) {
            val pu = Uri.parse(raw)
            val u = pu.getQueryParameter("u")
            val nm = pu.getQueryParameter("name") ?: ""
            if (!u.isNullOrBlank()) return Pair(Uri.parse(u), nm)
        }
        return Pair(Uri.parse(raw), "")
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        supportActionBar?.hide()
        requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
        val darkBg = Color.parseColor("#040814")
        window.statusBarColor = darkBg
        window.navigationBarColor = darkBg
        window.decorView.setBackgroundColor(darkBg)
        hideSystemBars()

        val listJson = intent.getStringExtra(EXTRA_LIST_JSON)
        if (!listJson.isNullOrBlank()) {
            try {
                val arr = JSONArray(listJson)
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    val u = o.optString("u", "")
                    val t = o.optString("t", "Video")
                    if (u.isNotBlank()) playlist.add(Pair(u, t))
                }
            } catch (_: Exception) { }
        }
        curIdx = intent.getIntExtra(EXTRA_INDEX, 0).coerceAtLeast(0)
        val rawUri = intent.getStringExtra(EXTRA_URI) ?: ""
        val rawTitle = intent.getStringExtra(EXTRA_TITLE)?.takeIf { it.isNotBlank() } ?: "ESMAIRO Player"
        if (playlist.isEmpty() && rawUri.isNotBlank()) {
            playlist.add(Pair(rawUri, rawTitle))
            curIdx = 0
        }
        if (playlist.isEmpty()) {
            Toast.makeText(this, "No media URI", Toast.LENGTH_SHORT).show()
            finish()
            return
        }
        if (curIdx >= playlist.size) curIdx = 0

        val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }

        videoLayout = VLCVideoLayout(this).apply {
            setBackgroundColor(Color.BLACK)
            setOnClickListener { toggleControls() }
        }
        root.addView(
            videoLayout,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        fun pill(label: String, bg: String = "#770c1730", onClick: () -> Unit): TextView {
            return TextView(this).apply {
                text = label
                setTextColor(Color.WHITE)
                textSize = 13f
                gravity = Gravity.CENTER
                setPadding(22, 12, 22, 12)
                background = pillBg(bg)
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                ).apply { marginStart = 8 }
                setOnClickListener { onClick() }
            }
        }

        topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(24, 24, 24, 18)
            background = GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(Color.parseColor("#cc040814"), Color.TRANSPARENT)
            )
        }
        val backBtn = pill("←") { finish() }
        titleTv = TextView(this).apply {
            text = playlist[curIdx].second
            setTextColor(Color.WHITE)
            textSize = 14f
            maxLines = 1
            ellipsize = TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginStart = 14
                marginEnd = 8
            }
        }
        val rotBtn = pill("↻") {
            fullscreen = !fullscreen
            isLandscape = fullscreen
            requestedOrientation = if (fullscreen) ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            if (fullscreen) hideSystemBars() else {
                window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN)
                WindowCompat.setDecorFitsSystemWindows(window, true)
                WindowInsetsControllerCompat(window, window.decorView).show(WindowInsetsCompat.Type.systemBars())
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
        topBar.addView(rotBtn)
        topBar.addView(audBtn)
        topBar.addView(subBtn)
        topBar.addView(speedBtn)
        topBar.addView(fitBtn)

        bottomBar = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(28, 16, 28, 28)
            background = GradientDrawable(
                GradientDrawable.Orientation.BOTTOM_TOP,
                intArrayOf(Color.parseColor("#dd040814"), Color.TRANSPARENT)
            )
        }
        val seekRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        curTv = TextView(this).apply { text = "00:00"; setTextColor(Color.parseColor("#e2e8f0")); textSize = 12f }
        durTv = TextView(this).apply { text = "00:00"; setTextColor(Color.parseColor("#94a3b8")); textSize = 12f }
        seekBar = SeekBar(this).apply {
            max = 1000
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginStart = 12
                marginEnd = 12
            }
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(sb: SeekBar?, p: Int, fromUser: Boolean) {
                    val mp = mediaPlayer
                    if (fromUser && mp != null && mp.length > 0) curTv.text = fmtMs((mp.length * p) / 1000L)
                }
                override fun onStartTrackingTouch(sb: SeekBar?) { dragging = true }
                override fun onStopTrackingTouch(sb: SeekBar?) {
                    val mp = mediaPlayer
                    if (mp != null && mp.length > 0 && sb != null) mp.time = (mp.length * sb.progress) / 1000L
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
            setPadding(0, 12, 0, 0)
        }
        val prevBtn = if (playlist.size > 1) pill("⏮") { playItem((curIdx - 1 + playlist.size) % playlist.size) } else null
        val rewBtn = pill("⟲ 10s") { mediaPlayer?.let { it.time = (it.time - 10_000L).coerceAtLeast(0L) } }
        playBtn = pill("⏸", "#cc2563eb") {
            val mp = mediaPlayer ?: return@pill
            if (mp.isPlaying) mp.pause() else mp.play()
        }.apply {
            textSize = 18f
            setPadding(46, 14, 46, 14)
        }
        val fwdBtn = pill("10s ⟳") {
            mediaPlayer?.let {
                val len = it.length
                it.time = if (len > 0) (it.time + 10_000L).coerceAtMost(len) else it.time + 10_000L
            }
        }
        val nextBtn = if (playlist.size > 1) pill("⏭") { playItem((curIdx + 1) % playlist.size) } else null
        prevBtn?.let { btnRow.addView(it) }
        btnRow.addView(rewBtn)
        btnRow.addView(playBtn)
        btnRow.addView(fwdBtn)
        nextBtn?.let { btnRow.addView(it) }

        bottomBar.addView(seekRow)
        bottomBar.addView(btnRow)

        root.addView(topBar, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP))
        root.addView(bottomBar, FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM))
        setContentView(root)

        initVlcEngine()
        playItem(curIdx)
    }

    private fun toggleControls() {
        controlsVisible = !controlsVisible
        val v = if (controlsVisible) View.VISIBLE else View.GONE
        topBar.visibility = v
        bottomBar.visibility = v
        hideSystemBars()
    }

    private fun cycleAudioTrack() {
        val mp = mediaPlayer ?: return
        val tracks = mp.audioTracks ?: return
        if (tracks.isEmpty()) { Toast.makeText(this, "No audio tracks", Toast.LENGTH_SHORT).show(); return }
        val idx = tracks.indexOfFirst { it.id == mp.audioTrack }
        val next = tracks[(idx + 1) % tracks.size]
        mp.audioTrack = next.id
        Toast.makeText(this, "Audio: ${next.name}", Toast.LENGTH_SHORT).show()
    }

    private fun cycleSubTrack() {
        val mp = mediaPlayer ?: return
        val tracks = mp.spuTracks ?: return
        if (tracks.isEmpty()) { Toast.makeText(this, "No subtitles", Toast.LENGTH_SHORT).show(); return }
        val idx = tracks.indexOfFirst { it.id == mp.spuTrack }
        val next = tracks[(idx + 1) % tracks.size]
        mp.spuTrack = next.id
        Toast.makeText(this, "Sub: ${next.name}", Toast.LENGTH_SHORT).show()
    }

    private fun initVlcEngine() {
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
        mp.setEventListener { ev ->
            if (ev.type == MediaPlayer.Event.EncounteredError) {
                runOnUiThread {
                    try {
                        val uri = unwrapContentUri(playlist[curIdx].first).first
                        val retry = if (pfd != null) Media(vlc, pfd!!.fileDescriptor) else Media(vlc, uri)
                        retry.setHWDecoderEnabled(false, false)
                        mp.media = retry
                        retry.release()
                        mp.play()
                    } catch (_: Exception) { }
                }
            } else if (ev.type == MediaPlayer.Event.EndReached && playlist.size > 1) {
                runOnUiThread { playItem((curIdx + 1) % playlist.size) }
            }
        }
        uiHandler.post(progressTask)
    }

    private fun playItem(idx: Int) {
        val vlc = libVLC ?: return
        val mp = mediaPlayer ?: return
        curIdx = idx.coerceIn(0, playlist.lastIndex)
        val (raw, label) = playlist[curIdx]
        val (uri, nmHint) = unwrapContentUri(raw)
        titleTv.text = nmHint.ifBlank { label }
        try { mp.stop() } catch (_: Exception) { }
        try { pfd?.close() } catch (_: Exception) { }
        pfd = null
        try {
            val media: Media = if (uri.scheme == "content") {
                val fd = contentResolver.openFileDescriptor(uri, "r")
                if (fd != null) {
                    pfd = fd
                    Media(vlc, fd.fileDescriptor)
                } else Media(vlc, uri)
            } else Media(vlc, uri)
            media.setHWDecoderEnabled(true, false)
            mp.media = media
            media.release()
            mp.rate = speeds[speedIdx]
            mp.play()
        } catch (e: Exception) {
            Toast.makeText(this, "Player error: ${e.message}", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onPause() {
        try { mediaPlayer?.pause() } catch (_: Exception) { }
        super.onPause()
    }

    override fun onDestroy() {
        uiHandler.removeCallbacks(progressTask)
        try { mediaPlayer?.stop(); mediaPlayer?.detachViews(); mediaPlayer?.release() } catch (_: Exception) { }
        mediaPlayer = null
        try { libVLC?.release() } catch (_: Exception) { }
        libVLC = null
        try { pfd?.close() } catch (_: Exception) { }
        pfd = null
        super.onDestroy()
    }
}

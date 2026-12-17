package com.esmairo.hub

import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.annotation.OptIn
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView

/**
 * Built-in native hardware-accelerated Media3 ExoPlayer Activity for ESMAIRO Hub Android.
 * Natively plays MKV (Matroska), TS/M2TS (MPEG-TS), MP4, WebM, AVI, FLV, 3GP, MP3, FLAC, OGG, Opus, WAV, AAC.
 */
@OptIn(UnstableApi::class)
class NativeMediaActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_URI = "extra_uri"
        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_MIME = "extra_mime"
    }

    private var player: ExoPlayer? = null
    private lateinit var playerView: PlayerView
    private var mediaUri: Uri? = null
    private var mediaTitle: String = "Media"
    private var mediaMime: String = "*/*"
    private var speedIdx = 1
    private val speeds = floatArrayOf(0.75f, 1.0f, 1.25f, 1.5f, 2.0f)
    private var resizeIdx = 0
    private val resizeModes = intArrayOf(
        AspectRatioFrameLayout.RESIZE_MODE_FIT,
        AspectRatioFrameLayout.RESIZE_MODE_ZOOM,
        AspectRatioFrameLayout.RESIZE_MODE_FILL
    )
    private val resizeLabels = arrayOf("FIT", "ZOOM", "FILL")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        val darkBg = Color.parseColor("#070d19")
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
        mediaMime = intent.getStringExtra(EXTRA_MIME)?.takeIf { it.isNotBlank() } ?: "*/*"
        if (rawUri.isNullOrBlank()) {
            Toast.makeText(this, "No media URI", Toast.LENGTH_SHORT).show()
            finish()
            return
        }
        mediaUri = Uri.parse(rawUri)

        val root = FrameLayout(this).apply { setBackgroundColor(Color.BLACK) }

        playerView = PlayerView(this).apply {
            setBackgroundColor(Color.BLACK)
            useController = true
            setShowNextButton(false)
            setShowPreviousButton(false)
            setShowSubtitleButton(true)
            resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FIT
        }
        root.addView(
            playerView,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(24, 28, 24, 18)
            setBackgroundColor(Color.parseColor("#99070d19"))
        }

        fun pill(label: String, onClick: () -> Unit): TextView {
            return TextView(this).apply {
                text = label
                setTextColor(Color.WHITE)
                textSize = 13f
                setPadding(24, 12, 24, 12)
                setBackgroundColor(Color.parseColor("#331e293b"))
                setOnClickListener { onClick() }
                layoutParams = LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT,
                    ViewGroup.LayoutParams.WRAP_CONTENT
                ).apply { marginStart = 10 }
            }
        }

        val backBtn = pill("←") { finish() }
        val titleTv = TextView(this).apply {
            text = mediaTitle
            setTextColor(Color.WHITE)
            textSize = 14f
            maxLines = 1
            ellipsize = android.text.TextUtils.TruncateAt.END
            layoutParams = LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginStart = 16
                marginEnd = 10
            }
        }
        lateinit var speedBtn: TextView
        speedBtn = pill("1x") {
            speedIdx = (speedIdx + 1) % speeds.size
            val sp = speeds[speedIdx]
            player?.playbackParameters = PlaybackParameters(sp)
            speedBtn.text = if (sp == 1.0f) "1x" else "${sp}x"
        }
        lateinit var fitBtn: TextView
        fitBtn = pill("FIT") {
            resizeIdx = (resizeIdx + 1) % resizeModes.size
            playerView.resizeMode = resizeModes[resizeIdx]
            fitBtn.text = resizeLabels[resizeIdx]
        }
        val extBtn = pill("↗") { openExternal() }

        topBar.addView(backBtn)
        topBar.addView(titleTv)
        topBar.addView(speedBtn)
        topBar.addView(fitBtn)
        topBar.addView(extBtn)

        root.addView(
            topBar,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP)
        )

        playerView.setControllerVisibilityListener(PlayerView.ControllerVisibilityListener { vis ->
            topBar.visibility = vis
        })

        setContentView(root)
        initPlayer()
    }

    private fun initPlayer() {
        val uri = mediaUri ?: return
        try {
            val rf = DefaultRenderersFactory(this)
                .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_PREFER)
                .setEnableDecoderFallback(true)
            val exo = ExoPlayer.Builder(this, rf).build()
            player = exo
            playerView.player = exo
            val b = MediaItem.Builder().setUri(uri)
            if (mediaMime.isNotBlank() && mediaMime != "*/*") b.setMimeType(mediaMime)
            exo.setMediaItem(b.build())
            exo.addListener(object : Player.Listener {
                override fun onPlayerError(error: PlaybackException) {
                    Toast.makeText(
                        this@NativeMediaActivity,
                        "Unsupported codec (${error.errorCodeName}) — tap ↗ for external player",
                        Toast.LENGTH_LONG
                    ).show()
                }
            })
            exo.prepare()
            exo.playWhenReady = true
        } catch (e: Exception) {
            Toast.makeText(this, "Player error: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }

    private fun openExternal() {
        val uri = mediaUri ?: return
        try {
            val vi = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, mediaMime)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(Intent.createChooser(vi, mediaTitle))
        } catch (_: Exception) {
            Toast.makeText(this, "No external player found", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onPause() {
        player?.pause()
        super.onPause()
    }

    override fun onStop() {
        super.onStop()
        releasePlayer()
    }

    override fun onDestroy() {
        releasePlayer()
        super.onDestroy()
    }

    private fun releasePlayer() {
        player?.let {
            playerView.player = null
            it.release()
        }
        player = null
    }
}

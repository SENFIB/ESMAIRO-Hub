package com.esmairo.hub

import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.telecom.Call
import android.telecom.CallAudioState
import android.telecom.VideoProfile
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

/**
 * Fullscreen Sapphire In-Call Screen built right into ESMAIRO Hub.
 */
class InCallActivity : AppCompatActivity() {

    private lateinit var nameTv: TextView
    private lateinit var stateTv: TextView
    private lateinit var answerBtn: TextView
    private lateinit var hangBtn: TextView
    private lateinit var muteBtn: TextView
    private lateinit var spkBtn: TextView
    private val h = Handler(Looper.getMainLooper())
    private var muted = false
    private var speaker = false

    private val tick = object : Runnable {
        override fun run() {
            updateUi()
            h.postDelayed(this, 1000)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
        )
        val bg = GradientDrawable(
            GradientDrawable.Orientation.TL_BR,
            intArrayOf(Color.parseColor("#040814"), Color.parseColor("#0a1c3a"), Color.parseColor("#040b18"))
        )
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            background = bg
            setPadding(48, 120, 48, 90)
        }

        val avatar = TextView(this).apply {
            text = "📞"
            textSize = 44f
            gravity = Gravity.CENTER
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#2563eb"))
            }
            layoutParams = LinearLayout.LayoutParams(220, 220).apply { bottomMargin = 36 }
        }

        nameTv = TextView(this).apply {
            text = "…"
            setTextColor(Color.WHITE)
            textSize = 26f
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        }

        stateTv = TextView(this).apply {
            text = "Connecting…"
            setTextColor(Color.parseColor("#93c5fd"))
            textSize = 15f
            gravity = Gravity.CENTER
            setPadding(0, 14, 0, 0)
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        }

        val spacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(1, 0, 1f)
        }

        fun roundBtn(label: String, colorHex: String, sizePx: Int = 180, onClick: () -> Unit): TextView {
            return TextView(this).apply {
                text = label
                setTextColor(Color.WHITE)
                textSize = 15f
                gravity = Gravity.CENTER
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(Color.parseColor(colorHex))
                }
                layoutParams = LinearLayout.LayoutParams(sizePx, sizePx).apply {
                    marginStart = 20
                    marginEnd = 20
                }
                setOnClickListener { onClick() }
            }
        }

        val utilRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 48)
        }
        muteBtn = roundBtn("Mute", "#1e293b", 170) {
            muted = !muted
            try { EsmairoInCallService.instance?.setMuted(muted) } catch (_: Exception) { }
            muteBtn.background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor(if (muted) "#2563eb" else "#1e293b"))
            }
        }
        spkBtn = roundBtn("Speaker", "#1e293b", 170) {
            speaker = !speaker
            val route = if (speaker) CallAudioState.ROUTE_SPEAKER else CallAudioState.ROUTE_WIRED_OR_EARPIECE
            try { EsmairoInCallService.instance?.setAudioRoute(route) } catch (_: Exception) { }
            spkBtn.background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor(if (speaker) "#2563eb" else "#1e293b"))
            }
        }
        utilRow.addView(muteBtn)
        utilRow.addView(spkBtn)

        val actRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }
        answerBtn = roundBtn("Answer", "#10b981", 190) {
            try { EsmairoInCallService.currentCall?.answer(VideoProfile.STATE_AUDIO_ONLY) } catch (_: Exception) { }
        }
        hangBtn = roundBtn("End", "#ef4444", 190) {
            val c = EsmairoInCallService.currentCall
            try {
                if (c?.state == Call.STATE_RINGING) c.reject(false, null) else c?.disconnect()
            } catch (_: Exception) { }
            finish()
        }
        actRow.addView(answerBtn)
        actRow.addView(hangBtn)

        root.addView(avatar)
        root.addView(nameTv)
        root.addView(stateTv)
        root.addView(spacer)
        root.addView(utilRow)
        root.addView(actRow)
        setContentView(root)

        EsmairoInCallService.onCallChanged = { c ->
            runOnUiThread {
                if (c == null) finish() else updateUi()
            }
        }
        updateUi()
        h.post(tick)
    }

    private fun updateUi() {
        val c = EsmairoInCallService.currentCall
        if (c == null) {
            finish()
            return
        }
        val num = c.details?.handle?.schemeSpecificPart ?: "Unknown"
        val disp = c.details?.callerDisplayName?.takeIf { it.isNotBlank() } ?: num
        nameTv.text = disp
        val st = c.state
        answerBtn.visibility = if (st == Call.STATE_RINGING) View.VISIBLE else View.GONE
        stateTv.text = when (st) {
            Call.STATE_RINGING -> "Incoming call…"
            Call.STATE_DIALING, Call.STATE_CONNECTING -> "Calling…"
            Call.STATE_ACTIVE -> {
                val connMs = c.details?.connectTimeMillis ?: 0L
                if (connMs > 0L) {
                    val sec = ((System.currentTimeMillis() - connMs) / 1000L).coerceAtLeast(0L)
                    String.format("%02d:%02d", sec / 60, sec % 60)
                } else "Active"
            }
            Call.STATE_HOLDING -> "On hold"
            Call.STATE_DISCONNECTING, Call.STATE_DISCONNECTED -> "Ended"
            else -> ""
        }
    }

    override fun onDestroy() {
        h.removeCallbacks(tick)
        EsmairoInCallService.onCallChanged = null
        super.onDestroy()
    }
}

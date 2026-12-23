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
    private fun dp(value: Int): Int = (value * resources.displayMetrics.density + 0.5f).toInt()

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
            setPadding(dp(20), dp(40), dp(20), dp(28))
        }

        val avatar = TextView(this).apply {
            text = "☎"
            textSize = 44f
            gravity = Gravity.CENTER
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#2563eb"))
            }
            layoutParams = LinearLayout.LayoutParams(dp(88), dp(88)).apply { bottomMargin = dp(20) }
        }

        nameTv = TextView(this).apply {
            text = "…"
            setTextColor(Color.WHITE)
            textSize = 26f
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        }

        stateTv = TextView(this).apply {
            text = getString(R.string.call_connecting)
            setTextColor(Color.parseColor("#93c5fd"))
            textSize = 15f
            gravity = Gravity.CENTER
            setPadding(0, dp(8), 0, 0)
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        }

        val spacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(1, 0, 1f)
        }

        fun roundBtn(label: String, colorHex: String, sizePx: Int = 64, onClick: () -> Unit): TextView {
            return TextView(this).apply {
                text = label
                setTextColor(Color.WHITE)
                textSize = 15f
                gravity = Gravity.CENTER
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(Color.parseColor(colorHex))
                }
                layoutParams = LinearLayout.LayoutParams(dp(sizePx), dp(sizePx)).apply {
                    marginStart = dp(8)
                    marginEnd = dp(8)
                }
                setOnClickListener { onClick() }
            }
        }

        val utilRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, dp(24))
        }
        muteBtn = roundBtn(getString(R.string.call_mute), "#1e293b", 64) {
            muted = !muted
            try { EsmairoInCallService.instance?.setMuted(muted) } catch (_: Exception) { }
            muteBtn.background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor(if (muted) "#2563eb" else "#1e293b"))
            }
        }
        spkBtn = roundBtn(getString(R.string.call_speaker), "#1e293b", 64) {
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
        answerBtn = roundBtn(getString(R.string.call_answer), "#10b981", 72) {
            try { EsmairoInCallService.currentCall?.answer(VideoProfile.STATE_AUDIO_ONLY) } catch (_: Exception) { }
        }
        hangBtn = roundBtn(getString(R.string.call_end), "#ef4444", 72) {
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
        val num = c.details?.handle?.schemeSpecificPart ?: getString(R.string.call_unknown)
        val disp = c.details?.callerDisplayName?.takeIf { it.isNotBlank() } ?: num
        nameTv.text = disp
        val st = c.state
        answerBtn.visibility = if (st == Call.STATE_RINGING) View.VISIBLE else View.GONE
        stateTv.text = when (st) {
            Call.STATE_RINGING -> getString(R.string.call_incoming)
            Call.STATE_DIALING, Call.STATE_CONNECTING -> getString(R.string.call_calling)
            Call.STATE_ACTIVE -> {
                val connMs = c.details?.connectTimeMillis ?: 0L
                if (connMs > 0L) {
                    val sec = ((System.currentTimeMillis() - connMs) / 1000L).coerceAtLeast(0L)
                    String.format("%02d:%02d", sec / 60, sec % 60)
                } else getString(R.string.call_active)
            }
            Call.STATE_HOLDING -> getString(R.string.call_holding)
            Call.STATE_DISCONNECTING, Call.STATE_DISCONNECTED -> getString(R.string.call_ended)
            else -> ""
        }
    }

    override fun onDestroy() {
        h.removeCallbacks(tick)
        EsmairoInCallService.onCallChanged = null
        super.onDestroy()
    }
}

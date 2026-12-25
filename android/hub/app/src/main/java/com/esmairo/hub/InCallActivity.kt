package com.esmairo.hub

import android.Manifest
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.BitmapFactory
import android.net.Uri
import android.provider.ContactsContract
import android.view.MotionEvent
import android.widget.ImageView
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
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle

/**
 * Fullscreen Sapphire In-Call Screen built right into ESMAIRO Hub.
 */
class InCallActivity : AppCompatActivity() {

    private lateinit var avatar: ImageView
    private lateinit var avatarInitial: TextView
    private lateinit var numberTv: TextView
    private lateinit var holdBtn: TextView
    private lateinit var keypadBtn: TextView
    private var lookupKey = ""
    private var contactName: String? = null
    private var contactPhoto: android.graphics.Bitmap? = null
    private lateinit var nameTv: TextView
    private lateinit var stateTv: TextView
    private lateinit var answerBtn: TextView
    private lateinit var hangBtn: TextView
    private lateinit var muteBtn: TextView
    private lateinit var spkBtn: TextView
    private lateinit var recordBtn: TextView
    private lateinit var recordingStatus: TextView
    private var autoAttemptedCall: Call? = null
    private var suppressAutoCall: Call? = null
    private var pendingManualStart = false
    private val policyExecutor = java.util.concurrent.Executors.newSingleThreadExecutor()
    private val micPermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) { pendingManualStart = true; h.post { startPendingManualRecording() } }
        else android.widget.Toast.makeText(this, R.string.rec_manual_permission, android.widget.Toast.LENGTH_LONG).show()
    }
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
        setShowWhenLocked(true)
        setTurnScreenOn(true)
        window.addFlags(
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
        )
        val compact = resources.configuration.screenHeightDp in 1..680
        val bg = GradientDrawable(
            GradientDrawable.Orientation.TL_BR,
            intArrayOf(Color.parseColor("#0d2632"), Color.parseColor("#17253a"), Color.parseColor("#0a111c"))
        )
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_HORIZONTAL
            background = bg
            setPadding(dp(20), dp(if (compact) 20 else 32), dp(20), dp(if (compact) 18 else 28))
        }

        val avatarFrame = android.widget.FrameLayout(this).apply {
            background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.parseColor("#31545c")); setStroke(dp(2), Color.parseColor("#6dbeb0")) }
            clipToOutline = true
            layoutParams = LinearLayout.LayoutParams(dp(if (compact) 88 else 110), dp(if (compact) 88 else 110)).apply { bottomMargin = dp(if (compact) 12 else 20) }
        }
        val brand = TextView(this).apply {
            text = "ESMAIRO  •  PHONE"
            textSize = 10f
            letterSpacing = .16f
            setTextColor(Color.parseColor("#9cc8c1"))
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { bottomMargin = dp(if (compact) 18 else 30) }
        }
        avatarInitial = TextView(this).apply { gravity = Gravity.CENTER; textSize = 38f; setTextColor(Color.WHITE) }
        avatar = ImageView(this).apply { scaleType = ImageView.ScaleType.CENTER_CROP; contentDescription = getString(R.string.call_contact_photo) }
        avatarFrame.addView(avatarInitial, android.widget.FrameLayout.LayoutParams(-1, -1))
        avatarFrame.addView(avatar, android.widget.FrameLayout.LayoutParams(-1, -1))

        nameTv = TextView(this).apply {
            text = "…"
            setTextColor(Color.WHITE)
            textSize = 28f
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)
        }

        numberTv = TextView(this).apply {
            setTextColor(Color.parseColor("#b8c9de")); textSize = 14f; gravity = Gravity.CENTER
            textDirection = View.TEXT_DIRECTION_LTR
            setPadding(0, dp(5), 0, 0)
        }

        stateTv = TextView(this).apply {
            text = getString(R.string.call_connecting)
            setTextColor(Color.parseColor("#c4e6dc"))
            textSize = 13f
            gravity = Gravity.CENTER
            setPadding(dp(16), dp(7), dp(16), dp(7))
            background = GradientDrawable().apply {
                cornerRadius = dp(20).toFloat()
                setColor(Color.parseColor("#254445"))
                setStroke(dp(1), Color.parseColor("#426b68"))
            }
            layoutParams = LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(10) }
        }

        val spacer = View(this).apply {
            layoutParams = LinearLayout.LayoutParams(1, 0, 1f)
        }

        fun roundBtn(label: String, colorHex: String, sizePx: Int = 64, onClick: () -> Unit): TextView {
            return TextView(this).apply {
                text = label
                setTextColor(Color.WHITE)
                textSize = 10f
                gravity = Gravity.CENTER
                maxLines = 1
                val iconRes = when (label) {
                    getString(R.string.call_mute) -> R.drawable.ic_call_mute
                    getString(R.string.call_speaker) -> R.drawable.ic_call_speaker
                    getString(R.string.rec_record) -> R.drawable.ic_call_record
                    getString(R.string.call_hold_action) -> R.drawable.ic_call_hold
                    getString(R.string.call_keypad) -> R.drawable.ic_call_keypad
                    getString(R.string.call_answer) -> R.drawable.ic_call_answer
                    else -> R.drawable.ic_call_end
                }
                setCompoundDrawablesWithIntrinsicBounds(0, iconRes, 0, 0)
                compoundDrawablePadding = dp(3)
                setPadding(dp(3), dp(11), dp(3), dp(9))
                background = GradientDrawable().apply {
                    shape = GradientDrawable.RECTANGLE
                    cornerRadius = dp(24).toFloat()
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
            setPadding(0, 0, 0, dp(if (compact) 12 else 24))
        }
        muteBtn = roundBtn(getString(R.string.call_mute), "#1e293b", 64) {
            muted = !muted
            try { EsmairoInCallService.instance?.setMuted(muted) } catch (_: Exception) { }
            muteBtn.background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dp(24).toFloat()
                setColor(Color.parseColor(if (muted) "#2563eb" else "#1e293b"))
            }
        }
        spkBtn = roundBtn(getString(R.string.call_speaker), "#1e293b", 64) {
            speaker = !speaker
            val route = if (speaker) CallAudioState.ROUTE_SPEAKER else CallAudioState.ROUTE_WIRED_OR_EARPIECE
            try { EsmairoInCallService.instance?.setAudioRoute(route) } catch (_: Exception) { }
            spkBtn.background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dp(24).toFloat()
                setColor(Color.parseColor(if (speaker) "#2563eb" else "#1e293b"))
            }
        }
        recordBtn = roundBtn(getString(R.string.rec_record), "#1e293b", 64) {
            suppressAutoCall = EsmairoInCallService.currentCall
            if (CallRecordingService.state == "recording" || CallRecordingService.state == "starting") {
                AlertDialog.Builder(this).setMessage(R.string.rec_stop_confirm).setNegativeButton(android.R.string.cancel, null)
                    .setPositiveButton(R.string.rec_stop) { _, _ -> stopService(Intent(this, CallRecordingService::class.java)); updateUi() }.show()
            } else if (CallRecordingPolicy.mode(this) == CallRecordingPolicy.OFF) {
                android.widget.Toast.makeText(this, R.string.rec_enable_first, android.widget.Toast.LENGTH_LONG).show()
            } else if (EsmairoInCallService.currentCall?.state != Call.STATE_ACTIVE) {
                android.widget.Toast.makeText(this, R.string.rec_not_active, android.widget.Toast.LENGTH_SHORT).show()
            } else {
                AlertDialog.Builder(this).setTitle(R.string.rec_consent_title).setMessage(R.string.rec_call_warning)
                    .setNegativeButton(android.R.string.cancel, null).setPositiveButton(R.string.rec_accept) { _, _ ->
                        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) startRecording()
                        else micPermission.launch(Manifest.permission.RECORD_AUDIO)
                    }.show()
            }
        }
        utilRow.addView(muteBtn)
        utilRow.addView(spkBtn)
        utilRow.addView(recordBtn)
        val secondRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER; setPadding(0, 0, 0, dp(if (compact) 10 else 18)) }
        holdBtn = roundBtn(getString(R.string.call_hold_action), "#1e293b", 64) {
            val call = EsmairoInCallService.currentCall ?: return@roundBtn
            try { if (call.state == Call.STATE_HOLDING) call.unhold() else if (call.details.can(Call.Details.CAPABILITY_HOLD)) call.hold() } catch (_: Exception) { }
        }
        keypadBtn = roundBtn(getString(R.string.call_keypad), "#1e293b", 64) { showKeypad() }
        secondRow.addView(holdBtn); secondRow.addView(keypadBtn)

        recordingStatus = TextView(this).apply {
            setTextColor(Color.parseColor("#fbbf24")); textSize = 12f; gravity = Gravity.CENTER
            setPadding(dp(8), dp(8), dp(8), dp(12))
        }

        val actRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }
        answerBtn = roundBtn(getString(R.string.call_answer), "#10b981", 72) {
            try { EsmairoInCallService.currentCall?.answer(VideoProfile.STATE_AUDIO_ONLY) } catch (_: Exception) { }
        }
        hangBtn = roundBtn(getString(R.string.call_end), "#ef4444", 72) {
            val c = EsmairoInCallService.currentCall
            stopService(Intent(this, CallRecordingService::class.java))
            try {
                if (c?.state == Call.STATE_RINGING) c.reject(false, null) else c?.disconnect()
            } catch (_: Exception) { }
            finish()
        }
        actRow.addView(answerBtn)
        actRow.addView(hangBtn)

        root.addView(brand)
        root.addView(avatarFrame)
        root.addView(nameTv)
        root.addView(numberTv)
        root.addView(stateTv)
        root.addView(recordingStatus)
        root.addView(spacer)
        root.addView(utilRow)
        root.addView(secondRow)
        root.addView(actRow)
        val scroller = android.widget.ScrollView(this).apply {
            isFillViewport = true
            isVerticalScrollBarEnabled = false
            addView(root, android.widget.FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))
        }
        setContentView(scroller)

        EsmairoInCallService.onCallChanged = { c ->
            runOnUiThread {
                if (c == null) finish() else updateUi()
            }
        }
        updateUi()
        h.post(tick)
    }

    override fun onResume() {
        super.onResume()
        h.post { startPendingManualRecording() }
    }

    private fun startPendingManualRecording() {
        if (!pendingManualStart || !lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) return
        pendingManualStart = false
        startRecording()
    }

    private fun startRecording() {
        if (EsmairoInCallService.currentCall?.state != Call.STATE_ACTIVE || isFinishing || !lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
            android.widget.Toast.makeText(this, R.string.rec_not_active, android.widget.Toast.LENGTH_SHORT).show(); return
        }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return
        if (CallRecordingService.state == "recording" || CallRecordingService.state == "starting") return
        try {
            CallRecordingService.lastError = false; CallRecordingService.state = "starting"
            ContextCompat.startForegroundService(this, Intent(this, CallRecordingService::class.java).setAction(CallRecordingService.START))
            updateUi()
        } catch (_: Exception) {
            CallRecordingService.lastError = true; CallRecordingService.state = "error"
            android.widget.Toast.makeText(this, R.string.rec_failed, android.widget.Toast.LENGTH_LONG).show()
        }
    }

    private fun maybeAutoRecord(call: Call) {
        if (autoAttemptedCall === call || suppressAutoCall === call || !lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) return
        autoAttemptedCall = call
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) return
        val number = call.details?.handle?.schemeSpecificPart ?: ""
        val app = applicationContext
        policyExecutor.execute {
            val should = CallRecordingPolicy.shouldAutoRecord(app, number)
            if (should) runOnUiThread {
                if (!isFinishing && suppressAutoCall !== call && EsmairoInCallService.currentCall === call && call.state == Call.STATE_ACTIVE && lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) startRecording()
            }
        }
    }

    private fun showKeypad() {
        val grid = android.widget.GridLayout(this).apply { columnCount = 3; setPadding(dp(20), dp(12), dp(20), dp(12)) }
        val digits = TextView(this).apply { textSize = 22f; gravity = Gravity.CENTER }
        for (digit in "123456789*0#") {
            val button = android.widget.Button(this).apply {
                text = digit.toString(); textSize = 20f; isAllCaps = false
                setOnTouchListener { _, event ->
                    val call = EsmairoInCallService.currentCall
                    when (event.actionMasked) {
                        MotionEvent.ACTION_DOWN -> { if (call?.state == Call.STATE_ACTIVE) { try { call.playDtmfTone(digit); digits.append(digit.toString()) } catch (_: Exception) { } }; true }
                        MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> { try { call?.stopDtmfTone() } catch (_: Exception) { }; true }
                        else -> true
                    }
                }
            }
            grid.addView(button, android.widget.GridLayout.LayoutParams().apply { width = 0; columnSpec = android.widget.GridLayout.spec(android.widget.GridLayout.UNDEFINED, 1f) })
        }
        val content = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; addView(digits); addView(grid) }
        AlertDialog.Builder(this).setTitle(R.string.call_keypad).setView(content).setPositiveButton(android.R.string.ok, null)
            .setOnDismissListener { try { EsmairoInCallService.currentCall?.stopDtmfTone() } catch (_: Exception) { } }.show()
    }

    private fun lookupContact(number: String) {
        val permitted = checkSelfPermission(Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED
        val key = number + "|" + permitted
        if (lookupKey == key) return
        lookupKey = key; contactName = null; contactPhoto = null
        if (number.isBlank() || !permitted) return
        policyExecutor.execute {
            var name: String? = null; var bitmap: android.graphics.Bitmap? = null
            try {
                val uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number))
                contentResolver.query(uri, arrayOf(ContactsContract.PhoneLookup.DISPLAY_NAME, ContactsContract.PhoneLookup.PHOTO_THUMBNAIL_URI), null, null, null)?.use { c ->
                    if (c.moveToFirst()) {
                        name = c.getString(0)
                        val photo = c.getString(1)
                        if (!photo.isNullOrBlank()) contentResolver.openInputStream(Uri.parse(photo))?.use { bitmap = BitmapFactory.decodeStream(it) }
                    }
                }
            } catch (_: Exception) { }
            runOnUiThread { if (!isFinishing && lookupKey == key) { contactName = name; contactPhoto = bitmap; updateUi() } }
        }
    }

    private fun updateUi() {
        val c = EsmairoInCallService.currentCall
        if (c == null) {
            finish()
            return
        }
        val num = c.details?.handle?.schemeSpecificPart ?: getString(R.string.call_unknown)
        val allowed = c.details?.handlePresentation == android.telecom.TelecomManager.PRESENTATION_ALLOWED
        val visibleNumber = if (allowed) num else ""
        lookupContact(visibleNumber)
        val disp = contactName?.takeIf { it.isNotBlank() } ?: c.details?.callerDisplayName?.takeIf { it.isNotBlank() } ?: if (allowed) num else getString(R.string.call_unknown)
        nameTv.text = disp
        numberTv.text = if (allowed && num != disp) num else ""
        numberTv.visibility = if (numberTv.text.isNullOrBlank()) View.GONE else View.VISIBLE
        avatarInitial.text = disp.trim().take(1).uppercase().ifBlank { "?" }
        if (contactPhoto != null) { avatar.visibility = View.VISIBLE; avatar.setImageBitmap(contactPhoto) }
        else { avatar.setImageDrawable(null); avatar.visibility = View.GONE }
        val st = c.state
        holdBtn.isEnabled = st == Call.STATE_HOLDING || (st == Call.STATE_ACTIVE && c.details.can(Call.Details.CAPABILITY_HOLD))
        holdBtn.alpha = if (holdBtn.isEnabled) 1f else .4f
        holdBtn.text = getString(if (st == Call.STATE_HOLDING) R.string.call_resume_action else R.string.call_hold_action)
        keypadBtn.isEnabled = st == Call.STATE_ACTIVE
        keypadBtn.alpha = if (keypadBtn.isEnabled) 1f else .4f
        if (st == Call.STATE_ACTIVE) maybeAutoRecord(c)
        val recordingState = CallRecordingService.state
        recordBtn.text = getString(if (recordingState == "recording") R.string.rec_recording else if (recordingState == "starting") R.string.rec_starting else R.string.rec_record)
        recordBtn.background = GradientDrawable().apply { shape = GradientDrawable.RECTANGLE; cornerRadius = dp(24).toFloat(); setColor(Color.parseColor(if (recordingState == "recording") "#b91c1c" else "#1e293b")) }
        recordingStatus.text = when (recordingState) {
            "recording" -> getString(R.string.rec_active_label)
            "starting" -> getString(R.string.rec_pending)
            "error" -> getString(R.string.rec_error_label)
            else -> ""
        }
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
        policyExecutor.shutdownNow()
        EsmairoInCallService.onCallChanged = null
        super.onDestroy()
    }
}

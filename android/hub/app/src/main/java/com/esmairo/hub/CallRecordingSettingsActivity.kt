package com.esmairo.hub

import android.Manifest
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.media.MediaPlayer
import android.os.Bundle
import android.provider.ContactsContract
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import java.text.DateFormat
import java.util.Date

class CallRecordingSettingsActivity : AppCompatActivity() {
    private val modes = arrayOf(CallRecordingPolicy.OFF, CallRecordingPolicy.MANUAL, CallRecordingPolicy.ALL, CallRecordingPolicy.UNKNOWN, CallRecordingPolicy.SELECTED, CallRecordingPolicy.UNKNOWN_SELECTED)
    private val labels = intArrayOf(R.string.rec_mode_off, R.string.rec_mode_manual, R.string.rec_mode_all, R.string.rec_mode_unknown, R.string.rec_mode_selected, R.string.rec_mode_unknown_selected)
    private var pendingMode: String? = null
    private var pickingExcluded = false
    private var player: MediaPlayer? = null
    private val permissions = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        val mode = pendingMode; pendingMode = null
        if (mode != null && hasPermissions(mode)) { CallRecordingPolicy.setMode(this, mode); draw() }
        else Toast.makeText(this, R.string.rec_permission_failed, Toast.LENGTH_LONG).show()
    }
    private val pickContact = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
        val uri = result.data?.data
        if (result.resultCode == RESULT_OK && uri != null) {
            try {
                contentResolver.query(uri, arrayOf(ContactsContract.CommonDataKinds.Phone.NUMBER), null, null, null)?.use { cursor ->
                    if (cursor.moveToFirst()) {
                        val number = cursor.getString(0) ?: ""
                        if (pickingExcluded) CallRecordingPolicy.addExcluded(this, number) else CallRecordingPolicy.addNumber(this, number)
                    }
                }
            } catch (_: Exception) { Toast.makeText(this, R.string.rec_contact_failed, Toast.LENGTH_SHORT).show() }
            draw()
        }
    }
    private fun dp(n: Int) = (resources.displayMetrics.density * n + .5f).toInt()
    private fun hasPermissions(mode: String): Boolean {
        if (mode == CallRecordingPolicy.OFF || mode == CallRecordingPolicy.MANUAL) return true
        val audio = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        val contacts = mode !in setOf(CallRecordingPolicy.UNKNOWN, CallRecordingPolicy.UNKNOWN_SELECTED) || checkSelfPermission(Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED
        return audio && contacts
    }
    private fun selectMode(mode: String) {
        if (mode in setOf(CallRecordingPolicy.OFF, CallRecordingPolicy.MANUAL)) {
            CallRecordingPolicy.setMode(this, mode)
            if (mode == CallRecordingPolicy.OFF) stopService(Intent(this, CallRecordingService::class.java))
            draw(); return
        }
        AlertDialog.Builder(this).setTitle(R.string.rec_consent_title).setMessage(R.string.rec_consent_body)
            .setNegativeButton(android.R.string.cancel, null).setPositiveButton(R.string.rec_accept) { _, _ ->
                if (hasPermissions(mode)) { CallRecordingPolicy.setMode(this, mode); draw() }
                else {
                    pendingMode = mode
                    val req = mutableListOf(Manifest.permission.RECORD_AUDIO)
                    if (mode in setOf(CallRecordingPolicy.UNKNOWN, CallRecordingPolicy.UNKNOWN_SELECTED)) req.add(Manifest.permission.READ_CONTACTS)
                    permissions.launch(req.toTypedArray())
                }
            }.show()
    }
    private fun shape(fill: String, stroke: String, radius: Int = 18): GradientDrawable = GradientDrawable().apply {
        setColor(Color.parseColor(fill)); cornerRadius = dp(radius).toFloat(); setStroke(dp(1), Color.parseColor(stroke))
    }
    private fun text(s: String, size: Float = 14f, muted: Boolean = false): TextView = TextView(this).apply {
        text = s; textSize = size; setTextColor(Color.parseColor(if (muted) "#b5c5d9" else "#f3f7ff"))
        setLineSpacing(dp(3).toFloat(), 1f); setPadding(0, dp(5), 0, dp(5))
    }
    private fun button(label: String, action: () -> Unit): Button = Button(this).apply {
        text = label; isAllCaps = false; textSize = 13f; minHeight = dp(48); minimumWidth = 0
        setTextColor(Color.parseColor("#e5f2ff")); background = shape("#1a304a", "#395571", 13)
        setPadding(dp(12), dp(8), dp(12), dp(8)); setOnClickListener { action() }
    }
    private fun stopPlayback() { try { player?.stop(); player?.release() } catch (_: Exception) { }; player = null }
    private fun play(file: java.io.File) {
        stopPlayback()
        try {
            val mp = MediaPlayer(); player = mp; mp.setDataSource(file.absolutePath)
            mp.setOnCompletionListener { stopPlayback() }; mp.prepare(); mp.start()
            Toast.makeText(this, R.string.rec_playing, Toast.LENGTH_SHORT).show()
        } catch (_: Exception) { stopPlayback(); Toast.makeText(this, R.string.rec_failed, Toast.LENGTH_LONG).show() }
    }
    private fun addNumberDialog(exclude: Boolean) {
        val input = android.widget.EditText(this).apply { inputType = android.text.InputType.TYPE_CLASS_PHONE; hint = getString(R.string.rec_add_number) }
        AlertDialog.Builder(this).setTitle(if (exclude) R.string.rec_excluded_title else R.string.rec_contacts_title).setView(input)
            .setNegativeButton(android.R.string.cancel, null).setPositiveButton(android.R.string.ok) { _, _ ->
                if (exclude) CallRecordingPolicy.addExcluded(this, input.text.toString()) else CallRecordingPolicy.addNumber(this, input.text.toString())
                draw()
            }.show()
    }
    private fun draw() {
        val oldScroll = ((findViewById<android.view.View>(android.R.id.content) as? ViewGroup)?.getChildAt(0) as? ScrollView)?.scrollY ?: 0
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; setPadding(dp(16), dp(20), dp(16), dp(32))
            background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(Color.parseColor("#080f1d"), Color.parseColor("#13243a")))
        }
        fun addTo(parent: LinearLayout, view: android.view.View, gap: Int = 0) {
            parent.addView(view, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(gap) })
        }
        fun panel(): LinearLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; setPadding(dp(16), dp(14), dp(16), dp(16))
            background = shape("#142238", "#30445e", 21)
        }
        fun heading(title: String, subtitle: String? = null): LinearLayout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addTo(this, text(title, 17f).apply { setTypeface(null, android.graphics.Typeface.BOLD) })
            if (subtitle != null) addTo(this, text(subtitle, 12.5f, true))
        }
        fun chooseContact(excluded: Boolean) {
            pickingExcluded = excluded
            try { pickContact.launch(Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI)) }
            catch (_: Exception) { Toast.makeText(this, R.string.rec_contact_failed, Toast.LENGTH_SHORT).show() }
        }
        val selectedMode = modes.indexOf(CallRecordingPolicy.mode(this)).coerceAtLeast(0)
        val hero = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(18), dp(20), dp(18))
            background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(Color.parseColor("#244469"), Color.parseColor("#16283e"))).apply { cornerRadius = dp(23).toFloat(); setStroke(dp(1), Color.parseColor("#426387")) }
        }
        addTo(hero, text("◉  " + getString(R.string.rec_settings_title), 23f).apply { setTypeface(null, android.graphics.Typeface.BOLD) })
        addTo(hero, text(getString(R.string.rec_mode_label, getString(labels[selectedMode])), 14f).apply { setTextColor(Color.parseColor("#9dd8ff")) })
        addTo(root, hero)

        val warning = panel().apply { background = shape("#332719", "#765735", 20) }
        addTo(warning, text(getString(R.string.rec_disclaimer), 13f).apply { setTextColor(Color.parseColor("#f7dfb9")) })
        addTo(root, warning, 12)

        val modeCard = panel()
        addTo(modeCard, heading(getString(R.string.rec_mode_title), getString(R.string.rec_auto_limit)))
        modes.forEachIndexed { index, mode ->
            val chosen = index == selectedMode
            val option = TextView(this).apply {
                text = (if (chosen) "●   " else "○   ") + getString(labels[index])
                textSize = 14f; setTextColor(Color.parseColor(if (chosen) "#cceaff" else "#e2ebf7"))
                minHeight = dp(48); gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(14), dp(9), dp(14), dp(9)); isClickable = true; isFocusable = true; isSelected = chosen
                background = shape(if (chosen) "#203e5c" else "#192b40", if (chosen) "#63bafa" else "#30445b", 13)
                setOnClickListener { if (!chosen) selectMode(mode) }
            }
            addTo(modeCard, option, 7)
        }
        addTo(root, modeCard, 12)

        val contactsCard = panel()
        addTo(contactsCard, heading(getString(R.string.rec_contacts_title)))
        addTo(contactsCard, button("＋  " + getString(R.string.rec_add_contact)) { chooseContact(false) }, 6)
        addTo(contactsCard, button("＋  " + getString(R.string.rec_add_number)) { addNumberDialog(false) }, 7)
        val numbers = CallRecordingPolicy.selected(this)
        if (numbers.isEmpty()) addTo(contactsCard, text(getString(R.string.rec_no_contacts), 13f, true), 5)
        numbers.forEach { number -> addTo(contactsCard, button("$number   ×") {
            AlertDialog.Builder(this).setMessage(getString(R.string.rec_remove_contact, number)).setNegativeButton(android.R.string.cancel, null)
                .setPositiveButton(R.string.rec_remove) { _, _ -> CallRecordingPolicy.removeNumber(this, number); draw() }.show()
        }, 7) }
        addTo(root, contactsCard, 12)

        val excludedCard = panel()
        addTo(excludedCard, heading(getString(R.string.rec_excluded_title), getString(R.string.rec_excluded_desc)))
        addTo(excludedCard, button("＋  " + getString(R.string.rec_add_excluded)) { chooseContact(true) }, 6)
        addTo(excludedCard, button("＋  " + getString(R.string.rec_add_number)) { addNumberDialog(true) }, 7)
        val excluded = CallRecordingPolicy.excluded(this)
        if (excluded.isEmpty()) addTo(excludedCard, text(getString(R.string.rec_no_excluded), 13f, true), 5)
        excluded.forEach { number -> addTo(excludedCard, button("$number   ×") {
            AlertDialog.Builder(this).setMessage(getString(R.string.rec_remove_contact, number)).setNegativeButton(android.R.string.cancel, null)
                .setPositiveButton(R.string.rec_remove) { _, _ -> CallRecordingPolicy.removeExcluded(this, number); draw() }.show()
        }, 7) }
        addTo(root, excludedCard, 12)

        val filesCard = panel()
        addTo(filesCard, heading(getString(R.string.rec_files_title), getString(R.string.rec_files_info)))
        val files = CallRecordingService.directory(this).listFiles()?.filter { it.isFile && it.extension == "m4a" && it.name != CallRecordingService.activeFilename }?.sortedByDescending { it.lastModified() } ?: emptyList()
        if (files.isEmpty()) addTo(filesCard, text(getString(R.string.rec_no_files), 13f, true), 5)
        files.forEach { file ->
            val item = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(12), dp(8), dp(12), dp(12)); background = shape("#192b40", "#30445b", 14) }
            addTo(item, text("♫   " + DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(file.lastModified())), 13f))
            val actions = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
            actions.addView(button(getString(R.string.rec_play)) { play(file) }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            actions.addView(button(getString(R.string.rec_remove)) {
                AlertDialog.Builder(this).setMessage(R.string.rec_delete_confirm).setNegativeButton(android.R.string.cancel, null)
                    .setPositiveButton(R.string.rec_remove) { _, _ -> stopPlayback(); if (!file.delete()) Toast.makeText(this, R.string.rec_failed, Toast.LENGTH_SHORT).show(); draw() }.show()
            }, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { marginStart = dp(8) })
            addTo(item, actions, 5); addTo(filesCard, item, 8)
        }
        if (files.isNotEmpty()) addTo(filesCard, button(getString(R.string.rec_stop_playback)) { stopPlayback() }, 8)
        addTo(root, filesCard, 12)
        addTo(root, button(getString(R.string.rec_close)) { finish() }, 14)
        val scroll = ScrollView(this).apply { isFillViewport = true; addView(root) }
        setContentView(scroll)
        scroll.post { scroll.scrollTo(0, oldScroll) }
    }
    override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState); draw() }
    override fun onStop() { stopPlayback(); super.onStop() }
}

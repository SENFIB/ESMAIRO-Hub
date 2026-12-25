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
    private fun text(s: String, size: Float = 14f, muted: Boolean = false): TextView = TextView(this).apply {
        text = s; textSize = size; setTextColor(Color.parseColor(if (muted) "#b6c9dc" else "#f1f7ff")); setPadding(0, dp(8), 0, dp(8))
    }
    private fun button(label: String, action: () -> Unit): Button = Button(this).apply {
        text = label; isAllCaps = false; setOnClickListener { action() }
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
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL; setPadding(dp(20), dp(22), dp(20), dp(28))
            background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(Color.parseColor("#081321"), Color.parseColor("#142b42")))
        }
        fun add(view: android.view.View) { root.addView(view, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT)) }
        add(text(getString(R.string.rec_settings_title), 22f))
        add(text(getString(R.string.rec_disclaimer), 14f, true))
        val selectedMode = modes.indexOf(CallRecordingPolicy.mode(this)).coerceAtLeast(0)
        add(button(getString(R.string.rec_mode_label, getString(labels[selectedMode]))) {
            AlertDialog.Builder(this).setTitle(R.string.rec_mode_title)
                .setSingleChoiceItems(labels.map { getString(it) }.toTypedArray(), selectedMode) { dialog, which -> dialog.dismiss(); selectMode(modes[which]) }
                .setNegativeButton(android.R.string.cancel, null).show()
        })
        add(text(getString(R.string.rec_auto_limit), 13f, true))
        add(text(getString(R.string.rec_contacts_title), 18f))
        add(button(getString(R.string.rec_add_contact)) {
            pickingExcluded = false
            try { pickContact.launch(Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI)) }
            catch (_: Exception) { Toast.makeText(this, R.string.rec_contact_failed, Toast.LENGTH_SHORT).show() }
        })
        val numbers = CallRecordingPolicy.selected(this)
        if (numbers.isEmpty()) add(text(getString(R.string.rec_no_contacts), 13f, true))
        numbers.forEach { number -> add(button("$number   ×") {
            AlertDialog.Builder(this).setMessage(getString(R.string.rec_remove_contact, number)).setNegativeButton(android.R.string.cancel, null)
                .setPositiveButton(R.string.rec_remove) { _, _ -> CallRecordingPolicy.removeNumber(this, number); draw() }.show()
        }) }
        add(text(getString(R.string.rec_files_title), 18f))
        add(text(getString(R.string.rec_files_info), 13f, true))
        add(button(getString(R.string.rec_add_number)) { addNumberDialog(false) })
        add(text(getString(R.string.rec_excluded_title), 18f))
        add(text(getString(R.string.rec_excluded_desc), 13f, true))
        add(button(getString(R.string.rec_add_excluded)) {
            pickingExcluded = true
            try { pickContact.launch(Intent(Intent.ACTION_PICK, ContactsContract.CommonDataKinds.Phone.CONTENT_URI)) }
            catch (_: Exception) { Toast.makeText(this, R.string.rec_contact_failed, Toast.LENGTH_SHORT).show() }
        })
        add(button(getString(R.string.rec_add_number)) { addNumberDialog(true) })
        val excluded = CallRecordingPolicy.excluded(this)
        if (excluded.isEmpty()) add(text(getString(R.string.rec_no_excluded), 13f, true))
        excluded.forEach { number -> add(button("$number   ×") {
            AlertDialog.Builder(this).setMessage(getString(R.string.rec_remove_contact, number)).setNegativeButton(android.R.string.cancel, null)
                .setPositiveButton(R.string.rec_remove) { _, _ -> CallRecordingPolicy.removeExcluded(this, number); draw() }.show()
        }) }

        val files = CallRecordingService.directory(this).listFiles()?.filter { it.isFile && it.extension == "m4a" && it.name != CallRecordingService.activeFilename }?.sortedByDescending { it.lastModified() } ?: emptyList()
        if (files.isEmpty()) add(text(getString(R.string.rec_no_files), 13f, true))
        files.forEach { file ->
            val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
            row.addView(text(DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(file.lastModified())), 13f), LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
            row.addView(button(getString(R.string.rec_play)) { play(file) })
            row.addView(button(getString(R.string.rec_remove)) {
                AlertDialog.Builder(this).setMessage(R.string.rec_delete_confirm).setNegativeButton(android.R.string.cancel, null)
                    .setPositiveButton(R.string.rec_remove) { _, _ -> stopPlayback(); if (!file.delete()) Toast.makeText(this, R.string.rec_failed, Toast.LENGTH_SHORT).show(); draw() }.show()
            })
            add(row)
        }
        add(button(getString(R.string.rec_stop_playback)) { stopPlayback() })
        add(button(getString(R.string.rec_close)) { finish() })
        setContentView(ScrollView(this).apply { isFillViewport = true; addView(root) })
    }
    override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState); draw() }
    override fun onStop() { stopPlayback(); super.onStop() }
}

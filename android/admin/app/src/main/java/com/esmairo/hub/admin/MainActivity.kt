package com.esmairo.hub.admin

import android.app.AlertDialog
import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.ArrayAdapter
import android.widget.AdapterView
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Spinner
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** ESMAIRO Hub Admin (Android) — full license & subscription manager. */
class MainActivity : AppCompatActivity() {

    private val prefs by lazy { getSharedPreferences("esmairo_admin", Context.MODE_PRIVATE) }

    private lateinit var statusText: TextView
    private lateinit var secretInput: EditText
    private lateinit var connectBtn: Button
    private lateinit var disconnectBtn: Button
    private lateinit var newKeyInput: EditText
    private lateinit var modeSpinner: Spinner
    private lateinit var monthsSpinner: Spinner
    private lateinit var daysInput: EditText
    private lateinit var createBtn: Button
    private lateinit var createResult: TextView
    private lateinit var subsContainer: LinearLayout
    private lateinit var detailCard: LinearLayout
    private lateinit var selectedKeyText: TextView
    private lateinit var detailStatusText: TextView
    private lateinit var detailExpiresText: TextView
    private lateinit var extMonthsSpinner: Spinner
    private lateinit var extDaysInput: EditText
    private lateinit var extendBtn: Button
    private lateinit var suspDaysInput: EditText
    private lateinit var suspSubtract: CheckBox
    private lateinit var suspendBtn: Button
    private lateinit var unsuspendBtn: Button
    private lateinit var unlimitedBtn: Button
    private lateinit var limMonthsSpinner: Spinner
    private lateinit var limDaysInput: EditText
    private lateinit var limitBtn: Button
    private lateinit var deleteBtn: Button
    private lateinit var detailResult: TextView
    private lateinit var logContainer: LinearLayout
    private lateinit var refreshBtn: Button

    private var adminKey = ""
    private var subs = listOf<WorkerApi.Subscription>()
    private var selectedKey: String? = null

    private val months = listOf(1, 3, 6, 9, 12)

    private val green = Color.parseColor("#4ADE80")
    private val red = Color.parseColor("#FF6B6B")
    private val gray = Color.parseColor("#7D8590")
    private val white = Color.parseColor("#F2F4F8")
    private val amber = Color.parseColor("#E0A43C")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        statusText = findViewById(R.id.statusText)
        secretInput = findViewById(R.id.secretInput)
        connectBtn = findViewById(R.id.connectBtn)
        disconnectBtn = findViewById(R.id.disconnectBtn)
        newKeyInput = findViewById(R.id.newKeyInput)
        modeSpinner = findViewById(R.id.modeSpinner)
        monthsSpinner = findViewById(R.id.monthsSpinner)
        daysInput = findViewById(R.id.daysInput)
        createBtn = findViewById(R.id.createBtn)
        createResult = findViewById(R.id.createResult)
        subsContainer = findViewById(R.id.subsContainer)
        detailCard = findViewById(R.id.detailCard)
        selectedKeyText = findViewById(R.id.selectedKeyText)
        detailStatusText = findViewById(R.id.detailStatusText)
        detailExpiresText = findViewById(R.id.detailExpiresText)
        extMonthsSpinner = findViewById(R.id.extMonthsSpinner)
        extDaysInput = findViewById(R.id.extDaysInput)
        extendBtn = findViewById(R.id.extendBtn)
        suspDaysInput = findViewById(R.id.suspDaysInput)
        suspSubtract = findViewById(R.id.suspSubtract)
        suspendBtn = findViewById(R.id.suspendBtn)
        unsuspendBtn = findViewById(R.id.unsuspendBtn)
        unlimitedBtn = findViewById(R.id.unlimitedBtn)
        limMonthsSpinner = findViewById(R.id.limMonthsSpinner)
        limDaysInput = findViewById(R.id.limDaysInput)
        limitBtn = findViewById(R.id.limitBtn)
        deleteBtn = findViewById(R.id.deleteBtn)
        detailResult = findViewById(R.id.detailResult)
        logContainer = findViewById(R.id.logContainer)
        refreshBtn = findViewById(R.id.refreshBtn)

        // --- spinners ---
        val modes = arrayOf("Months", "Days", "Unlimited")
        modeSpinner.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_item, modes).apply {
            setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
        }
        modeSpinner.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(p: AdapterView<*>?, v: View?, position: Int, id: Long) {
                monthsSpinner.visibility = if (position == 0) View.VISIBLE else View.GONE
                daysInput.visibility = if (position == 1) View.VISIBLE else View.GONE
            }
            override fun onNothingSelected(p: AdapterView<*>?) {
                monthsSpinner.visibility = View.VISIBLE
                daysInput.visibility = View.GONE
            }
        }

        val monthLabels = months.map { "$it month" + if (it > 1) "s" else "" }.toTypedArray()
        monthsSpinner.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_item, monthLabels).apply {
            setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
        }
        monthsSpinner.setSelection(1) // 3 months

        val extLabels = months.map { "+$it month" + if (it > 1) "s" else "" }.toTypedArray()
        extMonthsSpinner.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_item, extLabels).apply {
            setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
        }
        limMonthsSpinner.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_item, extLabels).apply {
            setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item)
        }

        // --- buttons ---
        connectBtn.setOnClickListener { connect() }
        disconnectBtn.setOnClickListener { disconnect() }
        refreshBtn.setOnClickListener { loadSubs(true) }
        createBtn.setOnClickListener { createLicense() }
        extendBtn.setOnClickListener { extendSub() }
        suspendBtn.setOnClickListener { suspendSub() }
        unsuspendBtn.setOnClickListener { unsuspendSub() }
        unlimitedBtn.setOnClickListener { makeUnlimited() }
        limitBtn.setOnClickListener { limitSub() }
        deleteBtn.setOnClickListener { confirmDelete() }

        adminKey = prefs.getString("adminKey", "") ?: ""
        if (adminKey.isNotBlank()) {
            secretInput.setText(adminKey)
            loadSubs(true)
        } else {
            setStatus("Not connected — enter the admin key", red)
        }
    }

    // ---------- UI helpers ----------

    private fun setStatus(text: String, color: Int = gray) {
        runOnUiThread {
            statusText.text = text
            statusText.setTextColor(color)
        }
    }

    private fun addLog(text: String, ok: Boolean) {
        val time = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date())
        runOnUiThread {
            val row = TextView(this)
            row.text = "● $time — $text"
            row.textSize = 12f
            row.setTextColor(if (ok) green else red)
            row.setPadding(0, 4, 0, 4)
            logContainer.addView(row, 0)
            while (logContainer.childCount > 12) logContainer.removeViewAt(logContainer.childCount - 1)
        }
    }

    private fun fmtShort(ts: Long?): String {
        if (ts == null) return "—"
        return SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date(ts))
    }

    private fun fmtDateTime(ts: Long?): String {
        if (ts == null) return "—"
        return SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.getDefault()).format(Date(ts))
    }

    private fun statusColor(s: WorkerApi.Subscription): Int = when {
        s.suspensionUntil != null && s.suspensionUntil!! > System.currentTimeMillis() -> amber
        s.status == "expired" -> red
        s.status == "unlimited" -> green
        s.status == "built-in" -> Color.parseColor("#7C8CFF")
        else -> green
    }

    private fun statusLabel(s: WorkerApi.Subscription): String = when {
        s.suspensionUntil != null && s.suspensionUntil!! > System.currentTimeMillis() -> "SUSPENDED"
        s.status == "expired" -> "EXPIRED"
        s.status == "unlimited" -> "UNLIMITED"
        s.status == "built-in" -> "BUILT-IN"
        else -> "ACTIVE"
    }

    private fun remainingText(s: WorkerApi.Subscription): String = when {
        s.unlimited -> "Unlimited"
        s.remainingDays != null -> "${s.remainingDays} days left"
        else -> "—"
    }

    private fun statusDetail(s: WorkerApi.Subscription): String {
        val remaining = remainingText(s)
        val extra = if (s.suspensionUntil != null) " · suspended until ${fmtDateTime(s.suspensionUntil)}" else ""
        return "${statusLabel(s)} · $remaining$extra"
    }

    private fun renderList() {
        runOnUiThread {
            subsContainer.removeAllViews()
            if (subs.isEmpty()) {
                val p = TextView(this)
                p.text = "No subscriptions — connect to load."
                p.setTextColor(gray)
                p.textSize = 12f
                subsContainer.addView(p)
                return@runOnUiThread
            }
            for (s in subs) {
                val row = LinearLayout(this)
                row.orientation = LinearLayout.VERTICAL
                row.setPadding(14, 12, 14, 12)
                row.setBackgroundColor(Color.parseColor("#12151B"))
                row.gravity = Gravity.CENTER_VERTICAL
                val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
                lp.setMargins(0, 0, 0, 10)
                row.layoutParams = lp

                val keyView = TextView(this)
                keyView.setText(s.key)
                keyView.setTypeface(Typeface.MONOSPACE, Typeface.BOLD)
                keyView.textSize = 14f
                keyView.setTextColor(white)

                val meta = TextView(this)
                meta.setText(statusDetail(s))
                meta.textSize = 11f
                meta.setTextColor(statusColor(s))
                meta.setPadding(0, 6, 0, 0)

                row.addView(keyView)
                row.addView(meta)

                if (s.key == selectedKey) row.setBackgroundColor(Color.parseColor("#1B2330"))
                row.setOnClickListener { select(s.key) }
                subsContainer.addView(row)
            }
        }
    }

    private fun renderDetail() {
        runOnUiThread {
            val s = subs.find { it.key == selectedKey }
            if (s == null) {
                detailCard.visibility = View.GONE
                return@runOnUiThread
            }
            detailCard.visibility = View.VISIBLE
            selectedKeyText.text = s.key
            selectedKeyText.setTextColor(white)
            detailStatusText.text = statusDetail(s)
            detailStatusText.setTextColor(statusColor(s))
            val expiry = if (s.unlimited) "never" else fmtDateTime(s.expiresAt)
            detailExpiresText.text = "Expires: $expiry"

            unsuspendBtn.visibility = if (s.suspensionUntil != null) View.VISIBLE else View.GONE
            unlimitedBtn.visibility = if (s.suspensionUntil == null && !s.unlimited) View.VISIBLE else View.GONE
            limitBtn.visibility = if (s.suspensionUntil == null) View.VISIBLE else View.GONE
        }
    }

    private fun select(key: String) {
        selectedKey = key
        renderList()
        renderDetail()
        detailResult.text = ""
    }

    private fun extractSubs(body: JSONObject): List<WorkerApi.Subscription> {
        val arr = body.optJSONArray("keys") ?: return emptyList()
        val out = mutableListOf<WorkerApi.Subscription>()
        for (i in 0 until arr.length()) {
            val sub = WorkerApi.decodeSub(arr.getJSONObject(i))
            if (sub != null) out.add(sub)
        }
        return out
    }

    private fun guardThread(activity: MainActivity): Boolean {
        return !activity.isFinishing && !activity.isDestroyed
    }

    // ---------- data loads ----------

    private fun loadSubs(announce: Boolean) {
        setStatus("checking…", gray)
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminList(adminKey)
                if (r.status == 401) {
                    if (guardThread(activity)) activity.runOnUiThread {
                        adminKey = ""
                        prefs.edit().remove("adminKey").apply()
                        secretInput.text.clear()
                        setStatus("Invalid admin key", red)
                        addLog("Connect lost: invalid key", false)
                    }
                    return@Thread
                }
                val body = r.body
                if (!body.optBoolean("ok")) {
                    if (guardThread(activity)) activity.runOnUiThread {
                        setStatus("Worker error: " + body.optString("error", "unknown"), red)
                        if (announce) addLog("Load failed: " + body.optString("error", "unknown"), false)
                    }
                    return@Thread
                }
                val subsList = extractSubs(body)
                if (guardThread(activity)) activity.runOnUiThread {
                    subs = subsList
                    setStatus("Worker online — ${subs.size} subscription(s)", green)
                    renderList()
                    renderDetail()
                    if (announce) addLog("Subscriptions loaded", true)
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread { setStatus("Cannot reach the Worker", red) }
            }
        }.start()
    }

    private fun connect() {
        val key = secretInput.text.toString().trim()
        if (key.isBlank()) {
            setStatus("Enter the admin key", red)
            return
        }
        adminKey = key
        setStatus("connecting…", gray)
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminList(adminKey)
                if (r.status == 401) {
                    if (guardThread(activity)) activity.runOnUiThread {
                        prefs.edit().remove("adminKey").apply()
                        secretInput.text.clear()
                        adminKey = ""
                        setStatus("Invalid admin key", red)
                        addLog("Connect failed: invalid key", false)
                    }
                    return@Thread
                }
                val body = r.body
                if (!body.optBoolean("ok")) {
                    if (guardThread(activity)) activity.runOnUiThread {
                        setStatus("Cannot connect: " + body.optString("error", "unknown"), red)
                        addLog("Connect failed: " + body.optString("error", "unknown"), false)
                    }
                    return@Thread
                }
                val subsList = extractSubs(body)
                prefs.edit().putString("adminKey", adminKey).apply()
                if (guardThread(activity)) activity.runOnUiThread {
                    subs = subsList
                    setStatus("Worker online — ${subs.size} subscription(s)", green)
                    renderList()
                    renderDetail()
                    addLog("Connected", true)
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread { setStatus("Cannot reach the Worker", red) }
            }
        }.start()
    }

    private fun disconnect() {
        adminKey = ""
        prefs.edit().remove("adminKey").apply()
        secretInput.text.clear()
        subs = emptyList()
        selectedKey = null
        renderList()
        renderDetail()
        setStatus("Disconnected", gray)
        addLog("Disconnected", false)
    }

    // ---------- actions ----------

    private fun createLicense() {
        val mode = modeSpinner.selectedItemPosition
        val key = newKeyInput.text.toString().trim()
        val body = JSONObject()
        body.put("plan", "pro")
        if (key.isNotBlank()) body.put("key", key)
        if (mode == 0) body.put("months", months[monthsSpinner.selectedItemPosition])
        else if (mode == 1) {
            val d = daysInput.text.toString().toIntOrNull()
            if (d == null || d < 1) {
                createResult.text = "Enter days (1–3650)"
                createResult.setTextColor(red)
                return
            }
            body.put("days", d)
        } else if (mode == 2) body.put("unlimited", true)

        createResult.text = "creating…"
        createResult.setTextColor(gray)
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminPost("/admin/keys", body, adminKey)
                if (guardThread(activity)) activity.runOnUiThread {
                    val ok = r.body.optBoolean("ok")
                    val newKey = r.body.optJSONObject("license")?.optString("key")
                    if (ok) {
                        createResult.text = "Created $newKey ✓"
                        createResult.setTextColor(green)
                        newKeyInput.text.clear()
                        addLog("Created $newKey", true)
                        loadSubs(false)
                    } else {
                        createResult.text = r.body.optString("error", "Create failed")
                        createResult.setTextColor(red)
                        addLog("Create failed: " + r.body.optString("error", "unknown"), false)
                    }
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread {
                    createResult.text = "Network error"
                    createResult.setTextColor(red)
                }
            }
        }.start()
    }

    private fun extendSub() {
        val key = selectedKey ?: return
        val days = extDaysInput.text.toString().toIntOrNull()
        val body = JSONObject()
        if (days != null && days >= 1) body.put("days", days)
        else body.put("months", months[extMonthsSpinner.selectedItemPosition])
        detailResult.text = "extending…"
        detailResult.setTextColor(gray)
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminPost("/admin/keys/${WorkerApi.encodeKey(key)}/extend", body, adminKey)
                if (guardThread(activity)) activity.runOnUiThread {
                    if (r.body.optBoolean("ok")) {
                        detailResult.text = "Extended ✓"
                        detailResult.setTextColor(green)
                        addLog("Extended $key", true)
                        loadSubs(false)
                    } else {
                        detailResult.text = r.body.optString("error", "Failed")
                        detailResult.setTextColor(red)
                        addLog("Extend failed: " + r.body.optString("error", "unknown"), false)
                    }
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread { detailResult.text = "Network error" }
            }
        }.start()
    }

    private fun suspendSub() {
        val key = selectedKey ?: return
        val days = suspDaysInput.text.toString().toIntOrNull()
        if (days == null || days < 1) {
            detailResult.text = "Enter suspension days (1+)"
            detailResult.setTextColor(red)
            return
        }
        val body = JSONObject()
        body.put("days", days)
        body.put("subtractDays", suspSubtract.isChecked)
        detailResult.text = "suspending…"
        detailResult.setTextColor(gray)
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminPost("/admin/keys/${WorkerApi.encodeKey(key)}/suspend", body, adminKey)
                if (guardThread(activity)) activity.runOnUiThread {
                    if (r.body.optBoolean("ok")) {
                        detailResult.text = "Suspended ✓"
                        detailResult.setTextColor(green)
                        addLog("Suspended $key", true)
                        loadSubs(false)
                    } else {
                        detailResult.text = r.body.optString("error", "Failed")
                        detailResult.setTextColor(red)
                        addLog("Suspend failed: " + r.body.optString("error", "unknown"), false)
                    }
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread { detailResult.text = "Network error" }
            }
        }.start()
    }

    private fun unsuspendSub() {
        val key = selectedKey ?: return
        detailResult.text = "resuming…"
        detailResult.setTextColor(gray)
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminPost("/admin/keys/${WorkerApi.encodeKey(key)}/unsuspend", JSONObject(), adminKey)
                if (guardThread(activity)) activity.runOnUiThread {
                    if (r.body.optBoolean("ok")) {
                        detailResult.text = "Unsuspended ✓"
                        detailResult.setTextColor(green)
                        addLog("Unsuspended $key", true)
                        loadSubs(false)
                    } else {
                        detailResult.text = r.body.optString("error", "Failed")
                        detailResult.setTextColor(red)
                    }
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread { detailResult.text = "Network error" }
            }
        }.start()
    }

    private fun makeUnlimited() {
        val key = selectedKey ?: return
        detailResult.text = "updating…"
        detailResult.setTextColor(gray)
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminPost("/admin/keys/${WorkerApi.encodeKey(key)}/unlimited", JSONObject(), adminKey)
                if (guardThread(activity)) activity.runOnUiThread {
                    if (r.body.optBoolean("ok")) {
                        detailResult.text = "Now unlimited ✓"
                        detailResult.setTextColor(green)
                        addLog("Unlimited: $key", true)
                        loadSubs(false)
                    } else {
                        detailResult.text = r.body.optString("error", "Failed")
                        detailResult.setTextColor(red)
                    }
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread { detailResult.text = "Network error" }
            }
        }.start()
    }

    private fun limitSub() {
        val key = selectedKey ?: return
        val days = limDaysInput.text.toString().toIntOrNull()
        val body = JSONObject()
        if (days != null && days >= 1) body.put("days", days)
        else body.put("months", months[limMonthsSpinner.selectedItemPosition])
        detailResult.text = "updating…"
        detailResult.setTextColor(gray)
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminPost("/admin/keys/${WorkerApi.encodeKey(key)}/limit", body, adminKey)
                if (guardThread(activity)) activity.runOnUiThread {
                    if (r.body.optBoolean("ok")) {
                        detailResult.text = "Limited ✓"
                        detailResult.setTextColor(green)
                        addLog("Limited: $key", true)
                        loadSubs(false)
                    } else {
                        detailResult.text = r.body.optString("error", "Failed")
                        detailResult.setTextColor(red)
                    }
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread { detailResult.text = "Network error" }
            }
        }.start()
    }

    private fun confirmDelete() {
        val key = selectedKey ?: return
        AlertDialog.Builder(this)
            .setTitle("Delete license")
            .setMessage("Delete $key? This cannot be undone.")
            .setPositiveButton("Delete") { _, _ -> deleteSub(key) }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun deleteSub(key: String) {
        val activity = this
        Thread {
            try {
                val r = WorkerApi.adminDelete("/admin/keys/${WorkerApi.encodeKey(key)}", adminKey)
                if (guardThread(activity)) activity.runOnUiThread {
                    if (r.body.optBoolean("ok")) {
                        addLog("Deleted $key", true)
                        selectedKey = null
                        detailResult.text = "Deleted ✓"
                        detailResult.setTextColor(green)
                        loadSubs(false)
                    } else {
                        detailResult.text = r.body.optString("error", "Failed")
                        detailResult.setTextColor(red)
                        addLog("Delete failed: " + r.body.optString("error", "unknown"), false)
                    }
                }
            } catch (e: Exception) {
                if (guardThread(activity)) activity.runOnUiThread { detailResult.text = "Network error" }
            }
        }.start()
    }
}

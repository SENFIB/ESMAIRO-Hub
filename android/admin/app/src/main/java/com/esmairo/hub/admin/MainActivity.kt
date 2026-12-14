package com.esmairo.hub.admin

import android.graphics.Color
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** ESMIRO Hub Admin (Android) — Worker status + license key validation + log. */
class MainActivity : AppCompatActivity() {

    private lateinit var statusText: TextView
    private lateinit var keyInput: EditText
    private lateinit var resultText: TextView
    private lateinit var logContainer: LinearLayout

    private val green = Color.parseColor("#4CAF50")
    private val red = Color.parseColor("#E53935")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        statusText = findViewById(R.id.statusText)
        keyInput = findViewById(R.id.keyInput)
        resultText = findViewById(R.id.resultText)
        logContainer = findViewById(R.id.logContainer)

        findViewById<Button>(R.id.refreshBtn).setOnClickListener { refreshStatus() }
        findViewById<Button>(R.id.validateBtn).setOnClickListener { validate() }
        findViewById<Button>(R.id.demoBtn).setOnClickListener {
            keyInput.setText("ESMAIRO-DEMO-0000-0000-0000")
        }

        refreshStatus()
    }

    private fun refreshStatus() {
        statusText.text = "checking…"
        Thread {
            val ok = WorkerApi.health()
            runOnUiThread {
                if (ok) {
                    statusText.text = "● Worker online"
                    statusText.setTextColor(green)
                    addLog("Worker online", true)
                } else {
                    statusText.text = "● Worker offline / error"
                    statusText.setTextColor(red)
                    addLog("Worker offline / error", false)
                }
            }
        }.start()
    }

    private fun validate() {
        val key = keyInput.text.toString().trim()
        if (key.isEmpty()) {
            resultText.text = "Enter a key first."
            return
        }
        resultText.text = "validating…"
        Thread {
            val res = WorkerApi.checkKey(key)
            runOnUiThread {
                if (res.ok) {
                    resultText.text = "Valid ✓ — plan: " + (res.plan ?: "pro") + ", expires: " + (res.expires ?: "never")
                    resultText.setTextColor(green)
                    addLog("Valid: $key", true)
                } else {
                    resultText.text = "Invalid ✗ — " + (res.error ?: "rejected")
                    resultText.setTextColor(red)
                    addLog("Invalid: $key", false)
                }
            }
        }.start()
    }

    private fun addLog(text: String, ok: Boolean) {
        val row = TextView(this)
        val time = SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(Date())
        row.text = "● $time — $text"
        row.setTextColor(if (ok) green else red)
        row.textSize = 12f
        row.setPadding(0, 4, 0, 4)
        logContainer.addView(row, 0)
        while (logContainer.childCount > 20) {
            logContainer.removeViewAt(logContainer.childCount - 1)
        }
    }
}

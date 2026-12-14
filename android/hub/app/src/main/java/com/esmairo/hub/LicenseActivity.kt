package com.esmairo.hub

import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

/** License gate — same flow as the desktop license window. */
class LicenseActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_license)

        val input = findViewById<EditText>(R.id.keyInput)
        val status = findViewById<TextView>(R.id.statusText)
        val btn = findViewById<Button>(R.id.activateBtn)

        LicenseStore.loadKey(this)?.let { input.setText(it) }

        btn.setOnClickListener {
            val key = input.text.toString().trim()
            if (key.isEmpty()) {
                status.text = "Please enter a license key."
                return@setOnClickListener
            }
            status.text = "Checking…"
            btn.isEnabled = false
            Thread {
                val res = WorkerApi.checkKey(key)
                runOnUiThread {
                    btn.isEnabled = true
                    if (res.ok) {
                        LicenseStore.save(this, key)
                        startActivity(Intent(this, MainActivity::class.java))
                        finish()
                    } else {
                        status.text = if (res.networkError) {
                            "Cannot reach the license server (offline?). Check your connection and try again."
                        } else {
                            res.error ?: "Invalid license key."
                        }
                    }
                }
            }.start()
        }
    }
}

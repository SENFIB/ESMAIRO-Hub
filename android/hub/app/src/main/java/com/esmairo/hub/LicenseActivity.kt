package com.esmairo.hub

import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

/** Activates a real user license key to unlock Tools and remove the 5-app Free mode cap. */
class LicenseActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_license)

        val input = findViewById<EditText>(R.id.keyInput)
        val status = findViewById<TextView>(R.id.statusText)
        val activateBtn = findViewById<Button>(R.id.activateBtn)
        val freeBtn = findViewById<Button>(R.id.continueFreeBtn)
        val subtitle = findViewById<TextView>(R.id.licenseSubtitle)

        val lang = LicenseStore.loadLang(this)
        when (lang) {
            "fa" -> {
                subtitle.text = "فعال‌سازی لایسنس — باز کردن بخش ابزار و برنامه‌های نامحدود"
                activateBtn.text = "فعال‌سازی لایسنس"
                freeBtn.text = "ادامه در حالت محدود (رایگان)"
            }
            "ar" -> {
                subtitle.text = "تفعيل الترخيص — فتح الأدوات والتطبيقات غير المحدودة"
                activateBtn.text = "تفعيل الترخيص"
                freeBtn.text = "المتابعة في الوضع المحدود"
            }
        }

        LicenseStore.loadKey(this)?.let { input.setText(it) }

        freeBtn.setOnClickListener { finish() }

        activateBtn.setOnClickListener {
            val key = LicenseStore.normalizeKey(input.text.toString())
            if (key.isEmpty()) {
                status.text = if (lang == "fa") "کلید لایسنس را وارد کنید." else if (lang == "ar") "أدخل مفتاح الترخيص." else "Please enter a license key."
                return@setOnClickListener
            }
            if (LicenseStore.isDemoKey(key)) {
                status.text = when (lang) {
                    "fa" -> "کلید دمو برنامه را در حالت محدود نگه می‌دارد. کلید لایسنس واقعی را وارد کنید."
                    "ar" -> "المفتاح التجريبي يبقي التطبيق في الوضع المحدود. أدخل مفتاح ترخيص حقيقي."
                    else -> "Demo key keeps Free (limited) mode. Enter a real license key from ESMAIRO Hub Admin."
                }
                return@setOnClickListener
            }
            status.text = if (lang == "fa") "در حال بررسی…" else if (lang == "ar") "جارٍ التحقق…" else "Checking…"
            activateBtn.isEnabled = false
            Thread {
                val res = WorkerApi.checkKey(key)
                runOnUiThread {
                    activateBtn.isEnabled = true
                    if (res.ok) {
                        LicenseStore.save(this, key, res.plan, res.expires)
                        setResult(RESULT_OK)
                        finish()
                    } else {
                        status.text = if (res.networkError) {
                            if (lang == "fa") "اتصال به سرور برقرار نشد." else "Cannot reach the license server (offline?)."
                        } else {
                            res.error ?: "Invalid or expired license key."
                        }
                    }
                }
            }.start()
        }
    }
}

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

        fun attemptActivate(reclaim: Boolean) {
            val key = LicenseStore.normalizeKey(input.text.toString())
            if (key.isEmpty()) {
                status.text = if (lang == "fa") "کلید لایسنس را وارد کنید." else if (lang == "ar") "أدخل مفتاح الترخيص." else "Please enter a license key."
                return
            }
            status.text = if (lang == "fa") "در حال بررسی…" else if (lang == "ar") "جارٍ التحقق…" else "Checking…"
            activateBtn.isEnabled = false
            Thread {
                val res = WorkerApi.checkKey(key, LicenseStore.getDeviceId(this), LicenseStore.getLegacyDeviceId(this), reclaim)
                runOnUiThread {
                    activateBtn.isEnabled = true
                    if (res.ok) {
                        LicenseStore.clearLegacyDeviceId(this)
                        LicenseStore.save(this, key, res.plan, res.expires, res.offlineDays)
                        setResult(RESULT_OK)
                        finish()
                    } else if (res.canReclaim && !reclaim) {
                        val title = if (lang == "fa") "انتقال لایسنس به این گوشی" else if (lang == "ar") "نقل الترخيص إلى هذا الهاتف" else "Transfer license to this phone"
                        val btnTxt = if (lang == "fa") "انتقال و فعال‌سازی" else if (lang == "ar") "نقل وتفعيل" else "Transfer & Activate"
                        val cancelTxt = if (lang == "fa") "انصراف" else if (lang == "ar") "إلغاء" else "Cancel"
                        android.app.AlertDialog.Builder(this)
                            .setTitle(title)
                            .setMessage(res.error ?: title)
                            .setNegativeButton(cancelTxt, null)
                            .setPositiveButton(btnTxt) { _, _ -> attemptActivate(true) }
                            .show()
                        status.text = res.error ?: title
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

        activateBtn.setOnClickListener { attemptActivate(false) }
    }
}

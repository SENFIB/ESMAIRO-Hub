package com.esmairo.hub

import android.Manifest
import android.app.AlarmManager
import android.net.Uri
import android.app.AlertDialog
import android.app.TimePickerDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.ScrollView
import android.widget.Switch
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.WindowInsetsControllerCompat
import android.webkit.MimeTypeMap
import java.io.File

/**
 * Native Download Manager + Scheduled Window (Start/End time, Wi-Fi vs SIM1/SIM2 preference).
 * Clearly discloses Android 10+ OS security restrictions (apps cannot silently flip radios or SIM data).
 */
class DownloadManagerActivity : AppCompatActivity() {

    private lateinit var jobsBox: LinearLayout
    private lateinit var schedSwitch: Switch
    private lateinit var startBtn: Button
    private lateinit var endBtn: Button
    private lateinit var autoPauseSwitch: Switch
    private lateinit var netGroup: RadioGroup
    private lateinit var simGroup: RadioGroup
    private var cfg = DownloadScheduler.Config()

    private fun lang() = LicenseStore.loadLang(this)
    private fun L(en: String, fa: String, ar: String) = when (lang()) { "fa" -> fa; "ar" -> ar; else -> en }
    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()
    private val isDark: Boolean get() = getSharedPreferences("hub_appearance", MODE_PRIVATE).getBoolean("dark", true)
    private fun textColor() = Color.parseColor(if (isDark) "#F1F5F9" else "#182C40")
    private fun mutedColor() = Color.parseColor(if (isDark) "#94A3B8" else "#536A7D")
    private fun surfaceColor() = Color.parseColor(if (isDark) "#111B33" else "#FFFFFF")
    private fun borderColor() = Color.parseColor(if (isDark) "#1F3358" else "#D9E5EF")
    private fun polish(view: View) {
        if (view is Button) {
            view.isAllCaps = false
            view.minWidth = 0
            view.minimumWidth = 0
            view.minHeight = dp(44)
            view.setTextColor(textColor())
            view.setPadding(dp(12), dp(5), dp(12), dp(5))
            view.background = GradientDrawable().apply {
                setColor(Color.parseColor(if (isDark) "#1B3154" else "#EAF2F9"))
                cornerRadius = dp(12).toFloat()
                setStroke(dp(1), borderColor())
            }
        }
        if (view is ViewGroup) for (i in 0 until view.childCount) polish(view.getChildAt(i))
    }
    private fun fmtTime(h: Int, m: Int) = String.format("%02d:%02d", h, m)
    private fun fmtBytes(n: Long): String {
        if (n < 1024) return "$n B"
        val u = arrayOf("KB", "MB", "GB", "TB")
        var v = n / 1024.0; var i = 0
        while (v >= 1024 && i < u.lastIndex) { v /= 1024; i++ }
        return String.format("%.1f %s", v, u[i])
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 101)
        }
        cfg = DownloadScheduler.loadCfg(this)
        val windowColor = Color.parseColor(if (isDark) "#0B1120" else "#F2F7FB")
        window.statusBarColor = windowColor
        window.navigationBarColor = windowColor
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = !isDark
            isAppearanceLightNavigationBars = !isDark
        }
        window.decorView.layoutDirection = if (lang() == "en") View.LAYOUT_DIRECTION_LTR else View.LAYOUT_DIRECTION_RTL

        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor(if (isDark) "#0B1120" else "#F2F7FB"))
            setPadding(dp(14), dp(14), dp(14), dp(24))
        }

        // Top bar
        val head = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
        val backBtn = Button(this).apply {
            text = if (lang() == "en") "← Back" else "→ بازگشت"
            setOnClickListener { finish() }
        }
        val title = TextView(this).apply {
            text = L("Downloads & Scheduler", "دانلود منیجر و زمان‌بندی", "التنزيلات والجدولة")
            textSize = 19f
            setTextColor(textColor())
            setPadding(dp(10), 0, dp(10), 0)
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        val addBtn = Button(this).apply {
            text = "+ " + L("Add URL", "افزودن لینک", "إضافة رابط")
            setBackgroundColor(Color.parseColor("#2563EB"))
            setTextColor(textColor())
            setOnClickListener { showAddDialog() }
        }
        head.addView(backBtn); head.addView(title); head.addView(addBtn)
        root.addView(head)

        // Schedule window card
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(14), dp(14), dp(14), dp(14))
            background = GradientDrawable().apply {
                setColor(surfaceColor())
                cornerRadius = dp(14).toFloat()
                setStroke(dp(1), borderColor())
            }
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
                topMargin = dp(12)
            }
        }
        val sTitle = TextView(this).apply {
            text = L("Night / Window Schedule", "زمان‌بندی خودکار دانلود (مثلاً ۲ شب تا ۷ صبح)", "جدولة التنزيل التلقائي")
            textSize = 15f; setTextColor(Color.parseColor(if (isDark) "#38BDF8" else "#1D6F9A"))
        }
        schedSwitch = Switch(this).apply {
            text = L("Enable schedule window", "فعال‌سازی زمان‌بندی", "تفعيل الجدولة")
            setTextColor(textColor())
            isChecked = cfg.schedOn
            setOnCheckedChangeListener { _, checked ->
                cfg = cfg.copy(schedOn = checked); DownloadScheduler.saveCfg(this@DownloadManagerActivity, cfg)
                if (checked && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !(getSystemService(ALARM_SERVICE) as AlarmManager).canScheduleExactAlarms()) {
                    AlertDialog.Builder(this@DownloadManagerActivity)
                        .setMessage(L("Allow exact alarms for more reliable scheduling. Android battery restrictions can still delay downloads.", "برای زمان‌بندی دقیق‌تر، دسترسی هشدار دقیق را فعال کنید. محدودیت باتری اندروید همچنان ممکن است باعث تأخیر شود.", "اسمح بالتنبيهات الدقيقة لتحسين الجدولة."))
                        .setPositiveButton(android.R.string.ok) { _, _ ->
                            try { startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName"))) } catch (_: Exception) { }
                        }.setNegativeButton(android.R.string.cancel, null).show()
                }
            }
        }
        val timeRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setPadding(0, dp(6), 0, dp(6)) }
        startBtn = Button(this).apply {
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(6) }
            text = L("Start", "شروع", "البدء") + ": " + fmtTime(cfg.startHour, cfg.startMin)
            setOnClickListener {
                TimePickerDialog(this@DownloadManagerActivity, { _, hh, mm ->
                    cfg = cfg.copy(startHour = hh, startMin = mm)
                    text = L("Start", "شروع", "البدء") + ": " + fmtTime(hh, mm)
                    DownloadScheduler.saveCfg(this@DownloadManagerActivity, cfg)
                }, cfg.startHour, cfg.startMin, true).show()
            }
        }
        endBtn = Button(this).apply {
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            text = L("End", "پایان", "الانتهاء") + ": " + fmtTime(cfg.endHour, cfg.endMin)
            setOnClickListener {
                TimePickerDialog(this@DownloadManagerActivity, { _, hh, mm ->
                    cfg = cfg.copy(endHour = hh, endMin = mm)
                    text = L("End", "پایان", "الانتهاء") + ": " + fmtTime(hh, mm)
                    DownloadScheduler.saveCfg(this@DownloadManagerActivity, cfg)
                }, cfg.endHour, cfg.endMin, true).show()
            }
        }
        timeRow.addView(startBtn); timeRow.addView(endBtn)

        val netLbl = TextView(this).apply {
            text = L("Preferred Network", "نوع اینترنت موردنظر", "الشبكة المفضلة")
            setTextColor(mutedColor()); textSize = 13f
        }
        netGroup = RadioGroup(this).apply { orientation = RadioGroup.HORIZONTAL }
        val rAny = RadioButton(this).apply { id = 1; text = L("Any", "هر دو", "أي شبكة"); setTextColor(textColor()); isChecked = cfg.netMode == "any" }
        val rWifi = RadioButton(this).apply { id = 2; text = L("Wi-Fi", "وای‌فای", "واي فاي"); setTextColor(textColor()); isChecked = cfg.netMode == "wifi" }
        val rCell = RadioButton(this).apply { id = 3; text = L("Mobile Data", "دیتای سیم‌کارت", "بيانات الجوال"); setTextColor(textColor()); isChecked = cfg.netMode == "mobile" }
        netGroup.addView(rAny); netGroup.addView(rWifi); netGroup.addView(rCell)

        val simLbl = TextView(this).apply {
            text = L("SIM Card Slot (for Mobile Data)", "انتخاب سیم‌کارت (برای دیتای موبایل)", "شريحة البيانات")
            setTextColor(mutedColor()); textSize = 13f; setPadding(0, dp(6), 0, 0)
        }
        simGroup = RadioGroup(this).apply { orientation = RadioGroup.HORIZONTAL }
        val sAuto = RadioButton(this).apply { id = 10; text = L("Auto", "خودکار", "تلقائي"); setTextColor(textColor()); isChecked = cfg.simSlot == 0 }
        val s1 = RadioButton(this).apply { id = 11; text = DownloadScheduler.getSimLabel(this@DownloadManagerActivity, 1); setTextColor(textColor()); isChecked = cfg.simSlot == 1 }
        val s2 = RadioButton(this).apply { id = 12; text = DownloadScheduler.getSimLabel(this@DownloadManagerActivity, 2); setTextColor(textColor()); isChecked = cfg.simSlot == 2 }
        simGroup.addView(sAuto); simGroup.addView(s1); simGroup.addView(s2)

        netGroup.setOnCheckedChangeListener { _, id ->
            val mode = when (id) { 2 -> "wifi"; 3 -> "mobile"; else -> "any" }
            cfg = cfg.copy(netMode = mode)
            if (mode == "mobile" && ContextCompat.checkSelfPermission(this, Manifest.permission.READ_PHONE_STATE) != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.READ_PHONE_STATE), 102)
            }
            DownloadScheduler.saveCfg(this, cfg)
        }
        simGroup.setOnCheckedChangeListener { _, id ->
            val slot = when (id) { 11 -> 1; 12 -> 2; else -> 0 }
            cfg = cfg.copy(simSlot = slot)
            DownloadScheduler.saveCfg(this, cfg)
        }

        autoPauseSwitch = Switch(this).apply {
            text = L("Auto-pause at end time", "توقف خودکار در ساعت پایان", "إيقاف تلقائي عند الانتهاء")
            setTextColor(textColor())
            isChecked = cfg.autoPause
            setOnCheckedChangeListener { _, checked -> cfg = cfg.copy(autoPause = checked); DownloadScheduler.saveCfg(this@DownloadManagerActivity, cfg) }
        }

        val note = TextView(this).apply {
            text = L(
                "Note: Android 10+ security policies block third-party apps from silently turning Wi-Fi/Mobile Data on or switching the active data SIM. When the schedule starts, ESMAIRO Hub begins downloading automatically if the chosen network is on, or sends an instant notification with a 1-tap Settings shortcut if it is off.",
                "توجه: در اندروید ۱۰ به بالا، سیستم‌عامل اجازه روشن کردن مخفیانهٔ وای‌فای/دیتا یا تغییر سیم‌کارت دیتا را به برنامه‌ها نمی‌دهد. سر ساعت تنظیم‌شده اگر اینترنت انتخاب‌شده روشن باشد دانلود خودکار شروع می‌شود، و اگر خاموش باشد اعلان فوری همراه با میانبر یک‌لمسی برای روشن کردن ارسال می‌گردد.",
                "ملاحظة: يمنع أندرويد 10+ التطبيقات من تشغيل Wi-Fi أو تبديل شريحة البيانات تلقائياً في الخلفية. عند بدء الجدول، يبدأ التنزيل تلقائياً إذا كانت الشبكة المطلوبة مفعلة، وإلا يرسل إشعاراً فورياً مع اختصار سريع."
            )
            textSize = 11.5f; setTextColor(mutedColor()); setPadding(0, dp(6), 0, dp(6))
        }

        val panelRow = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        panelRow.addView(Button(this).apply {
            text = L("Open Wi-Fi Panel", "باز کردن وای‌فای", "لوحة Wi-Fi")
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply { marginEnd = dp(6) }
            setOnClickListener {
                val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) Intent(Settings.Panel.ACTION_WIFI) else Intent(Settings.ACTION_WIFI_SETTINGS)
                try { startActivity(intent) } catch (_: Exception) {}
            }
        })
        panelRow.addView(Button(this).apply {
            text = L("SIM / Internet Panel", "پنل اینترنت / سیم‌کارت", "لوحة الإنترنت / SIM")
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            setOnClickListener {
                val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY) else Intent(Settings.ACTION_WIRELESS_SETTINGS)
                try { startActivity(intent) } catch (_: Exception) {}
            }
        })

        card.addView(sTitle); card.addView(schedSwitch); card.addView(timeRow)
        card.addView(netLbl); card.addView(netGroup); card.addView(simLbl); card.addView(simGroup)
        card.addView(autoPauseSwitch); card.addView(note); card.addView(panelRow)
        // Keep scheduling available without pushing the download queue off screen.
        card.visibility = View.GONE
        val scheduleButton = Button(this).apply {
            text = "⚙ " + L("Schedule & network", "زمان‌بندی و شبکه", "الجدولة والشبكة")
            setOnClickListener { card.visibility = if (card.visibility == View.VISIBLE) View.GONE else View.VISIBLE }
        }
        root.addView(scheduleButton)
        root.addView(card)

        val actRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(12), 0, dp(6))
        }
        actRow.addView(Button(this).apply {
            text = "▶ " + L("Start All", "شروع همه", "بدء الكل")
            setOnClickListener { DownloadScheduler.startMatchingDownloads(this@DownloadManagerActivity, ignoreWindow = true) }
        })
        actRow.addView(Button(this).apply {
            text = "⏸ " + L("Pause All", "توقف همه", "إيقاف الكل")
            setOnClickListener { DownloadScheduler.pauseAll(this@DownloadManagerActivity) }
        })
        root.addView(actRow)

        val queueTitle = TextView(this).apply {
            text = L("Download queue", "صف دانلودها", "قائمة التنزيلات")
            textSize = 18f
            setTextColor(textColor())
            setPadding(dp(2), dp(14), dp(2), dp(10))
        }
        root.addView(queueTitle)
        jobsBox = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        root.addView(jobsBox)

        polish(root)
        setContentView(ScrollView(this).apply { addView(root) })
        DownloadScheduler.onUpdate = { runOnUiThread { renderJobs() } }
        renderJobs()
        intent.getStringExtra("url")?.takeIf { it.isNotBlank() }?.let { showAddDialog(it) }
    }

    override fun onResume() {
        super.onResume()
        if (cfg.schedOn) DownloadScheduler.saveCfg(this, cfg)
    }

    override fun onDestroy() {
        DownloadScheduler.onUpdate = null
        super.onDestroy()
    }

    private fun showAddDialog(initialUrl: String = "") {
        val inp = EditText(this).apply {
            hint = "https://example.com/file.zip\n(one URL per line)"
            minLines = 3
            setText(initialUrl)
        }
        AlertDialog.Builder(this)
            .setTitle(L("Add download URLs", "افزودن لینک دانلود", "إضافة روابط"))
            .setView(inp)
            .setPositiveButton(L("Start Now", "شروع فوری", "بدء الآن")) { _, _ ->
                var ok = 0
                inp.text.toString().lines().forEach { if (DownloadScheduler.addJob(this, it, true)) ok++ }
                Toast.makeText(this, "+$ok", Toast.LENGTH_SHORT).show()
            }
            .setNeutralButton(L("Queue for Schedule", "ذخیره برای زمان‌بندی", "للجدولة")) { _, _ ->
                var ok = 0
                inp.text.toString().lines().forEach { if (DownloadScheduler.addJob(this, it, false)) ok++ }
                Toast.makeText(this, "+$ok", Toast.LENGTH_SHORT).show()
            }
            .setNegativeButton(android.R.string.cancel, null)
            .show()
    }

    private fun renderJobs() {
        jobsBox.removeAllViews()
        val list = DownloadScheduler.loadJobs(this)
        if (list.isEmpty()) {
            jobsBox.addView(TextView(this).apply {
                text = L("No downloads yet. Tap + Add URL.", "هنوز دانلودی اضافه نشده است.", "لا توجد تنزيلات بعد.")
                setTextColor(mutedColor())
                gravity = Gravity.CENTER
                setPadding(dp(16), dp(24), dp(16), dp(24))
            })
            return
        }
        for (j in list) {
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(12), dp(10), dp(12), dp(10))
                background = GradientDrawable().apply {
                    setColor(surfaceColor())
                    cornerRadius = dp(12).toFloat()
                    setStroke(dp(1), borderColor())
                }
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
                    topMargin = dp(8)
                }
            }
            row.addView(TextView(this).apply { text = j.name; setTextColor(textColor()); textSize = 13.5f; maxLines = 1 })
            val pct = if (j.total > 0) ((j.got * 100) / j.total).toInt().coerceIn(0, 100) else if (j.status == "done") 100 else 0
            row.addView(ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100; progress = pct })
            val meta = "${fmtBytes(j.got)} / ${if (j.total > 0) fmtBytes(j.total) else "?"} · $pct% · ${j.status}" +
                (if (j.speedBps > 0) " · ${fmtBytes(j.speedBps)}/s" else "") +
                (if (j.error.isNotBlank()) " · ${j.error}" else "")
            row.addView(TextView(this).apply { text = meta; setTextColor(mutedColor()); textSize = 11.5f })
            val btns = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
            if (j.status == "downloading" || j.status == "queued") {
                btns.addView(Button(this).apply { text = "⏸"; setOnClickListener { DownloadScheduler.pauseJob(this@DownloadManagerActivity, j.id) } })
            } else if (j.status != "done") {
                btns.addView(Button(this).apply { text = "▶"; setOnClickListener { DownloadScheduler.resumeJob(this@DownloadManagerActivity, j.id) } })
            }
            if (j.status == "done") btns.addView(Button(this).apply {
                text = "📂"
                setOnClickListener {
                    try {
                        val file = File(j.filePath)
                        val uri = FileProvider.getUriForFile(this@DownloadManagerActivity, "$packageName.downloads", file)
                        val mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(file.extension.lowercase()) ?: "application/octet-stream"
                        startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                    } catch (_: Exception) { Toast.makeText(this@DownloadManagerActivity, L("Cannot open file", "فایل باز نشد", "تعذر فتح الملف"), Toast.LENGTH_SHORT).show() }
                }
            })
            btns.addView(Button(this).apply {
                text = L("Delete", "حذف", "حذف")
                contentDescription = L("Delete download", "حذف دانلود", "حذف التنزيل")
                setOnClickListener {
                    AlertDialog.Builder(this@DownloadManagerActivity)
                        .setTitle(L("Delete download?", "حذف دانلود؟", "حذف التنزيل؟"))
                        .setMessage(L("The downloaded file will also be deleted.", "فایل دانلودشده نیز حذف می‌شود.", "سيتم حذف الملف الذي تم تنزيله أيضاً."))
                        .setNegativeButton(L("Cancel", "انصراف", "إلغاء"), null)
                        .setPositiveButton(L("Delete", "حذف", "حذف")) { _, _ -> DownloadScheduler.deleteJob(this@DownloadManagerActivity, j.id, removeFile = true) }
                        .show()
                }
            })
            row.addView(btns)
            polish(row)
            jobsBox.addView(row)
        }
    }
}

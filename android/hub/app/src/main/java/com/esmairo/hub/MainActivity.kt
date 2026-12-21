package com.esmairo.hub

import android.app.ActivityManager
import android.app.AlertDialog
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.StatFs
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.GridLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * ESMAIRO Hub (Android) — strictly 3 tabs: Home, Tools, Settings.
 * Unlicensed users run in Free (limited) mode:
 *   - Home: up to 5 user-added apps.
 *   - Tools: completely locked (Weather, Market, Popular Apps, Shortcuts, Device Info, All Apps).
 *   - Settings: license activation, language (EN/FA/AR), app info.
 * Activating a real license key from ESMAIRO Hub Admin unlocks Tools and unlimited apps.
 */
class MainActivity : AppCompatActivity() {

    private data class PopApp(val name: String, val pkg: String, val url: String, val color: Int, val letter: String)

    private val popular = listOf(
        PopApp("Telegram", "org.telegram.messenger", "https://web.telegram.org", Color.parseColor("#27A7E7"), "T"),
        PopApp("Instagram", "com.instagram.android", "https://www.instagram.com", Color.parseColor("#E1306C"), "I"),
        PopApp("Spotify", "com.spotify.music", "https://open.spotify.com", Color.parseColor("#1DB954"), "S"),
        PopApp("Discord", "com.discord", "https://discord.com/app", Color.parseColor("#5865F2"), "D"),
        PopApp("WhatsApp", "com.whatsapp", "https://web.whatsapp.com", Color.parseColor("#25D366"), "W"),
        PopApp("YouTube", "com.google.android.youtube", "https://www.youtube.com", Color.parseColor("#FF0000"), "Y"),
        PopApp("Chrome", "com.android.chrome", "https://www.google.com/chrome", Color.parseColor("#4285F4"), "C"),
        PopApp("Gmail", "com.google.android.gm", "https://mail.google.com", Color.parseColor("#EA4335"), "G"),
        PopApp("Maps", "com.google.android.apps.maps", "https://maps.google.com", Color.parseColor("#34A853"), "M"),
        PopApp("X", "com.twitter.android", "https://x.com", Color.parseColor("#000000"), "X"),
        PopApp("Facebook", "com.facebook.katana", "https://www.facebook.com", Color.parseColor("#1877F2"), "F"),
        PopApp("Netflix", "com.netflix.mediaclient", "https://www.netflix.com", Color.parseColor("#E50914"), "N")
    )

    private var currentTab = "home"
    private var toolsBuilt = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        findViewById<Button>(R.id.tabHome).setOnClickListener { switchTab("home") }
        findViewById<Button>(R.id.tabTools).setOnClickListener { switchTab("tools") }
        findViewById<Button>(R.id.tabSettings).setOnClickListener { switchTab("settings") }

        findViewById<View>(R.id.headerLicBadge).setOnClickListener {
            if (LicenseStore.isRealLicensed(this)) switchTab("settings") else openLicenseScreen()
        }
        findViewById<Button>(R.id.homeActivateBtn).setOnClickListener { openLicenseScreen() }
        findViewById<Button>(R.id.toolsActivateBtn).setOnClickListener { openLicenseScreen() }
        findViewById<Button>(R.id.setActivateBtn).setOnClickListener { openLicenseScreen() }
        findViewById<Button>(R.id.btnAddApp).setOnClickListener { showAddAppPicker() }

        findViewById<Button>(R.id.setRefreshBtn).setOnClickListener { verifyLicenseOnline(showFeedback = true) }
        findViewById<Button>(R.id.setRemoveBtn).setOnClickListener {
            val curKey = LicenseStore.loadKey(this)
            val devId = LicenseStore.getDeviceId(this)
            val prevDev = LicenseStore.getLegacyDeviceId(this)
            LicenseStore.clearLicense(this)
            toolsBuilt = false
            refreshUi()
            if (curKey != null) {
                Thread { WorkerApi.deactivate(curKey, devId, prevDev) }.start()
            }
            Toast.makeText(this, tr("removed"), Toast.LENGTH_SHORT).show()
        }
        findViewById<Button>(R.id.setResetAllBtn).setOnClickListener { showFactoryResetDialog() }
        findViewById<Button>(R.id.btnOpenDownloads).setOnClickListener {
            startActivity(Intent(this, DownloadManagerActivity::class.java))
        }
        findViewById<Button>(R.id.btnOpenFullSuite).setOnClickListener { openSuite("tools") }
        findViewById<Button>(R.id.btnSuiteMusic).setOnClickListener { openSuite("music") }
        findViewById<Button>(R.id.btnSuiteVideo).setOnClickListener { openSuite("video") }
        findViewById<Button>(R.id.btnSuiteDocs).setOnClickListener { openSuite("esdoc") }
        findViewById<Button>(R.id.btnSuiteSheets).setOnClickListener { openSuite("essheet") }
        findViewById<Button>(R.id.btnSuiteSlides).setOnClickListener { openSuite("esslide") }
        findViewById<Button>(R.id.btnSuiteBase).setOnClickListener { openSuite("esbase") }
        findViewById<Button>(R.id.btnSuiteCalc).setOnClickListener { openSuite("calc") }
        findViewById<Button>(R.id.btnSuiteAlarms).setOnClickListener { openSuite("alarms") }
        findViewById<Button>(R.id.btnSuiteClock).setOnClickListener { openSuite("clock") }

        findViewById<Button>(R.id.langEnBtn).setOnClickListener { setLanguage("en") }
        findViewById<Button>(R.id.langFaBtn).setOnClickListener { setLanguage("fa") }
        findViewById<Button>(R.id.langArBtn).setOnClickListener { setLanguage("ar") }

        applyDirectionAndStrings()
        refreshUi()
        verifyLicenseOnline(showFeedback = false)
        refreshBrandingOnline()
    }

    override fun onResume() {
        super.onResume()
        applyDirectionAndStrings()
        refreshUi()
        refreshBrandingOnline()
    }

    private fun showFactoryResetDialog() {
        val cb = android.widget.CheckBox(this)
        cb.text = tr("fr_incl_lic")
        val pad = (20 * resources.displayMetrics.density).toInt()
        val wrap = LinearLayout(this)
        wrap.orientation = LinearLayout.VERTICAL
        wrap.setPadding(pad, pad / 2, pad, 0)
        val msg = TextView(this)
        msg.text = tr("fr_desc")
        wrap.addView(msg)
        wrap.addView(cb)
        AlertDialog.Builder(this)
            .setTitle(tr("fr_title"))
            .setView(wrap)
            .setNegativeButton(tr("cancel"), null)
            .setPositiveButton(tr("fr_btn")) { _, _ ->
                LicenseStore.factoryReset(this, cb.isChecked)
                toolsBuilt = false
                switchTab("home")
                applyDirectionAndStrings()
                refreshUi()
                refreshBrandingOnline()
                Toast.makeText(this, tr("fr_done"), Toast.LENGTH_LONG).show()
            }
            .show()
    }

    private fun refreshBrandingOnline() {
        Thread {
            val b = WorkerApi.fetchMeta() ?: return@Thread
            LicenseStore.saveBranding(this, b.en, b.fa, b.ar)
            runOnUiThread {
                val lang = LicenseStore.loadLang(this)
                findViewById<TextView>(R.id.setPoweredByText).text = LicenseStore.loadPoweredBy(this, lang)
            }
        }.start()
    }

    private fun getAppVersionName(): String {
        return try {
            @Suppress("DEPRECATION")
            packageManager.getPackageInfo(packageName, 0).versionName ?: "1.0"
        } catch (_: Exception) {
            "1.0"
        }
    }

    private fun openSuite(tab: String) {
        val i = Intent(this, HubWebActivity::class.java)
        i.putExtra(HubWebActivity.EXTRA_TAB, tab)
        startActivity(i)
    }

    private fun openLicenseScreen() {
        startActivity(Intent(this, LicenseActivity::class.java))
    }

    private fun verifyLicenseOnline(showFeedback: Boolean) {
        val key = LicenseStore.loadKey(this)
        if (key == null) {
            if (showFeedback) Toast.makeText(this, tr("free_mode"), Toast.LENGTH_SHORT).show()
            return
        }
        Thread {
            val res = WorkerApi.checkKey(key, LicenseStore.getDeviceId(this), LicenseStore.getLegacyDeviceId(this))
            runOnUiThread {
                if (!res.networkError) {
                    if (res.ok) {
                        LicenseStore.clearLegacyDeviceId(this)
                        LicenseStore.save(this, key, res.plan, res.expires, res.offlineDays)
                        if (showFeedback) Toast.makeText(this, tr("licensed"), Toast.LENGTH_SHORT).show()
                    } else {
                        LicenseStore.clearLicense(this)
                        toolsBuilt = false
                        if (showFeedback) Toast.makeText(this, res.error ?: tr("free_mode"), Toast.LENGTH_LONG).show()
                    }
                    refreshUi()
                } else if (showFeedback) {
                    Toast.makeText(this, tr("offline"), Toast.LENGTH_SHORT).show()
                }
            }
        }.start()
    }

    private fun setLanguage(code: String) {
        LicenseStore.saveLang(this, code)
        applyDirectionAndStrings()
        refreshUi()
    }

    private fun tr(key: String): String {
        val lang = LicenseStore.loadLang(this)
        val table = mapOf(
            "home" to arrayOf("Home", "خانه", "الرئيسية"),
            "tools" to arrayOf("Tools", "ابزار", "الأدوات"),
            "settings" to arrayOf("Settings", "تنظیمات", "الإعدادات"),
            "free_mode" to arrayOf("Free Mode (Limited)", "حالت محدود (بدون لایسنس)", "الوضع المجاني (محدود)"),
            "licensed" to arrayOf("Licensed", "لایسنس فعال", "مرخّص"),
            "activate" to arrayOf("Activate License", "فعال‌سازی لایسنس", "تفعيل الترخيص"),
            "change_key" to arrayOf("Change Key", "تغییر کلید", "تغيير المفتاح"),
            "refresh" to arrayOf("Refresh Status", "بررسی مجدد", "تحديث الحالة"),
            "remove_lic" to arrayOf("Remove License", "حذف لایسنس", "إزالة الترخيص"),
            "my_apps" to arrayOf("My Apps", "برنامه‌های من", "تطبيقاتي"),
            "add_app" to arrayOf("+ Add App", "+ افزودن برنامه", "+ إضافة تطبيق"),
            "empty_apps" to arrayOf(
                "No apps added yet. Tap + Add App to pin shortcuts.",
                "هنوز برنامه‌ای اضافه نشده است. روی «+ افزودن برنامه» بزنید.",
                "لم تتم إضافة تطبيقات بعد. اضغط على + إضافة تطبيق."
            ),
            "tools_locked_title" to arrayOf("Tools are locked", "بخش ابزار کاملاً بسته است", "قسم الأدوات مقفل بالكامل"),
            "tools_locked_desc" to arrayOf(
                "Without a valid license, Tools are completely closed and Home is limited to 5 added apps.",
                "بدون لایسنس معتبر، بخش ابزار کاملاً بسته است و در خانه فقط می‌توانید حداکثر ۵ برنامه اضافه کنید.",
                "بدون ترخيص صالح، قسم الأدوات مغلق بالكامل والرئيسية محدودة بـ 5 تطبيقات فقط."
            ),
            "tools_locked_items" to arrayOf(
                "🔒 Downloads & Scheduler   •   🔒 Weather   •   🔒 Popular Apps\n🔒 System Shortcuts   •   🔒 Device Info   •   🔒 All Apps",
                "🔒 دانلود منیجر و زمان‌بندی   •   🔒 آب‌وهوا   •   🔒 برنامه‌های محبوب\n🔒 میانبرهای سیستم   •   🔒 مشخصات دستگاه   •   🔒 همه برنامه‌ها",
                "🔒 التنزيلات والجدولة   •   🔒 الطقس   •   🔒 التطبيقات الشائعة\n🔒 اختصارات النظام   •   🔒 معلومات الجهاز   •   🔒 جميع التطبيقات"
            ),
            "open_downloads" to arrayOf("Open Downloads & Scheduler", "باز کردن دانلود منیجر و زمان‌بندی", "فتح التنزيلات والجدولة"),
            "limit_title" to arrayOf("Limit reached (5 / 5)", "محدودیت پر شد (۵ از ۵)", "تم بلوغ الحد (5 / 5)"),
            "limit_msg" to arrayOf(
                "Free mode allows adding up to 5 apps. Activate a valid license key to unlock unlimited apps and Tools.",
                "در حالت بدون لایسنس فقط می‌توانید حداکثر ۵ برنامه اضافه کنید. برای باز کردن کامل، لایسنس معتبر فعال کنید.",
                "يسمح الوضع المجاني بإضافة 5 تطبيقات فقط. فعّل ترخيصاً صالحاً لفتح التطبيقات غير المحدودة والأدوات."
            ),
            "lic_heading" to arrayOf("License", "لایسنس", "الترخيص"),
            "lang_heading" to arrayOf("Language", "زبان", "اللغة"),
            "about" to arrayOf(
                "3-tab launcher: Home, Tools, Settings. Tools and unlimited apps require an active license.",
                "ساختار ۳ تب: خانه، ابزار و تنظیمات. بخش ابزار و افزودن نامحدود برنامه نیازمند لایسنس فعال است.",
                "مشغّل من 3 تبويبات: الرئيسية والأدوات والإعدادات. تتطلب الأدوات والتطبيقات غير المحدودة ترخيصاً نشطاً."
            ),
            "removed" to arrayOf("License removed. Free mode active.", "لایسنس حذف شد. حالت محدود فعال است.", "تمت إزالة الترخيص."),
            "offline" to arrayOf("Server unreachable (offline?).", "سرور در دسترس نیست.", "تعذّر الاتصال بالخادم."),
            "pick_app" to arrayOf("Select an app to add", "یک برنامه برای افزودن انتخاب کنید", "اختر تطبيقاً لإضافته"),
            "remove_btn" to arrayOf("Remove", "حذف", "إزالة"),
            "app_version" to arrayOf("App version", "نسخهٔ برنامه", "إصدار التطبيق"),
            "fr_title" to arrayOf("Factory Reset (Wipe All App Data)", "بازنشانی کارخانه‌ای (پاک‌سازی کامل)", "إعادة ضبط المصنع"),
            "fr_desc" to arrayOf(
                "Clears all saved apps, cached settings, and data so ESMAIRO Hub starts completely fresh.",
                "تمام برنامه‌های ذخیره‌شده، کش‌ها و تنظیمات پاک می‌شوند تا برنامه کاملاً خام شود.",
                "يمسح جميع التطبيقات المحفوظة والإعدادات المؤقتة ليبدأ التطبيق من الصفر."
            ),
            "fr_btn" to arrayOf("Wipe all data & reset app", "پاک کردن همهٔ اطلاعات", "مسح جميع البيانات"),
            "fr_incl_lic" to arrayOf("Also remove saved license key", "کلید لایسنس ذخیره‌شده هم حذف شود", "إزالة مفتاح الترخيص أيضاً"),
            "fr_done" to arrayOf("All app data cleared — fresh start complete.", "تمام اطلاعات پاک شد — برنامه خام شد.", "تم مسح جميع البيانات بنجاح."),
            "cancel" to arrayOf("Cancel", "انصراف", "إلغاء")
        )
        val idx = when (lang) { "fa" -> 1; "ar" -> 2; else -> 0 }
        return table[key]?.get(idx) ?: key
    }

    private fun applyDirectionAndStrings() {
        val lang = LicenseStore.loadLang(this)
        val isRtl = lang == "fa" || lang == "ar"
        findViewById<View>(R.id.rootLayout).layoutDirection =
            if (isRtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR

        findViewById<TextView>(R.id.homeAppsHeading).text = tr("my_apps")
        findViewById<Button>(R.id.btnAddApp).text = tr("add_app")
        findViewById<TextView>(R.id.homeEmptyText).text = tr("empty_apps")
        findViewById<Button>(R.id.homeActivateBtn).text = tr("activate")
        findViewById<TextView>(R.id.toolsLockedTitle).text = tr("tools_locked_title")
        findViewById<TextView>(R.id.toolsLockedDesc).text = tr("tools_locked_desc")
        findViewById<TextView>(R.id.toolsLockedItems).text = tr("tools_locked_items")
        findViewById<Button>(R.id.toolsActivateBtn).text = tr("activate")
        findViewById<TextView>(R.id.setLicHeading).text = tr("lic_heading")
        findViewById<Button>(R.id.setRefreshBtn).text = tr("refresh")
        findViewById<Button>(R.id.setRemoveBtn).text = tr("remove_lic")
        findViewById<Button>(R.id.btnOpenDownloads).text = tr("open_downloads")
        findViewById<TextView>(R.id.setLangHeading).text = tr("lang_heading")
        findViewById<TextView>(R.id.setResetTitle).text = tr("fr_title")
        findViewById<TextView>(R.id.setResetDesc).text = tr("fr_desc")
        findViewById<Button>(R.id.setResetAllBtn).text = tr("fr_btn")
        findViewById<TextView>(R.id.setAboutText).text = tr("about")
        findViewById<TextView>(R.id.setVersionText).text = locDigits("${tr("app_version")}: ESMAIRO Hub ${getAppVersionName()}")
        findViewById<TextView>(R.id.setPoweredByText).text = LicenseStore.loadPoweredBy(this, lang)
        findViewById<Button>(R.id.tabHome).text = tr("home")
        findViewById<Button>(R.id.tabSettings).text = tr("settings")
        updateLangButtons(lang)
    }

    private fun updateLangButtons(lang: String) {
        val activeColor = ContextCompat.getColor(this, R.color.primary)
        val idleColor = ContextCompat.getColor(this, R.color.surface_alt)
        val map = listOf(
            "en" to findViewById<Button>(R.id.langEnBtn),
            "fa" to findViewById<Button>(R.id.langFaBtn),
            "ar" to findViewById<Button>(R.id.langArBtn)
        )
        for ((code, btn) in map) {
            btn.backgroundTintList = ColorStateList.valueOf(if (code == lang) activeColor else idleColor)
        }
    }

    private fun switchTab(tab: String) {
        currentTab = tab
        findViewById<View>(R.id.pageHome).visibility = if (tab == "home") View.VISIBLE else View.GONE
        findViewById<View>(R.id.pageTools).visibility = if (tab == "tools") View.VISIBLE else View.GONE
        findViewById<View>(R.id.pageSettings).visibility = if (tab == "settings") View.VISIBLE else View.GONE
        updateTabButtons()
    }

    private fun updateTabButtons() {
        val activeBg = ContextCompat.getColor(this, R.color.primary)
        val idleBg = ContextCompat.getColor(this, R.color.surface_alt)
        val activeTx = ContextCompat.getColor(this, R.color.text_primary)
        val idleTx = ContextCompat.getColor(this, R.color.text_secondary)
        val licensed = LicenseStore.isRealLicensed(this)

        val tabs = listOf(
            "home" to findViewById<Button>(R.id.tabHome),
            "tools" to findViewById<Button>(R.id.tabTools),
            "settings" to findViewById<Button>(R.id.tabSettings)
        )
        findViewById<Button>(R.id.tabTools).text = if (licensed) tr("tools") else (tr("tools") + " 🔒")
        for ((k, btn) in tabs) {
            val active = k == currentTab
            btn.backgroundTintList = ColorStateList.valueOf(if (active) activeBg else idleBg)
            btn.setTextColor(if (active) activeTx else idleTx)
        }
    }

    private fun locDigits(raw: String): String {
        val lang = LicenseStore.loadLang(this)
        val digits = when (lang) {
            "fa" -> "۰۱۲۳۴۵۶۷۸۹"
            "ar" -> "٠١٢٣٤٥٦٧٨٩"
            else -> return raw
        }
        val sb = StringBuilder(raw.length)
        for (ch in raw) {
            if (ch in '0'..'9') sb.append(digits[ch - '0']) else sb.append(ch)
        }
        return sb.toString()
    }

    private fun refreshUi() {
        val lang = LicenseStore.loadLang(this)
        val licensed = LicenseStore.isRealLicensed(this)
        val savedApps = LicenseStore.loadSavedApps(this)
        val count = savedApps.size
        val max = LicenseStore.FREE_MAX_APPS

        // Header badge
        val badge = findViewById<TextView>(R.id.headerLicBadge)
        if (licensed) {
            badge.text = "✓ ${tr("licensed")}"
            badge.setTextColor(ContextCompat.getColor(this, R.color.ok))
        } else {
            badge.text = locDigits("🔒 $count / $max")
            badge.setTextColor(ContextCompat.getColor(this, R.color.warn))
        }

        // Home quota card
        findViewById<View>(R.id.homeQuotaCard).visibility = if (licensed) View.GONE else View.VISIBLE
        findViewById<TextView>(R.id.homeQuotaTitle).text = "🔒 ${tr("free_mode")}"
        findViewById<TextView>(R.id.homeQuotaSub).text = locDigits("$count / $max  •  ${tr("tools_locked_title")}")

        // Home added apps
        renderAddedApps(savedApps)

        // Tools lock vs full content
        val lockedCard = findViewById<View>(R.id.toolsLockedCard)
        val unlockedContent = findViewById<View>(R.id.toolsUnlockedContent)
        if (licensed) {
            lockedCard.visibility = View.GONE
            unlockedContent.visibility = View.VISIBLE
            if (!toolsBuilt) {
                toolsBuilt = true
                buildPopular()
                buildShortcuts()
                buildDeviceInfo()
                buildAllApps()
                loadWeather()
                loadMarket()
            }
        } else {
            lockedCard.visibility = View.VISIBLE
            unlockedContent.visibility = View.GONE
        }

        // Settings license card
        val setStatus = findViewById<TextView>(R.id.setLicStatus)
        val setDetails = findViewById<TextView>(R.id.setLicDetails)
        val setActivate = findViewById<Button>(R.id.setActivateBtn)
        val setRemove = findViewById<Button>(R.id.setRemoveBtn)
        if (licensed) {
            setStatus.text = "✓ ${tr("licensed")}"
            setStatus.setTextColor(ContextCompat.getColor(this, R.color.ok))
            val plan = LicenseStore.loadPlan(this).uppercase()
            val exp = LicenseStore.loadExpires(this)?.take(10) ?: if (lang == "fa") "نامحدود" else if (lang == "ar") "غير محدود" else "Unlimited"
            val masked = LicenseStore.maskKey(LicenseStore.loadKey(this))
            setDetails.text = locDigits("Plan: $plan  •  Expires: $exp") + "\n$masked"
            setActivate.text = tr("change_key")
            setRemove.visibility = View.VISIBLE
        } else {
            setStatus.text = "🔒 ${tr("free_mode")}"
            setStatus.setTextColor(ContextCompat.getColor(this, R.color.warn))
            setDetails.text = locDigits("$count / $max  •  ${tr("tools_locked_desc")}")
            setActivate.text = tr("activate")
            setRemove.visibility = View.GONE
        }

        updateTabButtons()
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    // ---------- Home: user-added apps (capped at 5 in Free mode) ----------
    private fun renderAddedApps(pkgs: List<String>) {
        val emptyTv = findViewById<TextView>(R.id.homeEmptyText)
        val container = findViewById<LinearLayout>(R.id.addedAppsContainer)
        container.removeAllViews()
        emptyTv.visibility = if (pkgs.isEmpty()) View.VISIBLE else View.GONE
        val pm = packageManager
        for (pkg in pkgs) {
            val appInfo = try { pm.getApplicationInfo(pkg, 0) } catch (_: Exception) { null } ?: continue
            val row = LinearLayout(this)
            row.orientation = LinearLayout.HORIZONTAL
            row.gravity = Gravity.CENTER_VERTICAL
            row.background = ContextCompat.getDrawable(this, R.drawable.card_bg)
            row.setPadding(dp(12), dp(10), dp(12), dp(10))
            val rowLp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            rowLp.bottomMargin = dp(8)
            row.layoutParams = rowLp

            val icon = ImageView(this)
            icon.setImageDrawable(pm.getApplicationIcon(appInfo))
            val sz = dp(38)
            icon.layoutParams = LinearLayout.LayoutParams(sz, sz)

            val label = TextView(this)
            label.text = pm.getApplicationLabel(appInfo)
            label.textSize = 15f
            label.setTextColor(ContextCompat.getColor(this, R.color.text_primary))
            val lLp = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            lLp.marginStart = dp(12)
            lLp.marginEnd = dp(8)
            label.layoutParams = lLp

            val rmBtn = Button(this)
            rmBtn.text = tr("remove_btn")
            rmBtn.isAllCaps = false
            rmBtn.textSize = 12f
            rmBtn.setOnClickListener {
                LicenseStore.removeSavedApp(this, pkg)
                refreshUi()
            }

            row.addView(icon)
            row.addView(label)
            row.addView(rmBtn)
            row.setOnClickListener {
                val li = pm.getLaunchIntentForPackage(pkg)
                if (li != null) {
                    li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(li)
                }
            }
            container.addView(row)
        }
    }

    private fun showAddAppPicker() {
        val licensed = LicenseStore.isRealLicensed(this)
        val saved = LicenseStore.loadSavedApps(this)
        if (!licensed && saved.size >= LicenseStore.FREE_MAX_APPS) {
            AlertDialog.Builder(this)
                .setTitle(tr("limit_title"))
                .setMessage(tr("limit_msg"))
                .setPositiveButton(tr("activate")) { _, _ -> openLicenseScreen() }
                .setNegativeButton(android.R.string.cancel, null)
                .show()
            return
        }

        val pm = packageManager
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = pm.queryIntentActivities(intent, 0)
            .filter { it.activityInfo.packageName != packageName && !saved.contains(it.activityInfo.packageName) }
            .sortedBy { it.loadLabel(pm).toString().lowercase() }

        if (apps.isEmpty()) return
        val names = apps.map { it.loadLabel(pm).toString() }.toTypedArray()
        AlertDialog.Builder(this)
            .setTitle(tr("pick_app"))
            .setItems(names) { _, which ->
                val pkg = apps[which].activityInfo.packageName
                val ok = LicenseStore.addSavedApp(this, pkg)
                if (!ok) {
                    AlertDialog.Builder(this)
                        .setTitle(tr("limit_title"))
                        .setMessage(tr("limit_msg"))
                        .setPositiveButton(tr("activate")) { _, _ -> openLicenseScreen() }
                        .setNegativeButton(android.R.string.cancel, null)
                        .show()
                }
                refreshUi()
            }
            .setNegativeButton(android.R.string.cancel, null)
            .show()
    }

    // ---------- Tools (unlocked only with a real license) ----------
    private fun buildPopular() {
        val grid = findViewById<GridLayout>(R.id.popularGrid)
        grid.removeAllViews()
        grid.columnCount = 4
        val cellW = (resources.displayMetrics.widthPixels - dp(32)) / 4
        popular.forEachIndexed { index, app ->
            val cell = LinearLayout(this)
            cell.orientation = LinearLayout.VERTICAL
            cell.gravity = Gravity.CENTER_HORIZONTAL
            val lp = GridLayout.LayoutParams()
            lp.width = cellW
            lp.height = GridLayout.LayoutParams.WRAP_CONTENT
            lp.columnSpec = GridLayout.spec(index % 4)
            lp.rowSpec = GridLayout.spec(index / 4)
            lp.setMargins(0, dp(10), 0, dp(10))
            cell.layoutParams = lp

            val circle = TextView(this)
            val size = dp(50)
            circle.width = size
            circle.height = size
            circle.gravity = Gravity.CENTER
            circle.text = app.letter
            circle.textSize = 19f
            circle.setTextColor(Color.WHITE)
            val bg = GradientDrawable()
            bg.shape = GradientDrawable.OVAL
            bg.setColor(app.color)
            circle.background = bg

            val name = TextView(this)
            name.text = app.name
            name.textSize = 11f
            name.setTextColor(ContextCompat.getColor(this, R.color.text_secondary))
            name.gravity = Gravity.CENTER
            name.maxLines = 1

            cell.addView(circle)
            cell.addView(name)
            cell.setOnClickListener { launchApp(app.pkg, app.url) }
            grid.addView(cell)
        }
    }

    private fun launchApp(pkg: String, webUrl: String) {
        val intent = packageManager.getLaunchIntentForPackage(pkg)
        if (intent != null) {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            startActivity(intent)
        } else {
            try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(webUrl))) } catch (_: Exception) {}
        }
    }

    private fun buildShortcuts() {
        findViewById<Button>(R.id.btnSettings).setOnClickListener { openSettings(Settings.ACTION_SETTINGS) }
        findViewById<Button>(R.id.btnWifi).setOnClickListener { openSettings(Settings.ACTION_WIFI_SETTINGS) }
        findViewById<Button>(R.id.btnBluetooth).setOnClickListener { openSettings(Settings.ACTION_BLUETOOTH_SETTINGS) }
        findViewById<Button>(R.id.btnApps).setOnClickListener { openSettings(Settings.ACTION_APPLICATION_SETTINGS) }
        findViewById<Button>(R.id.btnStorage).setOnClickListener { openSettings(Settings.ACTION_INTERNAL_STORAGE_SETTINGS) }
        findViewById<Button>(R.id.btnDisplay).setOnClickListener { openSettings(Settings.ACTION_DISPLAY_SETTINGS) }
    }

    private fun openSettings(action: String) {
        try { startActivity(Intent(action)) } catch (_: Exception) {}
    }

    private fun buildDeviceInfo() {
        val tv = findViewById<TextView>(R.id.deviceInfo)
        val sb = StringBuilder()
        sb.append(Build.MANUFACTURER).append(" ").append(Build.MODEL).append("\n")
        sb.append("Android ").append(Build.VERSION.RELEASE).append(" (API ").append(Build.VERSION.SDK_INT).append(")\n")
        val batt = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = batt?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = batt?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
        if (level >= 0) sb.append("Battery: ").append(level * 100 / scale).append("%\n")
        try {
            val stat = StatFs(Environment.getDataDirectory().path)
            val total = stat.totalBytes / (1024L * 1024L * 1024L)
            val free = stat.availableBytes / (1024L * 1024L * 1024L)
            sb.append("Storage: ").append(free).append(" GB free of ").append(total).append(" GB\n")
        } catch (_: Exception) {}
        try {
            val am = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
            val mi = ActivityManager.MemoryInfo()
            am.getMemoryInfo(mi)
            sb.append("RAM: ").append(mi.totalMem / (1024L * 1024L * 1024L)).append(" GB total, ")
                .append(mi.availMem / (1024L * 1024L * 1024L)).append(" GB available")
        } catch (_: Exception) {}
        tv.text = locDigits(sb.toString())
    }

    private fun buildAllApps() {
        val container = findViewById<LinearLayout>(R.id.allAppsContainer)
        container.removeAllViews()
        val pm = packageManager
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = pm.queryIntentActivities(intent, 0)
            .filter { it.activityInfo.packageName != packageName }
            .sortedBy { it.loadLabel(pm).toString().lowercase() }
        for (ri in apps) {
            val row = LinearLayout(this)
            row.orientation = LinearLayout.HORIZONTAL
            row.gravity = Gravity.CENTER_VERTICAL
            row.setPadding(dp(4), dp(10), dp(4), dp(10))
            val icon = ImageView(this)
            icon.setImageDrawable(ri.loadIcon(pm))
            val sz = dp(36)
            icon.layoutParams = LinearLayout.LayoutParams(sz, sz)
            val label = TextView(this)
            label.text = ri.loadLabel(pm)
            label.textSize = 15f
            label.setTextColor(ContextCompat.getColor(this, R.color.text_primary))
            val lp = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            lp.marginStart = dp(14)
            label.layoutParams = lp
            row.addView(icon)
            row.addView(label)
            val pkg = ri.activityInfo.packageName
            row.setOnClickListener {
                val li = pm.getLaunchIntentForPackage(pkg)
                if (li != null) {
                    li.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    startActivity(li)
                }
            }
            container.addView(row)
        }
    }

    private fun loadWeather() {
        val temp = findViewById<TextView>(R.id.weatherTemp)
        val desc = findViewById<TextView>(R.id.weatherDesc)
        Thread {
            try {
                val url = URL("https://api.open-meteo.com/v1/forecast?latitude=35.6892&longitude=51.3890&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&timezone=Asia%2FTehran")
                val conn = url.openConnection() as HttpURLConnection
                conn.connectTimeout = 10000
                conn.readTimeout = 10000
                val body = conn.inputStream.bufferedReader().readText()
                conn.disconnect()
                val cur = JSONObject(body).getJSONObject("current")
                val t = cur.optDouble("temperature_2m", Double.NaN)
                val code = cur.optInt("weather_code", -1)
                val hum = cur.optInt("relative_humidity_2m", -1)
                val wind = cur.optDouble("wind_speed_10m", Double.NaN)
                runOnUiThread {
                    temp.text = if (t.isNaN()) "--°C" else locDigits(String.format("%.0f°C", t))
                    desc.text = locDigits(buildString {
                        append(weatherText(code))
                        if (hum >= 0) append(" • Humidity ").append(hum).append("%")
                        if (!wind.isNaN()) append(" • Wind ").append(wind.toInt()).append(" km/h")
                    })
                }
            } catch (_: Exception) {
                runOnUiThread { desc.text = "Weather unavailable (offline?)" }
            }
        }.start()
    }

    private fun weatherText(code: Int): String = when (code) {
        0 -> "Clear sky"
        1, 2, 3 -> "Partly cloudy"
        45, 48 -> "Foggy"
        51, 53, 55 -> "Drizzle"
        61, 63, 65 -> "Rain"
        71, 73, 75 -> "Snow"
        80, 81, 82 -> "Rain showers"
        95 -> "Thunderstorm"
        96, 99 -> "Thunderstorm with hail"
        else -> "—"
    }

    private fun loadMarket() {
        val btc = findViewById<TextView>(R.id.marketBtc)
        val eth = findViewById<TextView>(R.id.marketEth)
        Thread {
            val b = fetchQuote("BTC-USD")
            val e = fetchQuote("ETH-USD")
            runOnUiThread {
                btc.text = if (b != null) "BTC/USD  " + locDigits(fmt(b.first) + "  (" + pct(b.second) + "%)") else "BTC/USD  unavailable"
                eth.text = if (e != null) "ETH/USD  " + locDigits(fmt(e.first) + "  (" + pct(e.second) + "%)") else "ETH/USD  unavailable"
            }
        }.start()
    }

    private fun fetchQuote(symbol: String): Pair<Double, Double>? {
        return try {
            val url = URL("https://query1.finance.yahoo.com/v8/finance/chart/$symbol?interval=1d&range=2d&includePrePost=false")
            val conn = url.openConnection() as HttpURLConnection
            conn.connectTimeout = 10000
            conn.readTimeout = 10000
            conn.setRequestProperty("User-Agent", "Mozilla/5.0")
            val body = conn.inputStream.bufferedReader().readText()
            conn.disconnect()
            val meta = JSONObject(body).getJSONObject("chart").getJSONArray("result").getJSONObject(0).getJSONObject("meta")
            val price = meta.optDouble("regularMarketPrice", Double.NaN)
            val prev = meta.optDouble("chartPreviousClose", meta.optDouble("regularMarketPreviousClose", Double.NaN))
            if (price.isNaN()) null else Pair(price, if (prev.isNaN() || prev == 0.0) 0.0 else (price - prev) / prev * 100.0)
        } catch (_: Exception) {
            null
        }
    }

    private fun fmt(v: Double): String = String.format("%,.2f", v)
    private fun pct(v: Double): String = String.format("%+.2f", v)
}

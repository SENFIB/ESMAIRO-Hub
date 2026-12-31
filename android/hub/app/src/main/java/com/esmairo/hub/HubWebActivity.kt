package com.esmairo.hub

import android.annotation.SuppressLint
import android.app.Activity
import android.app.ActivityManager
import android.app.DownloadManager
import android.bluetooth.BluetoothManager
import android.content.ClipData
import android.content.ComponentCallbacks2
import android.content.ClipboardManager
import android.content.ContentProviderOperation
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ShortcutInfo
import android.content.pm.ShortcutManager
import android.graphics.drawable.Icon
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.StatFs
import android.os.SystemClock
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.CallLog
import android.provider.ContactsContract
import android.provider.DocumentsContract
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.provider.Settings
import android.app.role.RoleManager
import android.provider.Telephony
import android.telecom.TelecomManager
import android.content.pm.ActivityInfo
import android.os.Debug
import android.telecom.PhoneAccountHandle
import android.telephony.SmsManager
import android.telephony.SubscriptionManager
import android.util.Base64
import android.util.LruCache
import android.util.Log
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.MimeTypeMap
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.hardware.GeomagneticField
import android.view.Surface
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.CookieManager
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.LinearLayout
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedInputStream
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.Inet4Address
import java.net.NetworkInterface
import java.net.ServerSocket
import java.net.Socket
import java.net.URL
import java.net.URLDecoder
import java.net.URLEncoder
import java.security.SecureRandom
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

/**
 * ESMAIRO Hub Full Suite (Android WebView — 1:1 Parity with Windows).
 * Hardened in v2.8.1 against blank/white screens and Music/Video renderer crashes:
 *   - Dark #070d19 background on Activity, FrameLayout, WebView & index.html
 *   - Non-blocking background app enumeration (never stalls JS bridge thread)
 *   - WebViewAssetLoader with Cache-Control: no-store on index.html & android-shim.js
 *   - html.is-android disables stacked backdrop-filter blur & fixed gradients on mobile GPUs
 *   - Element/Document replaceChildren & replaceWith polyfills for older WebView (< Chrome 86)
 *   - onRenderProcessGone auto-recovery + JS error / load error dark fallback screen
 *   - Real display-name preserving content:// Range proxy for local Music & Video playback
 */
class HubWebActivity : AppCompatActivity() {

    companion object {
        private const val TAG = "EsmairoHubWeb"
        const val EXTRA_TAB = "extra_tab"
        private const val APP_HOST = "appassets.androidplatform.net"
        private const val BASE_URL = "https://$APP_HOST/assets/hub/index.html"
        private const val MEDIA_PROXY_PATH = "/__esmairo_uri"
        private const val APP_ICON_PATH = "/__esmairo_icon"
        private const val WALLPAPER_PROXY_PATH = "/__esmairo_wp"
        private const val WALLPAPER_FILE = "esmairo_wp.jpg"
        private const val DEFAULT_DARK_BG = "#070d19"
        private const val LINK_DEFAULT_PORT = 48250
    }

    private var webView: WebView? = null
    private lateinit var rootFrame: FrameLayout
    private lateinit var assetLoader: WebViewAssetLoader
    private var customView: View? = null
    private var customCallback: WebChromeClient.CustomViewCallback? = null
    private var printWebView: WebView? = null

    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private var pendingPickId: String? = null
    private var pendingPickKind: String = "files"
    private var pendingFolderPickId: String? = null
    private var pendingFolderWrite = false
    private var pendingPermKey: String = ""
    private var pendingGeo: Boolean = false
    private var pendingCallNumber: String = ""
    private var pendingCallSubId: Int = -1
    private var musicNotification: MusicNotification? = null
    fun dispatchMusicAction(action: String) {
        runOnUiThread { webView?.evaluateJavascript("window.__esmairoMusicAction&&window.__esmairoMusicAction(${JSONObject.quote(action)})", null) }
    }
    private var inlineVideo: InlineVideo? = null
    fun setInlineVideoFullscreen(on: Boolean) { applyImmersiveMode(on, on) }
    fun notifyInlineVideoTouch() { webView?.evaluateJavascript("window.__esmairoInlineVideoTouch && window.__esmairoInlineVideoTouch()", null) }
    fun notifyInlineVideoEnded() { webView?.evaluateJavascript("window.__esmairoInlineVideoEnded && window.__esmairoInlineVideoEnded()", null) }
    fun notifyInlineVideoState(state: JSONObject) { webView?.evaluateJavascript("window.__esmairoInlineVideoState && window.__esmairoInlineVideoState($state)", null) }

    fun refreshInlineVideoPosition() { webView?.evaluateJavascript("window.__esmairoPositionInlineVideo && window.__esmairoPositionInlineVideo()", null) }
    private var inlineBrowserBox: LinearLayout? = null
    private var inlineBrowser: WebView? = null
    private data class InlineBrowserSession(val box: LinearLayout, val browser: WebView)
    private val inlineBrowsers = mutableMapOf<Int, InlineBrowserSession>()
    @SuppressLint("SetJavaScriptEnabled")
    private fun createInlineBrowser(tabId: Int): InlineBrowserSession {
        inlineBrowsers[tabId]?.let { return it }
        run {
            val box = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(Color.BLACK) }
            val bar = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; setBackgroundColor(Color.parseColor("#111b30")) }
            val nativeBrowser = WebView(this).apply {
                settings.javaScriptEnabled = true; settings.domStorageEnabled = true
                CookieManager.getInstance().setAcceptCookie(true)
                settings.allowFileAccess = false; settings.allowContentAccess = false
                webChromeClient = WebChromeClient()
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                        val uri = request.url
                        if (uri.scheme == "http" || uri.scheme == "https") return false
                        if (request.isForMainFrame && request.hasGesture() && uri.scheme in listOf("tel", "mailto", "sms")) {
                            try { startActivity(Intent(Intent.ACTION_VIEW, uri)) } catch (_: Exception) { }
                        }
                        return true
                    }
                    override fun onPageFinished(view: WebView, url: String) {
                        CookieManager.getInstance().flush()
                        webView?.evaluateJavascript("window.__esmairoInlineUrl && window.__esmairoInlineUrl($tabId,${JSONObject.quote(url)})", null)
                    }
                }
                setDownloadListener { url, _, _, _, _ ->
                    if (url.startsWith("http://") || url.startsWith("https://")) startActivity(Intent(this@HubWebActivity, DownloadManagerActivity::class.java).putExtra("url", url))
                    else Toast.makeText(this@HubWebActivity, "Download type unsupported", Toast.LENGTH_LONG).show()
                }
            }
            BrowserImageActions.install(this, nativeBrowser)
            fun button(label: String, click: () -> Unit) = Button(this).apply {
                text = label; setTextColor(Color.WHITE); setBackgroundColor(Color.TRANSPARENT)
                minHeight = 0; minimumHeight = 0; setPadding(10, 0, 10, 0); setOnClickListener { click() }
            }
            bar.addView(button("‹") { if (nativeBrowser.canGoBack()) nativeBrowser.goBack() })
            bar.addView(button("›") { if (nativeBrowser.canGoForward()) nativeBrowser.goForward() })
            bar.addView(button("⟳") { nativeBrowser.reload() })
            bar.addView(button("↓") { startActivity(Intent(this, DownloadManagerActivity::class.java)) })
            box.addView(bar, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (42 * resources.displayMetrics.density).toInt()))
            box.addView(nativeBrowser, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
            rootFrame.addView(box, FrameLayout.LayoutParams(1, 1))
            box.visibility = View.GONE
            val session = InlineBrowserSession(box, nativeBrowser)
            inlineBrowsers[tabId] = session
            return session
        }
    }
    private fun showInlineBrowser(tabId: Int, url: String) {
        if (tabId <= 0 || (!url.startsWith("https://") && !url.startsWith("http://"))) return
        createInlineBrowser(tabId).browser.loadUrl(url)
    }
    private fun closeInlineBrowser(tabId: Int) {
        val session = inlineBrowsers.remove(tabId) ?: return
        if (inlineBrowser === session.browser) { inlineBrowser = null; inlineBrowserBox = null }
        rootFrame.removeView(session.box)
        session.browser.destroy()
    }
    private fun positionInlineBrowser(x: Double, y: Double, width: Double, height: Double, scale: Double, visible: Boolean, tabId: Int, url: String) {
        if (!visible || tabId <= 0 || width < 2 || height < 2) {
            inlineBrowsers.values.forEach { it.box.visibility = View.GONE }
            inlineBrowser = null; inlineBrowserBox = null
            return
        }
        val existing = inlineBrowsers[tabId]
        if (existing == null && !url.startsWith("https://") && !url.startsWith("http://")) return
        val session = existing ?: createInlineBrowser(tabId).also { it.browser.loadUrl(url) }
        inlineBrowsers.forEach { (id, item) -> if (id != tabId) item.box.visibility = View.GONE }
        inlineBrowser = session.browser; inlineBrowserBox = session.box
        val box = session.box
        val factor = scale.coerceIn(0.5, 8.0)
        box.layoutParams = FrameLayout.LayoutParams((width * factor).toInt().coerceAtLeast(1), (height * factor).toInt().coerceAtLeast(1)).apply {
            leftMargin = (x * factor).toInt(); topMargin = (y * factor).toInt()
        }
        box.visibility = View.VISIBLE
    }

    private var compassListener: SensorEventListener? = null
    private var compassLastMs = 0L
    private fun stopCompassSensor() {
        compassListener?.let { (getSystemService(Context.SENSOR_SERVICE) as SensorManager).unregisterListener(it) }
        compassListener = null
    }
    private fun beginCompass(lat: Double, lon: Double): Boolean {
        val manager = getSystemService(Context.SENSOR_SERVICE) as SensorManager
        // GAME_ROTATION_VECTOR has no magnetic north and must not be used for Qibla.
        val sensor = manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) ?: return false
        runOnUiThread {
            stopCompassSensor()
            val declination = GeomagneticField(lat.toFloat(), lon.toFloat(), 0f, System.currentTimeMillis()).declination
            val listener = object : SensorEventListener {
                private var accuracy = SensorManager.SENSOR_STATUS_UNRELIABLE
                override fun onAccuracyChanged(sensor: Sensor?, value: Int) { accuracy = value }
                override fun onSensorChanged(event: SensorEvent) {
                    val now = android.os.SystemClock.elapsedRealtime()
                    if (now - compassLastMs < 100) return
                    compassLastMs = now
                    val raw = FloatArray(9); val adjusted = FloatArray(9); val orientation = FloatArray(3)
                    SensorManager.getRotationMatrixFromVector(raw, event.values)
                    @Suppress("DEPRECATION") val rotation = windowManager.defaultDisplay.rotation
                    val axes = when (rotation) {
                        Surface.ROTATION_90 -> Pair(SensorManager.AXIS_Y, SensorManager.AXIS_MINUS_X)
                        Surface.ROTATION_180 -> Pair(SensorManager.AXIS_MINUS_X, SensorManager.AXIS_MINUS_Y)
                        Surface.ROTATION_270 -> Pair(SensorManager.AXIS_MINUS_Y, SensorManager.AXIS_X)
                        else -> Pair(SensorManager.AXIS_X, SensorManager.AXIS_Y)
                    }
                    SensorManager.remapCoordinateSystem(raw, axes.first, axes.second, adjusted)
                    SensorManager.getOrientation(adjusted, orientation)
                    val degrees = ((Math.toDegrees(orientation[0].toDouble()) + declination + 360.0) % 360.0)
                    val quality = if (event.accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE || accuracy == SensorManager.SENSOR_STATUS_UNRELIABLE) 0 else 1
                    webView?.evaluateJavascript("window.__esmairoCompass && window.__esmairoCompass($degrees,$quality)", null)
                }
            }
            compassListener = listener
            manager.registerListener(listener, sensor, SensorManager.SENSOR_DELAY_UI)
        }
        return true
    }

    private var lastGoodCpuTemp: Double? = null
    private var lastGoodGpuTemp: Double? = null
    private var lastGoodBattTemp: Double? = null
    private var lastGoodOverallTemp: Double? = null
    private val monLock = Any()
    private var lastPssCheckMs: Long = 0L
    private var lastAppRamBytes: Long = 0L
    private var lastDiskCheckMs: Long = 0L
    private var lastDiskTotal: Long = 0L
    private var lastDiskFree: Long = 0L
    private var lastNetRx: Long = -1L
    private var lastNetTx: Long = -1L
    private var lastNetMs: Long = 0L
    private var lastIoDev: String = ""
    private var lastIoRs: Long = -1L
    private var lastIoWs: Long = -1L
    private var lastIoMs: Long = 0L
    @Volatile private var thermalZonesScanned: Boolean = false
    private val cachedCpuThermalPaths = ArrayList<String>()
    private val cachedGpuThermalPaths = ArrayList<String>()
    private val monPushRunning = AtomicBoolean(false)
    @Volatile private var lastBrandRefresh = 0L
    private fun refreshBrandingOnline() {
        val now = System.currentTimeMillis()
        if (now - lastBrandRefresh < 60000L) return
        lastBrandRefresh = now
        Thread {
            val b = WorkerApi.fetchMeta() ?: return@Thread
            LicenseStore.saveBranding(applicationContext, b.en, b.fa, b.ar)
            val value = JSONObject().put("en", b.en).put("fa", b.fa).put("ar", b.ar)
            webView?.post { webView?.evaluateJavascript("window.__esmairoBrandingChanged && window.__esmairoBrandingChanged($value)", null) }
        }.start()
    }
    private val licenseExecutor = java.util.concurrent.Executors.newSingleThreadExecutor()
    private val iconCache = object : LruCache<String, ByteArray>(1024 * 1024) {
        override fun sizeOf(key: String, value: ByteArray): Int = value.size
    }
    private var immersiveActive: Boolean = false
    private var immersiveLandscape: Boolean = false
    private var lastCpuTot: Long = 0L
    private var lastCpuIdle: Long = 0L

    private fun isDefaultHomeLauncher(): Boolean {
        return try {
            val i = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
            val ri = packageManager.resolveActivity(i, PackageManager.MATCH_DEFAULT_ONLY)
            ri?.activityInfo?.packageName == packageName
        } catch (_: Exception) { false }
    }

    private val geoPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { _ ->
        pendingGeo = false
        deliverGeo()
    }

    private val commsPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { _ ->
        val pk = pendingPermKey
        pendingPermKey = ""
        val pc = pendingCallNumber
        pendingCallNumber = ""
        val pcSub = pendingCallSubId
        pendingCallSubId = -1
        if (pc.isNotBlank() && checkSelfPermission(android.Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) {
            doPlaceCallWithSim(pc, pcSub)
        }
        registerSmsObserver()
        val status = buildPermStatusObj().toString()
        val safeK = JSONObject.quote(pk)
        webView?.post {
            webView?.evaluateJavascript("window.__esmairoPermDone && window.__esmairoPermDone($safeK, $status);", null)
        }
    }

    private fun launcherHideNavigation(): Boolean = getSharedPreferences("launcher_ui", MODE_PRIVATE).getBoolean("hide_navigation", true)

    private fun applyLauncherNavigation() {
        if (immersiveActive) return
        runOnUiThread {
            try {
                val ctl = WindowInsetsControllerCompat(window, window.decorView)
                ctl.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                if (isDefaultHomeLauncher() && launcherHideNavigation()) ctl.hide(WindowInsetsCompat.Type.navigationBars())
                else ctl.show(WindowInsetsCompat.Type.navigationBars())
            } catch (_: Exception) { }
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) { if (immersiveActive) applyImmersiveMode(true, immersiveLandscape) else applyLauncherNavigation() }
    }

    private fun applyImmersiveMode(on: Boolean, landscape: Boolean) {
        immersiveActive = on
        immersiveLandscape = landscape
        runOnUiThread {
            try {
                if (on) {
                    if (landscape) requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    window.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN or WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                        val lp = window.attributes
                        lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                        window.attributes = lp
                    }
                    WindowCompat.setDecorFitsSystemWindows(window, false)
                    val ctl = WindowInsetsControllerCompat(window, window.decorView)
                    ctl.hide(WindowInsetsCompat.Type.systemBars())
                    ctl.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                } else {
                    requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
                    window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN)
                    WindowCompat.setDecorFitsSystemWindows(window, true)
                    WindowInsetsControllerCompat(window, window.decorView).show(WindowInsetsCompat.Type.systemBars())
                    applyLauncherNavigation()
                }
            } catch (_: Exception) { }
        }
    }

    private fun getActiveSimList(): List<JSONObject> {
        val out = mutableListOf<JSONObject>()
        try {
            if (checkSelfPermission(android.Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED) {
                val sm = getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
                val list = sm?.activeSubscriptionInfoList ?: emptyList()
                for (info in list.sortedBy { it.simSlotIndex }) {
                    val slotNum = info.simSlotIndex + 1
                    val carrier = (info.carrierName?.toString() ?: "").trim()
                    val disp = (info.displayName?.toString() ?: "").trim()
                    val label = if (carrier.isNotBlank()) "SIM $slotNum · $carrier" else if (disp.isNotBlank()) "SIM $slotNum · $disp" else "SIM $slotNum"
                    out.add(
                        JSONObject()
                            .put("slot", info.simSlotIndex)
                            .put("slotNum", slotNum)
                            .put("subId", info.subscriptionId)
                            .put("carrier", carrier)
                            .put("label", label)
                    )
                }
            }
        } catch (_: Exception) { }
        return out
    }

    private fun subToSlotMap(): Map<Int, Int> {
        val m = mutableMapOf<Int, Int>()
        try {
            if (checkSelfPermission(android.Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED) {
                val sm = getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
                sm?.activeSubscriptionInfoList?.forEach { m[it.subscriptionId] = it.simSlotIndex }
            }
        } catch (_: Exception) { }
        return m
    }

    private fun findPhoneAccountForSub(subId: Int): PhoneAccountHandle? {
        if (subId < 0) return null
        return try {
            val tm = getSystemService(Context.TELECOM_SERVICE) as? TelecomManager ?: return null
            val sm = getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
            val subInfo = sm?.activeSubscriptionInfoList?.firstOrNull { it.subscriptionId == subId }
            val accounts = tm.callCapablePhoneAccounts ?: return null
            // Account ordering is not guaranteed to match SIM slot ordering. Never guess.
            val iccId = runCatching { subInfo?.iccId }.getOrNull()
            accounts.singleOrNull { h ->
                h.id == subId.toString() || (!iccId.isNullOrBlank() && h.id.contains(iccId))
            }
        } catch (_: Exception) { null }
    }

    private fun doPlaceCallWithSim(clean: String, subId: Int) {
        try {
            val uri = Uri.parse("tel:${Uri.encode(clean)}")
            val tm = getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
            val pah = findPhoneAccountForSub(subId)
            if (tm != null && pah != null) {
                val extras = Bundle().apply {
                    putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, pah)
                }
                tm.placeCall(uri, extras)
                return
            }
            if (subId >= 0) {
                // If the platform does not expose a reliable account mapping, hand off
                // without placing the call; the user can choose the SIM in the dialer.
                val dial = Intent(Intent.ACTION_DIAL, uri)
                @Suppress("DEPRECATION")
                val candidates = packageManager.queryIntentActivities(dial, 0)
                    .filter { it.activityInfo.packageName != packageName }
                    .map { info -> Intent(dial).setClassName(info.activityInfo.packageName, info.activityInfo.name) }
                if (candidates.isNotEmpty()) {
                    val chooser = Intent.createChooser(candidates.first(), getString(R.string.call_choose_sim_system))
                    if (candidates.size > 1) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, candidates.drop(1).toTypedArray())
                    startActivity(chooser)
                } else {
                    Toast.makeText(this, getString(R.string.call_no_sim_account), Toast.LENGTH_LONG).show()
                }
                return
            }
            startActivity(Intent(Intent.ACTION_CALL, uri))
        } catch (e: Exception) {
            Toast.makeText(this@HubWebActivity, "Cannot place call: ${e.message}", Toast.LENGTH_SHORT).show()
        }
    }

    private fun doSendSms(number: String, body: String, subId: Int = -1): Boolean {
        return try {
            val clean = number.replace(Regex("[^0-9+*#]"), "")
            if (clean.isEmpty() || body.isBlank()) return false
            val sm: SmsManager = when {
                subId >= 0 && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
                    getSystemService(SmsManager::class.java).createForSubscriptionId(subId)
                subId >= 0 -> {
                    @Suppress("DEPRECATION")
                    SmsManager.getSmsManagerForSubscriptionId(subId)
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
                    getSystemService(SmsManager::class.java)
                else -> {
                    @Suppress("DEPRECATION")
                    SmsManager.getDefault()
                }
            }
            SmsOutgoing.enqueue(this, sm, clean, body, subId)
        } catch (e: Exception) {
            Log.e(TAG, "doSendSms failed", e)
            false
        }
    }

    private fun isDefaultDialerApp(): Boolean {
        return try {
            val tm = getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
            tm?.defaultDialerPackage == packageName
        } catch (_: Exception) { false }
    }

    private fun isDefaultSmsApp(): Boolean = DefaultSmsRole.isHeld(this)

    private fun buildPermStatusObj(): JSONObject {
        fun has(p: String) = checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED
        return JSONObject()
            .put("contacts", has(android.Manifest.permission.READ_CONTACTS))
            .put("writeContacts", has(android.Manifest.permission.WRITE_CONTACTS))
            .put("callLog", has(android.Manifest.permission.READ_CALL_LOG))
            .put("writeCallLog", has(android.Manifest.permission.WRITE_CALL_LOG))
            .put("callPhone", has(android.Manifest.permission.CALL_PHONE))
            .put("sms", has(android.Manifest.permission.READ_SMS))
            .put("sendSms", has(android.Manifest.permission.SEND_SMS))
            .put("phoneState", has(android.Manifest.permission.READ_PHONE_STATE))
            .put("isDefaultDialer", isDefaultDialerApp())
            .put("isDefaultSms", isDefaultSmsApp())
    }

    private fun launchNativeMedia(target: String, titleHint: String = "") {
        try {
            var uriStr = target
            var title = titleHint
            var mime = "*/*"
            if (target.contains("__esmairo_uri?")) {
                val pu = Uri.parse(target)
                val rawU = pu.getQueryParameter("u")
                val nm = pu.getQueryParameter("name") ?: ""
                if (!rawU.isNullOrBlank()) {
                    uriStr = rawU
                    if (title.isBlank()) title = nm
                    val ext = nm.substringAfterLast('.', "").lowercase()
                    mime = when (ext) {
                        "mkv" -> "video/x-matroska"
                        "ts", "m2ts", "mts" -> "video/mp2t"
                        "mp4", "m4v" -> "video/mp4"
                        "webm" -> "video/webm"
                        "avi" -> "video/x-msvideo"
                        "mov" -> "video/quicktime"
                        "flv" -> "video/x-flv"
                        "wmv" -> "video/x-ms-wmv"
                        "3gp" -> "video/3gpp"
                        "mp3" -> "audio/mpeg"
                        "m4a" -> "audio/mp4"
                        "flac" -> "audio/flac"
                        "wav" -> "audio/wav"
                        "ogg" -> "audio/ogg"
                        "opus" -> "audio/opus"
                        else -> (try { contentResolver.getType(Uri.parse(rawU)) } catch (_: Exception) { null }) ?: "*/*"
                    }
                }
            }
            val i = Intent(this, NativeMediaActivity::class.java).apply {
                putExtra(NativeMediaActivity.EXTRA_URI, uriStr)
                putExtra(NativeMediaActivity.EXTRA_TITLE, title.ifBlank { "ESMAIRO Player" })
                putExtra(NativeMediaActivity.EXTRA_MIME, mime)
            }
            startActivity(i)
        } catch (e: Exception) {
            Log.e(TAG, "launchNativeMedia failed", e)
            Toast.makeText(this, e.message ?: "Cannot open player", Toast.LENGTH_SHORT).show()
        }
    }

    // Offline ESMAIRO Link Android host server state
    @Volatile private var linkRunning = false
    @Volatile private var linkPort = LINK_DEFAULT_PORT
    @Volatile private var linkPin = generateLinkPin()
    private var linkServer: ServerSocket? = null
    private val linkTokens = ConcurrentHashMap<String, Long>()
    private val linkPairLock = Any()
    private val linkFailMap = ConcurrentHashMap<String, MutableList<Long>>()
    private val linkRng = SecureRandom()

    private fun generateLinkPin(): String {
        val n = (SecureRandom().nextInt(900000) + 100000)
        return n.toString()
    }

    private val mainHandler = Handler(Looper.getMainLooper())
    private var smsObserverRegistered = false
    private val smsChanged = Runnable { webView?.evaluateJavascript("window.__esmairoCommsChanged && window.__esmairoCommsChanged('sms');", null) }
    private val smsObserver = object : android.database.ContentObserver(mainHandler) {
        override fun onChange(selfChange: Boolean) {
            mainHandler.removeCallbacks(smsChanged)
            mainHandler.postDelayed(smsChanged, 200)
        }
    }
    private fun registerSmsObserver() {
        if (smsObserverRegistered) return
        try { contentResolver.registerContentObserver(Telephony.Sms.CONTENT_URI, true, smsObserver); smsObserverRegistered = true } catch (_: Exception) { }
    }
    private fun unregisterSmsObserver() {
        if (smsObserverRegistered) { try { contentResolver.unregisterContentObserver(smsObserver) } catch (_: Exception) { }; smsObserverRegistered = false }
        mainHandler.removeCallbacks(smsChanged)
    }

    private var monRunning = false
    @Volatile
    private var monIntervalMs = 30000L
    private val monRunnable = object : Runnable {
        override fun run() {
            if (!monRunning) return
            pushTelemetry()
            mainHandler.postDelayed(this, monIntervalMs)
        }
    }

    @Volatile
    private var cachedAppsJson: String = "[]"
    private val appsLoading = AtomicBoolean(false)
    @Volatile private var appsReady = false
    private var recoverCount = 0

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = fileChooserCallback
        fileChooserCallback = null
        if (cb == null) return@registerForActivityResult
        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            cb.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data!!
        val uris = mutableListOf<Uri>()
        val clip = data.clipData
        if (clip != null) {
            for (i in 0 until clip.itemCount) clip.getItemAt(i)?.uri?.let { uris.add(it) }
        } else {
            data.data?.let { uris.add(it) }
        }
        cb.onReceiveValue(if (uris.isEmpty()) null else uris.toTypedArray())
    }

    private val nativePickLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val pid = pendingPickId
        val kind = pendingPickKind
        pendingPickId = null
        if (pid == null) return@registerForActivityResult
        if (result.resultCode != Activity.RESULT_OK || result.data == null) {
            resolvePick(pid, "null")
            return@registerForActivityResult
        }
        val data = result.data!!
        val uris = mutableListOf<Uri>()
        val clip = data.clipData
        if (clip != null) {
            for (i in 0 until clip.itemCount) clip.getItemAt(i)?.uri?.let { uris.add(it) }
        } else {
            data.data?.let { uris.add(it) }
        }
        if (uris.isEmpty()) {
            resolvePick(pid, "null")
            return@registerForActivityResult
        }
        val proxyUrls = uris.map { u ->
            try {
                contentResolver.takePersistableUriPermission(
                    u,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (_: Exception) { }
            val dName = resolveDisplayName(u)
            val encU = URLEncoder.encode(u.toString(), "UTF-8")
            val encN = URLEncoder.encode(dName, "UTF-8")
            "https://$APP_HOST$MEDIA_PROXY_PATH?u=$encU&name=$encN"
        }
        val jsonResult = if (kind == "image" || kind == "sub") {
            JSONObject.quote(proxyUrls.first())
        } else {
            JSONArray(proxyUrls).toString()
        }
        resolvePick(pid, jsonResult)
    }

    private val folderPickLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val pid = pendingFolderPickId
        val write = pendingFolderWrite
        pendingFolderPickId = null
        pendingFolderWrite = false
        if (pid == null) return@registerForActivityResult
        val treeUri = if (result.resultCode == Activity.RESULT_OK) result.data?.data else null
        if (treeUri == null) {
            resolvePick(pid, "null")
            return@registerForActivityResult
        }
        try {
            contentResolver.takePersistableUriPermission(
                treeUri,
                Intent.FLAG_GRANT_READ_URI_PERMISSION or (if (write) Intent.FLAG_GRANT_WRITE_URI_PERMISSION else 0)
            )
        } catch (_: Exception) { if (write) { resolvePick(pid, "null"); return@registerForActivityResult } }
        resolvePick(pid, JSONArray(listOf(treeUri.toString())).toString())
    }

    private fun resolveFolderName(treeUriStr: String): String {
        return try {
            val uri = Uri.parse(treeUriStr)
            val docId = DocumentsContract.getTreeDocumentId(uri)
            val last = docId.substringAfterLast(':').substringAfterLast('/')
            if (last.isNotBlank()) last else "Folder"
        } catch (_: Exception) {
            "Folder"
        }
    }

    private fun scanTreeDocuments(treeUriStr: String, kind: String): JSONArray {
        val out = JSONArray()
        val videoExts = setOf("mp4", "mkv", "avi", "mov", "webm", "m4v", "mpg", "mpeg", "wmv", "flv", "ts", "m2ts", "3gp", "ogv", "vob", "asf", "rmvb", "mts", "divx", "f4v")
        val audioExts = setOf("mp3", "wav", "flac", "ogg", "m4a", "aac", "opus", "wma", "aiff", "aif", "ape", "wv", "mka", "amr", "mid", "midi", "ac3", "caf", "dsf", "dff", "alac")
        val wantExts = when (kind) {
            "video" -> videoExts
            "music", "audio" -> audioExts
            else -> videoExts + audioExts
        }
        try {
            val treeUri = Uri.parse(treeUriStr)
            val rootDocId = DocumentsContract.getTreeDocumentId(treeUri)
            val rootName = resolveFolderName(treeUriStr)
            val maxFiles = 1500
            val maxDepth = 8
            fun walk(parentDocId: String, relDir: String, depth: Int) {
                if (depth > maxDepth || out.length() >= maxFiles) return
                val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentDocId)
                val proj = arrayOf(
                    DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                    DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                    DocumentsContract.Document.COLUMN_MIME_TYPE
                )
                contentResolver.query(childrenUri, proj, null, null, null)?.use { c ->
                    while (c.moveToNext() && out.length() < maxFiles) {
                        val docId = c.getString(0) ?: continue
                        val name = c.getString(1) ?: "item"
                        val mime = c.getString(2) ?: ""
                        if (mime == DocumentsContract.Document.MIME_TYPE_DIR) {
                            val subRel = if (relDir.isEmpty()) name else "$relDir/$name"
                            walk(docId, subRel, depth + 1)
                        } else {
                            val ext = name.substringAfterLast('.', "").lowercase()
                            if (wantExts.contains(ext) ||
                                (kind == "video" && mime.startsWith("video/")) ||
                                ((kind == "music" || kind == "audio") && mime.startsWith("audio/"))
                            ) {
                                val docUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, docId)
                                val encU = URLEncoder.encode(docUri.toString(), "UTF-8")
                                val encN = URLEncoder.encode(name, "UTF-8")
                                val encD = URLEncoder.encode(relDir.ifEmpty { rootName }, "UTF-8")
                                out.put("https://$APP_HOST$MEDIA_PROXY_PATH?u=$encU&name=$encN&dir=$encD")
                            }
                        }
                    }
                }
            }
            walk(rootDocId, rootName, 0)
        } catch (e: Exception) {
            Log.e(TAG, "scanTreeDocuments failed", e)
        }
        return out
    }

    private fun getLanIfacesJson(): JSONArray {
        val arr = JSONArray()
        try {
            val ifaces = NetworkInterface.getNetworkInterfaces()
            while (ifaces != null && ifaces.hasMoreElements()) {
                val ni = ifaces.nextElement()
                if (!ni.isUp || ni.isLoopback) continue
                val addrs = ni.inetAddresses
                while (addrs.hasMoreElements()) {
                    val addr = addrs.nextElement()
                    if (addr is Inet4Address && !addr.isLoopbackAddress) {
                        val ip = addr.hostAddress ?: continue
                        val nm = ni.displayName ?: ni.name ?: "lan"
                        val kind = when {
                            nm.contains("ap", ignoreCase = true) || ip.startsWith("192.168.43.") || ip.startsWith("192.168.137.") -> "hotspot"
                            nm.contains("bt", ignoreCase = true) || nm.contains("bnep", ignoreCase = true) -> "bluetooth"
                            else -> "wifi"
                        }
                        arr.put(JSONObject().put("name", nm).put("ip", ip).put("address", ip).put("kind", kind))
                    }
                }
            }
        } catch (_: Exception) { }
        return arr
    }

    private fun deliverGeo() {
        try {
            val lm = getSystemService(Context.LOCATION_SERVICE) as android.location.LocationManager
            var loc: android.location.Location? = null
            try { loc = lm.getLastKnownLocation(android.location.LocationManager.GPS_PROVIDER) } catch (_: Exception) {}
            if (loc == null) try { loc = lm.getLastKnownLocation(android.location.LocationManager.NETWORK_PROVIDER) } catch (_: Exception) {}
            if (loc != null) { evalGeo(loc.latitude, loc.longitude); return }
            val providers = try {
                lm.allProviders.filter { p -> try { lm.isProviderEnabled(p) } catch (_: Exception) { false } }
            } catch (_: Exception) { emptyList() }
            val provider = when {
                providers.contains(android.location.LocationManager.GPS_PROVIDER) -> android.location.LocationManager.GPS_PROVIDER
                providers.contains(android.location.LocationManager.NETWORK_PROVIDER) -> android.location.LocationManager.NETWORK_PROVIDER
                else -> null
            }
            if (provider == null) { evalGeo(null, null); return }
            val done = AtomicBoolean(false)
            val lsn = object : android.location.LocationListener {
                override fun onLocationChanged(l: android.location.Location) {
                    if (done.compareAndSet(false, true)) {
                        try { lm.removeUpdates(this) } catch (_: Exception) {}
                        evalGeo(l.latitude, l.longitude)
                    }
                }
            }
            Handler(Looper.getMainLooper()).postDelayed({
                if (done.compareAndSet(false, true)) {
                    try { lm.removeUpdates(lsn) } catch (_: Exception) {}
                    evalGeo(null, null)
                }
            }, 9000L)
            lm.requestLocationUpdates(provider, 0L, 0f, lsn, Looper.getMainLooper())
        } catch (_: Exception) {
            evalGeo(null, null)
        }
    }

    private fun evalGeo(lat: Double?, lon: Double?) {
        try {
            val js = if (lat != null && lon != null)
                "window.__esmairoGeoDone && window.__esmairoGeoDone({lat:$lat,lon:$lon});"
            else
                "window.__esmairoGeoDone && window.__esmairoGeoDone(null);"
            webView?.post { webView?.evaluateJavascript(js, null) }
        } catch (_: Exception) { }
    }

    private fun execRootCmd(cmd: String): Boolean {
        return try {
            val p = Runtime.getRuntime().exec(arrayOf("su", "-c", cmd))
            p.waitFor() == 0
        } catch (_: Exception) { false }
    }

    private fun performPower(action: String): JSONObject {
        val out = JSONObject()
        try {
            var ok = false
            var reason = ""
            when (action) {
                "shutdown" -> {
                    ok = execRootCmd("reboot -p") || execRootCmd("svc power shutdown")
                    if (!ok) reason = "need_root"
                }
                "restart" -> {
                    ok = execRootCmd("reboot")
                    if (!ok) reason = "need_root"
                }
                "sleep" -> {
                    ok = try {
                        val p = Runtime.getRuntime().exec(arrayOf("input", "keyevent", "KEYCODE_SLEEP"))
                        p.waitFor() == 0
                    } catch (_: Exception) { false }
                    if (!ok) reason = "blocked"
                }
                else -> reason = "unknown"
            }
            out.put("ok", ok).put("reason", reason)
        } catch (e: Exception) {
            out.put("ok", false).put("reason", e.message ?: "error")
        }
        return out
    }

    private fun linkSessionValid(token: String): Boolean {
        val at = linkTokens[token] ?: return false
        val age = System.currentTimeMillis() - at
        if (age < 0L || age >= 60L * 60L * 1000L) {
            linkTokens.remove(token, at)
            return false
        }
        return true
    }

    private fun linkStatusObj(): JSONObject {
        val clients = JSONArray()
        for ((token, at) in linkTokens) if (linkSessionValid(token)) clients.put(JSONObject().put("at", at))
        return JSONObject()
            .put("running", linkRunning)
            .put("port", linkPort)
            .put("pin", linkPin)
            .put("name", Build.MODEL ?: "Android Phone")
            .put("platform", "android")
            .put("ifaces", getLanIfacesJson())
            .put("peers", linkTokens.size)
            .put("clients", clients)
    }

    private fun startLinkServer(reqPort: Int): JSONObject {
        stopLinkServer()
        val p = if (reqPort in 1024..65535) reqPort else LINK_DEFAULT_PORT
        return try {
            val ss = ServerSocket()
            ss.reuseAddress = true
            ss.bind(java.net.InetSocketAddress("0.0.0.0", p))
            linkServer = ss
            linkPort = p
            linkRunning = true
            Thread {
                while (linkRunning && !ss.isClosed) {
                    try {
                        val sock = ss.accept()
                        Thread { handleLinkClient(sock) }.start()
                    } catch (_: Exception) {
                        if (!linkRunning) break
                    }
                }
            }.apply { isDaemon = true; start() }
            linkStatusObj().put("ok", true)
        } catch (e: Exception) {
            linkRunning = false
            JSONObject().put("ok", false).put("error", e.message ?: "bind_failed")
        }
    }

    private fun stopLinkServer() {
        synchronized(linkPairLock) { linkRunning = false; linkTokens.clear() }
        try { linkServer?.close() } catch (_: Exception) { }
        linkServer = null
    }

    private fun captureFrameJpeg(maxW: Int, quality: Int): ByteArray? {
        val latch = CountDownLatch(1)
        val lock = Any()
        var bitmap: Bitmap? = null
        var abandoned = false
        // View drawing must happen on the UI thread; JPEG compression must not.
        runOnUiThread {
            var bmp: Bitmap? = null
            try {
                val v = rootFrame
                val vw = v.width.coerceAtLeast(1)
                val vh = v.height.coerceAtLeast(1)
                val targetW = maxW.coerceIn(240, 1280).coerceAtMost(vw)
                val scale = targetW.toFloat() / vw.toFloat()
                val targetH = (vh * scale).toInt().coerceAtLeast(1)
                val created = Bitmap.createBitmap(targetW, targetH, Bitmap.Config.RGB_565)
                bmp = created
                val canvas = Canvas(created)
                canvas.scale(scale, scale)
                v.draw(canvas)
                synchronized(lock) {
                    if (abandoned) created.recycle() else bitmap = created
                }
                bmp = null
            } catch (_: Exception) {
                bmp?.recycle()
            } finally {
                latch.countDown()
            }
        }
        val completed = try { latch.await(1200, TimeUnit.MILLISECONDS) } catch (_: InterruptedException) {
            Thread.currentThread().interrupt()
            false
        }
        val frame = synchronized(lock) {
            if (!completed) {
                abandoned = true
                bitmap?.recycle()
                bitmap = null
            }
            bitmap
        } ?: return null
        return try {
            val out = ByteArrayOutputStream()
            if (frame.compress(Bitmap.CompressFormat.JPEG, quality.coerceIn(20, 88), out)) out.toByteArray() else null
        } catch (_: Exception) {
            null
        } finally {
            frame.recycle()
        }
    }

    private fun handleLinkClient(sock: Socket) {
        try {
            sock.soTimeout = 5000
            val ins = BufferedInputStream(sock.getInputStream())
            val out = sock.getOutputStream()
            val headerBytes = ByteArrayOutputStream()
            var prev = 0
            while (headerBytes.size() < 32768) {
                val b = ins.read()
                if (b < 0) break
                headerBytes.write(b)
                if (b == '\n'.code && prev == '\r'.code) {
                    val s = headerBytes.toString("ISO-8859-1")
                    if (s.endsWith("\r\n\r\n")) break
                }
                prev = b
            }
            val headStr = headerBytes.toString("ISO-8859-1")
            val lines = headStr.split("\r\n")
            if (lines.isEmpty()) { sock.close(); return }
            val parts = lines[0].split(" ")
            if (parts.size < 2) { sock.close(); return }
            val method = parts[0].uppercase()
            val fullTarget = parts[1]
            val qIdx = fullTarget.indexOf('?')
            val path = if (qIdx >= 0) fullTarget.substring(0, qIdx) else fullTarget
            val queryStr = if (qIdx >= 0) fullTarget.substring(qIdx + 1) else ""
            val query = mutableMapOf<String, String>()
            if (queryStr.isNotEmpty()) {
                for (pair in queryStr.split("&")) {
                    val eq = pair.indexOf('=')
                    if (eq > 0) query[pair.substring(0, eq)] = URLDecoder.decode(pair.substring(eq + 1), "UTF-8")
                }
            }
            val headers = mutableMapOf<String, String>()
            for (i in 1 until lines.size) {
                val ln = lines[i]
                val col = ln.indexOf(':')
                if (col > 0) headers[ln.substring(0, col).trim().lowercase()] = ln.substring(col + 1).trim()
            }
            val contentLen = headers["content-length"]?.toIntOrNull()?.coerceIn(0, 262144) ?: 0
            val bodyBuf = ByteArray(contentLen)
            var got = 0
            while (got < contentLen) {
                val n = ins.read(bodyBuf, got, contentLen - got)
                if (n <= 0) break
                got += n
            }
            val bodyStr = String(bodyBuf, 0, got, Charsets.UTF_8)

            fun send(code: Int, status: String, mime: String, data: ByteArray) {
                val hdr = "HTTP/1.1 $code $status\r\n" +
                    "Content-Type: $mime\r\n" +
                    "Content-Length: ${data.size}\r\n" +
                    "Access-Control-Allow-Origin: *\r\n" +
                    "Access-Control-Allow-Headers: Content-Type, Authorization\r\n" +
                    "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n" +
                    "Cache-Control: no-store\r\n" +
                    "Connection: close\r\n\r\n"
                out.write(hdr.toByteArray(Charsets.ISO_8859_1))
                out.write(data)
                out.flush()
            }
            fun sendJson(code: Int, obj: JSONObject) =
                send(code, if (code == 200) "OK" else "Error", "application/json; charset=utf-8", obj.toString().toByteArray(Charsets.UTF_8))

            if (method == "OPTIONS") { send(204, "No Content", "text/plain", ByteArray(0)); sock.close(); return }

            if (path == "/api/ping") {
                sendJson(200, JSONObject()
                    .put("ok", true)
                    .put("app", "ESMAIRO-Link")
                    .put("version", "2.9.0")
                    .put("platform", "android")
                    .put("name", Build.MODEL ?: "Android"))
                sock.close(); return
            }

            if (path == "/api/pair" && method == "POST") {
                val ip = sock.inetAddress?.hostAddress ?: "unknown"
                val now = System.currentTimeMillis()
                val fails = linkFailMap.computeIfAbsent(ip) { mutableListOf() }
                val j = try { JSONObject(bodyStr) } catch (_: Exception) { JSONObject() }
                val pinTry = j.optString("pin", "").trim()
                // Serialize each IP's check and increment so concurrent requests
                // cannot all pass the same pre-increment rate-limit check.
                var limited = false
                val tok = synchronized(fails) {
                    fails.removeAll { now - it > 60000L }
                    if (fails.size >= 5) {
                        limited = true
                        null
                    } else {
                        val result = synchronized(linkPairLock) {
                            if (!linkRunning || pinTry != linkPin) null else {
                                val bytes = ByteArray(18)
                                linkRng.nextBytes(bytes)
                                Base64.encodeToString(bytes, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING).also { linkTokens[it] = now }
                            }
                        }
                        if (result == null) fails.add(now) else fails.clear()
                        result
                    }
                }
                if (tok == null) {
                    sendJson(if (limited) 429 else 401, JSONObject().put("ok", false).put("error", if (limited) "rate_limited" else "bad_pin"))
                    sock.close(); return
                }
                sendJson(200, JSONObject()
                    .put("ok", true)
                    .put("token", tok)
                    .put("name", Build.MODEL ?: "Android")
                    .put("platform", "android")
                    .put("w", rootFrame.width.coerceAtLeast(1))
                    .put("h", rootFrame.height.coerceAtLeast(1)))
                sock.close(); return
            }

            val authHdr = headers["authorization"] ?: ""
            val tok = if (authHdr.startsWith("Bearer ", true)) authHdr.substring(7).trim() else (query["t"] ?: "")
            if (tok.isEmpty() || !linkSessionValid(tok)) {
                sendJson(401, JSONObject().put("ok", false).put("error", "unauthorized"))
                sock.close(); return
            }

            when (path) {
                "/api/unpair" -> {
                    if (method != "POST") sendJson(405, JSONObject().put("ok", false).put("error", "method_not_allowed"))
                    else { synchronized(linkPairLock) { linkTokens.remove(tok) }; sendJson(200, JSONObject().put("ok", true)) }
                }
                "/api/info" -> {
                    sendJson(200, JSONObject()
                        .put("ok", true)
                        .put("name", Build.MODEL ?: "Android")
                        .put("platform", "android")
                        .put("w", rootFrame.width.coerceAtLeast(1))
                        .put("h", rootFrame.height.coerceAtLeast(1)))
                }
                "/api/frame" -> {
                    val maxW = query["w"]?.toIntOrNull() ?: 720
                    val q = query["q"]?.toIntOrNull() ?: 60
                    val jpg = captureFrameJpeg(maxW, q)
                    if (!linkSessionValid(tok)) sendJson(401, JSONObject().put("ok", false).put("error", "unauthorized"))
                    else if (jpg != null) send(200, "OK", "image/jpeg", jpg)
                    else sendJson(503, JSONObject().put("ok", false).put("error", "frame_unavailable"))
                }
                "/api/clip" -> {
                    if (method != "GET" && method != "POST") {
                        sendJson(405, JSONObject().put("ok", false).put("error", "method_not_allowed"))
                    } else {
                        val text = if (method == "POST") try { JSONObject(bodyStr).optString("text", "") } catch (_: Exception) { "" } else ""
                        val latch = CountDownLatch(1)
                        val abandoned = java.util.concurrent.atomic.AtomicBoolean(false)
                        var result = ""
                        var applied = false
                        runOnUiThread {
                            try {
                                synchronized(linkPairLock) {
                                    if (!abandoned.get() && linkSessionValid(tok)) {
                                        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                        if (method == "POST") cm.setPrimaryClip(ClipData.newPlainText("ESMAIRO Link", text))
                                        else result = cm.primaryClip?.getItemAt(0)?.text?.toString() ?: ""
                                        applied = true
                                    }
                                }
                            } catch (_: Exception) { } finally { latch.countDown() }
                        }
                        val completed = try { latch.await(1200, TimeUnit.MILLISECONDS) } catch (_: InterruptedException) {
                            Thread.currentThread().interrupt(); false
                        }
                        if (!completed) abandoned.set(true)
                        when {
                            !linkSessionValid(tok) -> sendJson(401, JSONObject().put("ok", false).put("error", "unauthorized"))
                            !completed || !applied -> sendJson(503, JSONObject().put("ok", false).put("error", "clipboard_unavailable"))
                            method == "GET" -> sendJson(200, JSONObject().put("ok", true).put("text", result))
                            else -> sendJson(200, JSONObject().put("ok", true))
                        }
                    }
                }
                "/api/power" -> {
                    if (method != "POST") sendJson(405, JSONObject().put("ok", false).put("error", "method_not_allowed"))
                    else if (!linkSessionValid(tok)) sendJson(401, JSONObject().put("ok", false).put("error", "unauthorized"))
                    else {
                        val j = try { JSONObject(bodyStr) } catch (_: Exception) { JSONObject() }
                        sendJson(200, performPower(j.optString("action", "")))
                    }
                }
                "/api/input" -> {
                    val j = try { JSONObject(bodyStr) } catch (_: Exception) { JSONObject() }
                    val t = j.optString("type", j.optString("t", ""))
                    val nx = j.optDouble("x", 0.5).coerceIn(0.0, 1.0).toFloat()
                    val ny = j.optDouble("y", 0.5).coerceIn(0.0, 1.0).toFloat()
                    runOnUiThread {
                        if (!linkSessionValid(tok)) return@runOnUiThread
                        try {
                            val px = nx * rootFrame.width.coerceAtLeast(1)
                            val py = ny * rootFrame.height.coerceAtLeast(1)
                            val ts = SystemClock.uptimeMillis()
                            when (t) {
                                "click" -> {
                                    val d = MotionEvent.obtain(ts, ts, MotionEvent.ACTION_DOWN, px, py, 0)
                                    val u = MotionEvent.obtain(ts, ts + 25, MotionEvent.ACTION_UP, px, py, 0)
                                    rootFrame.dispatchTouchEvent(d)
                                    rootFrame.dispatchTouchEvent(u)
                                    d.recycle(); u.recycle()
                                }
                                "down" -> {
                                    val d = MotionEvent.obtain(ts, ts, MotionEvent.ACTION_DOWN, px, py, 0)
                                    rootFrame.dispatchTouchEvent(d); d.recycle()
                                }
                                "move" -> {
                                    val m = MotionEvent.obtain(ts, ts, MotionEvent.ACTION_MOVE, px, py, 0)
                                    rootFrame.dispatchTouchEvent(m); m.recycle()
                                }
                                "up" -> {
                                    val u = MotionEvent.obtain(ts, ts, MotionEvent.ACTION_UP, px, py, 0)
                                    rootFrame.dispatchTouchEvent(u); u.recycle()
                                }
                                "text" -> {
                                    val txt = j.optString("text", "")
                                    if (txt.isNotEmpty()) {
                                        val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                        cm.setPrimaryClip(ClipData.newPlainText("ESMAIRO Link", txt))
                                        Toast.makeText(this@HubWebActivity, "Text copied", Toast.LENGTH_SHORT).show()
                                    }
                                }
                            }
                        } catch (_: Exception) { }
                    }
                    sendJson(200, JSONObject().put("ok", true))
                }
                else -> sendJson(404, JSONObject().put("ok", false).put("error", "not_found"))
            }
        } catch (_: Exception) {
        } finally {
            try { sock.close() } catch (_: Exception) { }
        }
    }

    private fun resolveDisplayName(uri: Uri): String {
        try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst() && !c.isNull(0)) {
                    val nm = c.getString(0)
                    if (!nm.isNullOrBlank()) return nm
                }
            }
        } catch (_: Exception) { }
        return uri.lastPathSegment?.substringAfterLast('/') ?: "media"
    }

    private fun resolvePick(id: String, jsonLiteral: String) {
        val safeId = JSONObject.quote(id)
        webView?.post {
            webView?.evaluateJavascript("window.__esmairoPickDone && window.__esmairoPickDone($safeId, $jsonLiteral);", null)
        }
    }

    // Deliver external requests once, after the web app is ready, without putting
    // phone numbers or message text in a WebView URL or browser history.
    private var pendingCommsIntent: String? = null
    private var pendingShortcutTab: String? = null
    @Synchronized private fun queueShortcutTab(tab: String) { pendingShortcutTab = tab }
    @Synchronized private fun takeShortcutTab(): String {
        val value = pendingShortcutTab ?: ""
        pendingShortcutTab = null
        return value
    }
    @Synchronized private fun takeCommsIntent(): String {
        val value = pendingCommsIntent ?: "null"
        pendingCommsIntent = null
        return value
    }
    @Synchronized private fun queueCommsIntent(input: Intent?): Boolean {
        if (input == null) return false
        val action = input.action ?: return false
        val uri = input.data
        val scheme = uri?.scheme?.lowercase() ?: ""
        val isDial = (action == Intent.ACTION_DIAL || action == Intent.ACTION_VIEW) && (scheme == "tel" || action == Intent.ACTION_DIAL && scheme.isEmpty())
        val isSms = (action == Intent.ACTION_SENDTO || action == Intent.ACTION_SEND) && scheme in listOf("sms", "smsto")
        if (!isDial && !isSms) return false
        val number = (uri?.schemeSpecificPart ?: "").substringBefore('?').take(128)
        val queryBody = runCatching { Uri.parse("?" + (uri?.schemeSpecificPart ?: "").substringAfter('?', "")).getQueryParameter("body") }.getOrNull()
        val body = if (isSms) (input.getStringExtra("sms_body") ?: queryBody ?: "").take(10000) else ""
        pendingCommsIntent = JSONObject().put("tool", if (isDial) "esphone" else "essms")
            .put("number", number).put("body", body).toString()
        return true
    }

    // Preserve old explicit alias intents without advertising additional launcher entries.
    private fun moduleAliasTab(input: Intent?): String? = when (input?.component?.className) {
        "$packageName.MessagesLauncher" -> "essms"
        "$packageName.PhoneLauncher" -> "esphone"
        "$packageName.BrowserLauncher" -> "browser"
        "$packageName.DownloadsLauncher" -> "downloads"
        else -> null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        queueCommsIntent(intent)
        SmsSpamScheduler.reschedule(this)

        val darkBg = Color.parseColor(DEFAULT_DARK_BG)
        window.statusBarColor = darkBg
        window.navigationBarColor = darkBg
        window.decorView.setBackgroundColor(darkBg)

        rootFrame = FrameLayout(this).apply { setBackgroundColor(darkBg) }
        setContentView(rootFrame)

        assetLoader = WebViewAssetLoader.Builder()
            .setDomain(APP_HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val wv = webView
                val inBrowser = inlineBrowser
                if (inlineBrowserBox?.visibility == View.VISIBLE && inBrowser != null && inBrowser.canGoBack()) { inBrowser.goBack(); return }
                if (customView != null) {
                    wv?.webChromeClient?.onHideCustomView()
                    return
                }
                if (wv == null) {
                    finish()
                    return
                }
                wv.evaluateJavascript("(function(){try{return window.__esmairoHandleBack?window.__esmairoHandleBack():'exit';}catch(e){return 'exit';}})()") { res ->
                    val clean = (res ?: "").trim().trim('"')
                    if (clean == "shortcut_exit") {
                        if (!moveTaskToBack(true)) finish()
                    } else if (clean == "exit") {
                        if (!isDefaultHomeLauncher()) finish()
                    } else if (clean == "webview_back" && wv.canGoBack()) {
                        wv.goBack()
                    }
                }
            }
        })

        // Warm installed apps cache on background thread so JS startup is instant (<1ms)
        preloadInstalledAppsAsync()

        // v2.16: re-validate stored license online on boot (30-day grace / clock-tamper policy)
        licenseExecutor.execute { try { LicenseStore.revalidate(applicationContext) } catch (_: Exception) { } }

        val aliasTab = moduleAliasTab(intent)
        val startTab = aliasTab ?: intent.getStringExtra(EXTRA_TAB) ?: ""
        val shortcut = (aliasTab != null || intent.action?.startsWith("com.esmairo.hub.OPEN_") == true) && startTab.matches(Regex("[a-z][a-z0-9_]{0,39}"))
        intent.removeExtra(EXTRA_TAB)
        val targetUrl = if (startTab.isNotBlank()) "$BASE_URL?tab=$startTab" + (if (shortcut) "&shortcut=1" else "") else BASE_URL
        mountWebView(targetUrl)
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun mountWebView(targetUrl: String) {
        try {
            webView?.let { old ->
                rootFrame.removeView(old)
                old.destroy()
            }
        } catch (_: Exception) { }

        val darkBg = Color.parseColor(DEFAULT_DARK_BG)
        val wv = WebView(this).apply {
            setBackgroundColor(darkBg)
            overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS
            isVerticalScrollBarEnabled = true
            isHorizontalScrollBarEnabled = false
        }
        webView = wv
        rootFrame.addView(
            wv,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )

        wv.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW // LAN remote-control fetch() from https app origin must not be blocked
            useWideViewPort = true
            loadWithOverviewMode = false
            textZoom = 100
            cacheMode = WebSettings.LOAD_DEFAULT
            setSupportMultipleWindows(false)
            userAgentString = "$userAgentString ESMAIROHubAndroid/2.15"
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try { wv.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_BOUND, true) } catch (_: Exception) { }
        }

        wv.addJavascriptInterface(AndroidHubBridge(), "EsmairoAndroidHub")

        wv.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
            if (url.startsWith("data:")) {
                saveDataUrl(url, URLUtil.guessFileName(url, contentDisposition, mimeType))
            } else if (url.startsWith("blob:")) {
                Toast.makeText(this, "Preparing download…", Toast.LENGTH_SHORT).show()
            } else {
                val i = Intent(this, DownloadManagerActivity::class.java)
                i.putExtra("url", url)
                startActivity(i)
            }
        }

        wv.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(cm: ConsoleMessage?): Boolean {
                if (cm != null && cm.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    Log.e(TAG, "JS ERROR [${cm.sourceId()}:${cm.lineNumber()}] ${cm.message()}")
                }
                return super.onConsoleMessage(cm)
            }

            override fun onShowFileChooser(
                view: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = filePathCallback
                return try {
                    val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    fileChooserCallback?.onReceiveValue(null)
                    fileChooserCallback = null
                    false
                }
            }

            override fun onJsAlert(view: WebView?, url: String?, message: String?, result: JsResult?): Boolean {
                AlertDialog.Builder(this@HubWebActivity)
                    .setTitle(R.string.app_name)
                    .setMessage(message ?: "")
                    .setPositiveButton(android.R.string.ok) { _, _ -> result?.confirm() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }

            override fun onJsConfirm(view: WebView?, url: String?, message: String?, result: JsResult?): Boolean {
                AlertDialog.Builder(this@HubWebActivity)
                    .setTitle(R.string.app_name)
                    .setMessage(message ?: "")
                    .setPositiveButton(android.R.string.ok) { _, _ -> result?.confirm() }
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result?.cancel() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }

            override fun onJsPrompt(
                view: WebView?,
                url: String?,
                message: String?,
                defaultValue: String?,
                result: JsPromptResult?
            ): Boolean {
                val input = EditText(this@HubWebActivity).apply {
                    setText(defaultValue ?: "")
                    setSelection(text.length)
                    setPadding(42, 28, 42, 28)
                }
                AlertDialog.Builder(this@HubWebActivity)
                    .setTitle(message ?: getString(R.string.app_name))
                    .setView(input)
                    .setPositiveButton(android.R.string.ok) { _, _ -> result?.confirm(input.text.toString()) }
                    .setNegativeButton(android.R.string.cancel) { _, _ -> result?.cancel() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }

            override fun onShowCustomView(view: View?, callback: CustomViewCallback?) {
                if (customView != null) {
                    callback?.onCustomViewHidden()
                    return
                }
                customView = view
                customCallback = callback
                rootFrame.addView(
                    view,
                    FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                )
                webView?.visibility = View.GONE
                applyImmersiveMode(true, true)
            }

            override fun onHideCustomView() {
                customView?.let { rootFrame.removeView(it) }
                customView = null
                customCallback?.onCustomViewHidden()
                customCallback = null
                webView?.visibility = View.VISIBLE
                applyImmersiveMode(false, false)
            }
        }

        wv.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val uri = request.url
                if (uri.scheme == "https" && uri.host == APP_HOST && uri.path == "/__esmairo_contact_photo") {
                    val id = uri.getQueryParameter("id")?.toLongOrNull()
                    if (id == null || id <= 0 || checkSelfPermission(android.Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED)
                        return WebResourceResponse("text/plain", "utf-8", 404, "Not Found", mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(ByteArray(0)))
                    return try {
                        val contactUri = android.content.ContentUris.withAppendedId(ContactsContract.Contacts.CONTENT_URI, id)
                        val input = ContactsContract.Contacts.openContactPhotoInputStream(contentResolver, contactUri)
                        if (input == null) WebResourceResponse("text/plain", "utf-8", 404, "Not Found", mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(ByteArray(0)))
                        else WebResourceResponse("image/jpeg", null, 200, "OK", mapOf("Cache-Control" to "no-store", "X-Content-Type-Options" to "nosniff"), input)
                    } catch (_: Exception) { WebResourceResponse("text/plain", "utf-8", 404, "Not Found", mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(ByteArray(0))) }
                }
                if (uri.host == APP_HOST && uri.path == MEDIA_PROXY_PATH) {
                    return serveContentUri(uri, request)
                }
                if (uri.host == APP_HOST && uri.path == APP_ICON_PATH) {
                    return serveAppIcon(uri)
                }
                if (uri.host == APP_HOST && uri.path == WALLPAPER_PROXY_PATH) {
                    return serveWallpaper()
                }
                if (uri.host == APP_HOST && uri.path == "/assets/hub/android-shim.js") {
                    return WebResourceResponse(
                        "application/javascript",
                        "utf-8",
                        200,
                        "OK",
                        mapOf("Cache-Control" to "no-store"),
                        ByteArrayInputStream(buildApiShimJs().toByteArray(Charsets.UTF_8))
                    )
                }
                if (uri.host == APP_HOST && uri.path == "/assets/hub/index.html") {
                    return try {
                        val raw = assets.open("hub/index.html").bufferedReader().use { it.readText() }
                        val idx = raw.indexOf("<script")
                        val out = if (idx >= 0) {
                            raw.substring(0, idx) + "<script src=\"android-shim.js\"></script>" + raw.substring(idx)
                        } else {
                            "<script src=\"android-shim.js\"></script>" + raw
                        }
                        WebResourceResponse(
                            "text/html",
                            "utf-8",
                            200,
                            "OK",
                            mapOf("Cache-Control" to "no-store"),
                            ByteArrayInputStream(out.toByteArray(Charsets.UTF_8))
                        )
                    } catch (e: Exception) {
                        Log.e(TAG, "index.html load failed", e)
                        assetLoader.shouldInterceptRequest(uri)
                    }
                }
                return assetLoader.shouldInterceptRequest(uri)
            }

            override fun onReceivedError(
                view: WebView,
                request: WebResourceRequest,
                error: WebResourceError
            ) {
                if (request.isForMainFrame) {
                    Log.e(TAG, "Main frame load error: ${error.errorCode} ${error.description}")
                    showDarkFallback("Load error (${error.errorCode}): ${error.description}")
                }
            }

            override fun onRenderProcessGone(view: WebView?, detail: RenderProcessGoneDetail?): Boolean {
                Log.e(TAG, "WebView render process gone! didCrash=${detail?.didCrash()}")
                if (recoverCount < 3) {
                    recoverCount++
                    runOnUiThread {
                        Toast.makeText(this@HubWebActivity, "Recovering ESMAIRO Hub…", Toast.LENGTH_SHORT).show()
                        mountWebView(BASE_URL)
                    }
                } else {
                    runOnUiThread {
                        // The failed WebView cannot render even the recovery page.
                        mountWebView(BASE_URL)
                        showDarkFallback("Display renderer stopped. Tap Reload to restart.")
                    }
                }
                return true
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url.toString()
                if (u.startsWith("https://$APP_HOST/")) return false
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, request.url))
                    true
                } catch (_: Exception) {
                    false
                }
            }
        }

        wv.loadUrl(targetUrl)
    }

    private fun showDarkFallback(message: String) {
        val safeMsg = message.replace("<", "&lt;").replace(">", "&gt;")
        val html = """
            <!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
            <style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#070d19;color:#eff4ff;font-family:system-ui,sans-serif;padding:20px;box-sizing:border-box}
            .c{max-width:420px;width:100%;background:#0e1628;border:1px solid rgba(148,163,184,.25);border-radius:16px;padding:22px;text-align:center}
            h2{margin:0 0 10px;font-size:18px;color:#38bdf8}p{margin:0 0 18px;font-size:13px;color:#8ea0c0;word-break:break-word}
            a{display:inline-block;padding:10px 20px;border-radius:10px;background:#2563eb;color:#fff;text-decoration:none;font-weight:700}</style></head>
            <body><div class="c"><h2>ESMAIRO Hub</h2><p>$safeMsg</p><a href="$BASE_URL">Reload</a></div></body></html>
        """.trimIndent()
        webView?.loadDataWithBaseURL(BASE_URL, html, "text/html", "UTF-8", null)
    }

    override fun onResume() {
        super.onResume()
        applyLauncherNavigation()
        registerSmsObserver()
        mainHandler.post(smsChanged)
        webView?.post { webView?.evaluateJavascript("window.__esmairoPhoneChanged && window.__esmairoPhoneChanged();", null) }
        try { ReminderScheduler.save(applicationContext, ReminderScheduler.load(applicationContext)) } catch (_: Exception) { }
        monRunning = true
        mainHandler.post(monRunnable)
        refreshBrandingOnline()
    }

    override fun onPause() {
        unregisterSmsObserver()
        try { CookieManager.getInstance().flush() } catch (_: Exception) { }
        monRunning = false
        mainHandler.removeCallbacks(monRunnable)
        super.onPause()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        try {
            val aliasTab = moduleAliasTab(intent)
            val extraTab = aliasTab ?: intent.getStringExtra(EXTRA_TAB)
            intent.removeExtra(EXTRA_TAB)
            if (queueCommsIntent(intent)) {
                webView?.post { webView?.evaluateJavascript("window.__esmairoConsumeCommsIntent&&window.__esmairoConsumeCommsIntent();", null) }
                return
            }
            val isHome = intent.hasCategory(Intent.CATEGORY_HOME) || intent.action == Intent.ACTION_MAIN
            when {
                !extraTab.isNullOrBlank() -> {
                    queueShortcutTab(extraTab)
                    val shortcut = (aliasTab != null || intent.action?.startsWith("com.esmairo.hub.OPEN_") == true) && extraTab.matches(Regex("[a-z][a-z0-9_]{0,39}"))
                    val root = if (shortcut) JSONObject.quote(extraTab) else "null"
                    webView?.post { webView?.evaluateJavascript("window.__esmairoShortcutRoot=$root;window.__esmairoConsumeShortcut&&window.__esmairoConsumeShortcut();", null) }
                }
                isHome -> webView?.post {
                    webView?.evaluateJavascript("window.__esmairoShortcutRoot=null;window.__esmairoGoHome&&window.__esmairoGoHome();", null)
                }
            }
        } catch (_: Exception) { }
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= ComponentCallbacks2.TRIM_MEMORY_RUNNING_MODERATE || level == ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN) {
            iconCache.evictAll()
            if (level >= ComponentCallbacks2.TRIM_MEMORY_BACKGROUND) {
                runOnUiThread { try { webView?.clearCache(false) } catch (_: Exception) { } }
            }
        }
    }

    private fun serveContentUri(proxyUri: Uri, request: WebResourceRequest): WebResourceResponse? {
        return try {
            // Uri.getQueryParameter() ALREADY decodes once! Do NOT call URLDecoder.decode() a second time
            // or Document URIs like primary%3AMusic%2Fsong.mp3 break into invalid primary:Music/song.mp3!
            val rawTarget = proxyUri.getQueryParameter("u") ?: return null
            val target = Uri.parse(rawTarget)
            if (target.scheme != "content") {
                Log.e(TAG, "serveContentUri rejected non-content scheme: ${target.scheme}")
                return null
            }
            val nameHint = proxyUri.getQueryParameter("name") ?: ""
            val extFromName = nameHint.substringAfterLast('.', "").lowercase()
            val explicitMime = when (extFromName) {
                "mp3" -> "audio/mpeg"
                "m4a", "alac" -> "audio/mp4"
                "aac" -> "audio/aac"
                "flac" -> "audio/flac"
                "wav" -> "audio/wav"
                "ogg" -> "audio/ogg"
                "opus" -> "audio/opus"
                "amr" -> "audio/amr"
                "mid", "midi" -> "audio/midi"
                "mp4", "m4v" -> "video/mp4"
                "webm" -> "video/webm"
                "mkv" -> "video/x-matroska"
                "mov" -> "video/quicktime"
                "avi" -> "video/x-msvideo"
                "3gp" -> "video/3gpp"
                "ogv" -> "video/ogg"
                "ts", "m2ts", "mts" -> "video/mp2t"
                else -> null
            }
            val resolvedType = try { contentResolver.getType(target) } catch (_: Exception) { null }
            val mime = (if (!resolvedType.isNullOrBlank() && resolvedType != "application/octet-stream") resolvedType else null)
                ?: explicitMime
                ?: (if (extFromName.isNotEmpty()) MimeTypeMap.getSingleton().getMimeTypeFromExtension(extFromName) else null)
                ?: MimeTypeMap.getSingleton().getMimeTypeFromExtension(
                    MimeTypeMap.getFileExtensionFromUrl(target.toString()).lowercase()
                )
                ?: "application/octet-stream"

            var totalLen = -1L
            try {
                contentResolver.query(target, arrayOf(OpenableColumns.SIZE), null, null, null)?.use { c ->
                    if (c.moveToFirst() && !c.isNull(0)) totalLen = c.getLong(0)
                }
            } catch (_: Exception) { }
            if (totalLen <= 0L) {
                try {
                    contentResolver.openAssetFileDescriptor(target, "r")?.use { afd ->
                        if (afd.length > 0L) totalLen = afd.length
                    }
                } catch (_: Exception) { }
            }

            val baseHeaders = mutableMapOf(
                "Accept-Ranges" to "bytes",
                "Access-Control-Allow-Origin" to "*",
                "Content-Disposition" to "inline"
            )

            val rangeHdr = request.requestHeaders["Range"] ?: request.requestHeaders["range"]
            if (rangeHdr != null && rangeHdr.startsWith("bytes=") && totalLen > 0) {
                val spec = rangeHdr.removePrefix("bytes=").split("-").map { it.trim() }
                val start = spec.getOrNull(0)?.toLongOrNull() ?: 0L
                val endReq = spec.getOrNull(1)?.toLongOrNull() ?: (totalLen - 1L)
                val end = endReq.coerceIn(start, totalLen - 1L)
                val len = (end - start + 1L).coerceAtLeast(0L)
                val stream = contentResolver.openInputStream(target) ?: return null
                var toSkip = start
                while (toSkip > 0) {
                    val skipped = stream.skip(toSkip)
                    if (skipped <= 0) {
                        if (stream.read() == -1) break
                        toSkip--
                    } else toSkip -= skipped
                }
                val bounded = object : InputStream() {
                    private var rem = len
                    override fun read(): Int {
                        if (rem <= 0) return -1
                        val b = stream.read()
                        if (b >= 0) rem--
                        return b
                    }
                    override fun read(b: ByteArray, off: Int, l: Int): Int {
                        if (rem <= 0) return -1
                        val n = stream.read(b, off, minOf(l.toLong(), rem).toInt())
                        if (n > 0) rem -= n
                        return n
                    }
                    override fun close() = stream.close()
                }
                baseHeaders["Content-Range"] = "bytes $start-$end/$totalLen"
                baseHeaders["Content-Length"] = len.toString()
                WebResourceResponse(mime, null, 206, "Partial Content", baseHeaders, bounded)
            } else {
                val stream = contentResolver.openInputStream(target) ?: return null
                if (totalLen > 0) baseHeaders["Content-Length"] = totalLen.toString()
                WebResourceResponse(mime, null, 200, "OK", baseHeaders, stream)
            }
        } catch (e: Exception) {
            Log.e(TAG, "serveContentUri failed for $proxyUri", e)
            null
        }
    }

    private fun readSysTemp(path: String): Double? {
        return try {
            val raw = java.io.File(path).readText().trim().toDoubleOrNull() ?: return null
            val c = if (raw > 200) raw / 1000.0 else if (raw > 120) raw / 10.0 else raw
            if (c in 10.0..118.0) c else null
        } catch (_: Exception) { null }
    }

    private fun buildMonLiveJson(): String {
        synchronized(monLock) {
            val out = JSONObject()
            try {
                val nowMs = SystemClock.elapsedRealtime()
                val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
                if (am != null) {
                    val mi = ActivityManager.MemoryInfo()
                    am.getMemoryInfo(mi)
                    out.put("ram", JSONObject()
                        .put("total", mi.totalMem)
                        .put("avail", mi.availMem)
                        .put("used", (mi.totalMem - mi.availMem).coerceAtLeast(0L)))
                }
                if (lastDiskTotal == 0L || nowMs - lastDiskCheckMs > 30000L) {
                    val sf = StatFs(Environment.getDataDirectory().path)
                    lastDiskTotal = sf.totalBytes
                    lastDiskFree = sf.availableBytes
                    lastDiskCheckMs = nowMs
                }
                out.put("disk", JSONArray().put(
                    JSONObject().put("mount", "/data").put("size", lastDiskTotal).put("used", (lastDiskTotal - lastDiskFree).coerceAtLeast(0L))
                ))
                val bIntent = registerReceiver(null, android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED))
                val lvl = bIntent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
                val scl = bIntent?.getIntExtra(BatteryManager.EXTRA_SCALE, 100) ?: 100
                val batPct = if (lvl >= 0 && scl > 0) (lvl * 100 / scl) else -1
                val status = bIntent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
                val charging = status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL
                val batTempRaw = bIntent?.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Int.MIN_VALUE) ?: Int.MIN_VALUE
                val rawBatTemp: Double? = if (batTempRaw != Int.MIN_VALUE && batTempRaw in 50..850) batTempRaw / 10.0 else null
                if (rawBatTemp != null) lastGoodBattTemp = rawBatTemp
                val batTemp: Double? = rawBatTemp ?: lastGoodBattTemp
                if (lastAppRamBytes == 0L || nowMs - lastPssCheckMs > 60000L) {
                    try {
                        val memInfo = Debug.MemoryInfo()
                        Debug.getMemoryInfo(memInfo)
                        lastAppRamBytes = memInfo.totalPss.toLong() * 1024L
                    } catch (_: Exception) {
                        val rt = Runtime.getRuntime()
                        lastAppRamBytes = (rt.totalMemory() - rt.freeMemory()).coerceAtLeast(0L)
                    }
                    lastPssCheckMs = nowMs
                }
                out.put("appRamBytes", lastAppRamBytes)
                out.put("batt", JSONObject()
                    .put("pct", if (batPct >= 0) batPct else JSONObject.NULL)
                    .put("charging", charging)
                    .put("temp", batTemp ?: JSONObject.NULL))
                var cpuT: Double? = null
                var gpuT: Double? = readSysTemp("/sys/class/kgsl/kgsl-3d0/temp")
                val temps = mutableListOf<Double>()
                if (batTemp != null) temps.add(batTemp)
                if (!thermalZonesScanned) {
                    thermalZonesScanned = true
                    try {
                        val tzDir = java.io.File("/sys/class/thermal")
                        val zones = tzDir.listFiles { f -> f.name.startsWith("thermal_zone") } ?: emptyArray()
                        for (z in zones.take(28)) {
                            val tp = (try { java.io.File(z, "type").readText().trim().lowercase() } catch (_: Exception) { "" })
                            val zp = "${z.absolutePath}/temp"
                            if (tp.contains("cpu") || tp.contains("soc") || tp.contains("ap_") || tp.contains("tsens") || tp.contains("big") || tp.contains("little")) {
                                cachedCpuThermalPaths.add(zp)
                            } else if (tp.contains("gpu") || tp.contains("gfx") || tp.contains("mali") || tp.contains("adreno")) {
                                cachedGpuThermalPaths.add(zp)
                            }
                        }
                    } catch (_: Exception) { }
                }
                for (zp in cachedCpuThermalPaths.take(6)) {
                    val tv = readSysTemp(zp) ?: continue
                    if (cpuT == null || tv > cpuT) cpuT = tv
                    if (tv in 15.0..110.0) temps.add(tv)
                }
                for (zp in cachedGpuThermalPaths.take(4)) {
                    val tv = readSysTemp(zp) ?: continue
                    if (gpuT == null || tv > gpuT) gpuT = tv
                    if (tv in 15.0..110.0) temps.add(tv)
                }
                var cpuLoadPct: Double? = null
                try {
                    val line = java.io.File("/proc/stat").bufferedReader().use { it.readLine() } ?: ""
                    val parts = line.trim().split(Regex("\\s+")).drop(1).mapNotNull { it.toLongOrNull() }
                    if (parts.size >= 4) {
                        val tot = parts.sum()
                        val idle = parts[3] + (parts.getOrNull(4) ?: 0L)
                        val prevTot = lastCpuTot
                        val prevIdle = lastCpuIdle
                        lastCpuTot = tot
                        lastCpuIdle = idle
                        if (prevTot > 0 && tot > prevTot) {
                            cpuLoadPct = ((1.0 - (idle - prevIdle).toDouble() / (tot - prevTot).toDouble()) * 100.0).coerceIn(0.0, 100.0)
                        }
                    }
                } catch (_: Exception) { }
                if (cpuLoadPct == null) {
                    try {
                        val cur = java.io.File("/sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq").readText().trim().toDoubleOrNull()
                        val max = java.io.File("/sys/devices/system/cpu/cpu0/cpufreq/cpuinfo_max_freq").readText().trim().toDoubleOrNull()
                        if (cur != null && max != null && max > 0) cpuLoadPct = ((cur / max) * 100.0).coerceIn(1.0, 100.0)
                    } catch (_: Exception) { }
                }
                if (cpuT != null) lastGoodCpuTemp = cpuT
                if (gpuT != null) lastGoodGpuTemp = gpuT
                val effCpuT = cpuT ?: lastGoodCpuTemp
                val effGpuT = gpuT ?: lastGoodGpuTemp
                val freshOverall: Double? = when {
                    effCpuT != null && effGpuT != null -> maxOf(effCpuT, effGpuT)
                    effCpuT != null -> effCpuT
                    effGpuT != null -> effGpuT
                    temps.isNotEmpty() -> temps.maxOrNull()
                    else -> batTemp
                }
                if (freshOverall != null) lastGoodOverallTemp = freshOverall
                val overallT: Double? = freshOverall ?: lastGoodOverallTemp
                out.put("cpu", cpuLoadPct ?: JSONObject.NULL)
                out.put("cpuT", effCpuT ?: JSONObject.NULL)
                out.put("overallT", overallT ?: JSONObject.NULL)
                out.put("gpu", JSONObject().put("load", JSONObject.NULL).put("temp", effGpuT ?: JSONObject.NULL).put("vu", JSONObject.NULL).put("vt", JSONObject.NULL))
                // Network throughput: TrafficStats totals diffed over time (no permission needed)
                try {
                    val rx = android.net.TrafficStats.getTotalRxBytes()
                    val tx = android.net.TrafficStats.getTotalTxBytes()
                    if (rx >= 0 && tx >= 0) {
                        val dtNet = (nowMs - lastNetMs) / 1000.0
                        if (lastNetRx >= 0 && dtNet >= 0.5) {
                            val dRate = ((rx - lastNetRx) / dtNet).toLong()
                            val uRate = ((tx - lastNetTx) / dtNet).toLong()
                            if (dRate >= 0 && uRate >= 0) out.put("net", JSONObject().put("d", dRate).put("u", uRate))
                        }
                        lastNetRx = rx; lastNetTx = tx; lastNetMs = nowMs
                    }
                } catch (_: Exception) { }
                // Disk I/O rates from /proc/diskstats for the /data partition (best-effort)
                try {
                    if (lastIoDev.isEmpty()) {
                        java.io.File("/proc/mounts").useLines { lines ->
                            for (ln in lines) {
                                val pp = ln.split(Regex("\\s+"))
                                if (pp.size >= 2 && pp[1] == "/data") { lastIoDev = pp[0].substringAfterLast("/"); break }
                            }
                        }
                        if (lastIoDev.isEmpty()) lastIoDev = "?"
                    }
                    val devName = lastIoDev
                    if (devName != "?") {
                        java.io.File("/proc/diskstats").useLines { lines ->
                            for (ln in lines) {
                                val pp = ln.split(Regex("\\s+"))
                                if (pp.size > 9 && pp[2] == devName) {
                                    val rs = pp[5].toLongOrNull() ?: -1L
                                    val ws = pp[9].toLongOrNull() ?: -1L
                                    if (rs >= 0 && ws >= 0) {
                                        val dtIo = (nowMs - lastIoMs) / 1000.0
                                        if (lastIoRs >= 0 && dtIo >= 0.5) {
                                            val rr = ((rs - lastIoRs) * 512 / dtIo).toLong()
                                            val wr = ((ws - lastIoWs) * 512 / dtIo).toLong()
                                            if (rr >= 0 && wr >= 0) out.put("io", JSONObject().put("r", rr).put("w", wr))
                                        }
                                        lastIoRs = rs; lastIoWs = ws; lastIoMs = nowMs
                                    }
                                    break
                                }
                            }
                        }
                    }
                } catch (_: Exception) { }
            } catch (_: Exception) { }
            return out.toString()
        }
    }

    private fun pushTelemetry() {
        if (!monPushRunning.compareAndSet(false, true)) return
        Thread {
            try {
                val payload = buildMonLiveJson()
                webView?.post {
                    webView?.evaluateJavascript("window.__esmairoOnMon && window.__esmairoOnMon($payload);", null)
                }
            } catch (_: Exception) { } finally {
                monPushRunning.set(false)
            }
        }.start()
    }

    private fun serveAppIcon(uri: Uri): WebResourceResponse? {
        val pkg = uri.getQueryParameter("pkg")?.trim() ?: return null
        if (pkg.isEmpty()) return null
        return try {
            val cached = iconCache.get(pkg)
            val finalBytes: ByteArray = if (cached != null) {
                cached
            } else {
                val d = packageManager.getApplicationIcon(pkg)
                val size = 36
                val origBmp = (d as? BitmapDrawable)?.bitmap
                val bmp = if (origBmp != null) {
                    Bitmap.createScaledBitmap(origBmp, size, size, true)
                } else {
                    val b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
                    val c = Canvas(b)
                    d.setBounds(0, 0, size, size)
                    d.draw(c)
                    b
                }
                val bos = ByteArrayOutputStream()
                val fmt = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.PNG
                bmp.compress(fmt, 72, bos)
                if (bmp !== origBmp) bmp.recycle()
                val arr = bos.toByteArray()
                iconCache.put(pkg, arr)
                arr
            }
            val mime = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) "image/webp" else "image/png"
            WebResourceResponse(
                mime,
                null,
                200,
                "OK",
                mapOf("Cache-Control" to "max-age=86400"),
                ByteArrayInputStream(finalBytes)
            )
        } catch (_: Exception) {
            null
        }
    }

    private fun wallpaperFile(): File = File(filesDir, WALLPAPER_FILE)

    private fun serveWallpaper(): WebResourceResponse? {
        return try {
            val f = wallpaperFile()
            if (!f.exists() || f.length() < 64L) return null
            WebResourceResponse(
                "image/jpeg",
                null,
                200,
                "OK",
                mapOf("Cache-Control" to "no-store"),
                FileInputStream(f)
            )
        } catch (_: Exception) {
            null
        }
    }

    private fun writeDownsampledWallpaper(raw: ByteArray, maxDimRaw: Int): JSONObject {
        val maxDim = maxDimRaw.coerceIn(720, 3200)
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(raw, 0, raw.size, bounds)
        val srcW = bounds.outWidth
        val srcH = bounds.outHeight
        if (srcW <= 0 || srcH <= 0) {
            return JSONObject().put("ok", false).put("error", "Invalid image")
        }
        var sample = 1
        while (srcW / sample > maxDim * 2 || srcH / sample > maxDim * 2) sample *= 2
        val opts = BitmapFactory.Options().apply {
            inSampleSize = sample
            inPreferredConfig = Bitmap.Config.RGB_565
        }
        var bmp = BitmapFactory.decodeByteArray(raw, 0, raw.size, opts)
            ?: return JSONObject().put("ok", false).put("error", "Decode failed")
        val maxSide = Math.max(bmp.width, bmp.height)
        if (maxSide > maxDim) {
            val ratio = maxDim.toFloat() / maxSide.toFloat()
            val nw = Math.max(1, (bmp.width * ratio).toInt())
            val nh = Math.max(1, (bmp.height * ratio).toInt())
            val scaled = Bitmap.createScaledBitmap(bmp, nw, nh, true)
            if (scaled !== bmp) {
                bmp.recycle()
                bmp = scaled
            }
        }
        val tmp = File(filesDir, "$WALLPAPER_FILE.tmp")
        val dst = wallpaperFile()
        FileOutputStream(tmp).use { out ->
            bmp.compress(Bitmap.CompressFormat.JPEG, 86, out)
        }
        val fw = bmp.width
        val fh = bmp.height
        bmp.recycle()
        if (tmp.length() < 128L) {
            tmp.delete()
            return JSONObject().put("ok", false).put("error", "Empty image")
        }
        if (dst.exists()) dst.delete()
        if (!tmp.renameTo(dst)) {
            tmp.copyTo(dst, overwrite = true)
            tmp.delete()
        }
        val ts = System.currentTimeMillis()
        return JSONObject()
            .put("ok", true)
            .put("url", "https://$APP_HOST$WALLPAPER_PROXY_PATH?t=$ts")
            .put("bytes", dst.length())
            .put("w", fw)
            .put("h", fh)
    }

    private fun resolveWpDone(id: String, json: JSONObject) {
        val safeId = JSONObject.quote(id)
        val lit = json.toString()
        webView?.post {
            webView?.evaluateJavascript("window.__esmairoWpDone && window.__esmairoWpDone($safeId, $lit);", null)
        }
    }

    private fun downloadWallpaperAsync(id: String, rawUrl: String, maxDim: Int) {
        Thread {
            val res = try {
                if (!rawUrl.startsWith("https://") && !rawUrl.startsWith("http://")) {
                    JSONObject().put("ok", false).put("error", "Bad URL")
                } else {
                    var currentUrl = rawUrl
                    var bytes: ByteArray? = null
                    for (hop in 0 until 5) {
                        val conn = URL(currentUrl).openConnection() as HttpURLConnection
                        conn.instanceFollowRedirects = true
                        conn.connectTimeout = 5000
                        conn.readTimeout = 8000
                        conn.setRequestProperty("User-Agent", "ESMAIRO-Hub/3.0.14 (Android; https://github.com/SENFIB/ESMAIRO-Hub)")
                        conn.setRequestProperty("Accept", "image/jpeg,image/png,image/webp;q=0.8,*/*;q=0.5")
                        val code = conn.responseCode
                        if (code in 300..399) {
                            val loc = conn.getHeaderField("Location")
                            conn.disconnect()
                            if (loc.isNullOrBlank()) break
                            currentUrl = URL(URL(currentUrl), loc).toString()
                            continue
                        }
                        if (code !in 200..299) {
                            conn.disconnect()
                            break
                        }
                        val ctype = (conn.contentType ?: "").lowercase()
                        if (ctype.isNotBlank() && !ctype.startsWith("image/") && !ctype.contains("octet-stream")) {
                            conn.disconnect()
                            break
                        }
                        val bos = ByteArrayOutputStream()
                        val buf = ByteArray(16384)
                        var total = 0
                        val maxRaw = 24 * 1024 * 1024
                        conn.inputStream.use { inp ->
                            while (true) {
                                val r = inp.read(buf)
                                if (r <= 0) break
                                total += r
                                if (total > maxRaw) throw IllegalStateException("Image too large")
                                bos.write(buf, 0, r)
                            }
                        }
                        conn.disconnect()
                        bytes = bos.toByteArray()
                        break
                    }
                    if (bytes == null || bytes.size < 512) {
                        JSONObject().put("ok", false).put("error", "Download failed")
                    } else {
                        writeDownsampledWallpaper(bytes, maxDim)
                    }
                }
            } catch (e: Exception) {
                JSONObject().put("ok", false).put("error", e.message ?: "Network error")
            }
            resolveWpDone(id, res)
        }.start()
    }

    private fun saveWallpaperDataUrlAsync(id: String, dataUrl: String, maxDim: Int) {
        Thread {
            val res = try {
                val comma = dataUrl.indexOf(',')
                if (comma < 0) JSONObject().put("ok", false).put("error", "Invalid file")
                else {
                    val raw = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT)
                    writeDownsampledWallpaper(raw, maxDim)
                }
            } catch (e: Exception) {
                JSONObject().put("ok", false).put("error", e.message ?: "Decode error")
            }
            resolveWpDone(id, res)
        }.start()
    }

    private fun saveDataUrl(dataUrl: String, name: String) {
        try {
            val comma = dataUrl.indexOf(',')
            if (comma < 0) return
            val bytes = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT)
            saveBytesToDownloads(name, bytes, "application/octet-stream")
        } catch (_: Exception) { }
    }

    private fun saveBytesToDownloads(name: String, bytes: ByteArray, mime: String): JSONObject {
        return try {
            val safe = name.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "export.bin" }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val cv = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safe)
                    put(MediaStore.Downloads.MIME_TYPE, mime.ifBlank { "application/octet-stream" })
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ESMAIRO Hub")
                }
                val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv)
                    ?: return JSONObject().put("ok", false)
                contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
            } else {
                val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "ESMAIRO Hub")
                dir.mkdirs()
                FileOutputStream(File(dir, safe)).use { it.write(bytes) }
            }
            runOnUiThread { Toast.makeText(this, "Saved: $safe", Toast.LENGTH_SHORT).show() }
            JSONObject().put("ok", true).put("name", safe)
        } catch (e: Exception) {
            JSONObject().put("ok", false).put("error", e.message ?: "Save failed")
        }
    }

    private fun drawableToDataUrl(d: Drawable): String {
        return try {
            val size = 48
            val bmp = if (d is BitmapDrawable && d.bitmap != null) {
                Bitmap.createScaledBitmap(d.bitmap, size, size, true)
            } else {
                val b = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
                val c = Canvas(b)
                d.setBounds(0, 0, size, size)
                d.draw(c)
                b
            }
            val bos = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.PNG, 75, bos)
            "data:image/png;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP)
        } catch (_: Exception) {
            ""
        }
    }

    private fun preloadInstalledAppsAsync() {
        if (!appsLoading.compareAndSet(false, true)) return
        Thread {
            val out = JSONArray()
            try {
                val pm = packageManager
                val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                val resolved = pm.queryIntentActivities(intent, PackageManager.MATCH_ALL)
                    .filter { it.activityInfo.packageName != packageName }
                    .sortedBy { it.loadLabel(pm).toString().lowercase() }
                val seen = HashSet<String>()
                for (ri in resolved) {
                    val pkg = ri.activityInfo.packageName
                    if (!seen.add(pkg)) continue
                    val label = ri.loadLabel(pm).toString()
                    val icon = "https://$APP_HOST$APP_ICON_PATH?pkg=${Uri.encode(pkg)}"
                    out.put(
                        JSONObject()
                            .put("name", label)
                            .put("path", pkg)
                            .put("id", pkg)
                            .put("type", "app")
                            .put("icon", icon)
                    )
                }
            } catch (_: Exception) { }
            cachedAppsJson = out.toString()
            appsReady = true
            appsLoading.set(false)
        }.start()
    }

    private fun buildApiShimJs(): String {
        return """
(function(){
  try { document.documentElement.classList.add('is-android'); } catch {}
  // Polyfill replaceChildren & replaceWith for older Android WebViews (< Chrome 86)
  if (!Element.prototype.replaceChildren) {
    Element.prototype.replaceChildren = function(...nodes) {
      while (this.firstChild) this.removeChild(this.firstChild);
      nodes.forEach(n => {
        if (n == null || n === false) return;
        this.appendChild(typeof n === 'object' && n.nodeType ? n : document.createTextNode(String(n)));
      });
    };
  }
  if (!Document.prototype.replaceChildren) {
    Document.prototype.replaceChildren = Element.prototype.replaceChildren;
  }
  if (!Element.prototype.replaceWith) {
    Element.prototype.replaceWith = function(...nodes) {
      const p = this.parentNode; if (!p) return;
      nodes.forEach(n => {
        if (n == null || n === false) return;
        p.insertBefore(typeof n === 'object' && n.nodeType ? n : document.createTextNode(String(n)), this);
      });
      p.removeChild(this);
    };
  }
  // Never silently leave a blank white page if an unexpected JS error occurs
  const showErr = (msg) => {
    try {
      const app = document.getElementById('app');
      if (app && app.childNodes.length > 0) return;
      const box = document.createElement('div');
      box.style.cssText = 'position:fixed;inset:0;background:#070d19;color:#eff4ff;display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif;z-index:999999';
      const inner = document.createElement('div');
      inner.style.cssText = 'max-width:420px;width:100%;background:#0e1628;border:1px solid rgba(148,163,184,.28);border-radius:16px;padding:20px;text-align:center';
      const h = document.createElement('h3'); h.textContent = 'ESMAIRO Hub Error'; h.style.color = '#38bdf8'; h.style.margin = '0 0 8px';
      const p = document.createElement('p'); p.textContent = String(msg || 'Unknown error'); p.style.cssText = 'font-size:12px;color:#8ea0c0;word-break:break-word;margin:0 0 14px';
      const b = document.createElement('button'); b.textContent = 'Reload'; b.style.cssText = 'padding:9px 18px;border-radius:9px;background:#2563eb;color:#fff;border:0;font-weight:700';
      b.onclick = () => location.reload();
      inner.append(h, p, b); box.appendChild(inner);
      (document.body || document.documentElement).appendChild(box);
    } catch {}
  };
  window.addEventListener('error', (e) => {
    try { window.EsmairoAndroidHub.logJsError(String((e && (e.message || (e.error && e.error.message))) || e)); } catch {}
    showErr((e && e.message) || 'Script error');
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e && e.reason;
    const msg = (r && (r.stack || r.message)) || String(r || 'Promise rejection');
    try { window.EsmairoAndroidHub.logJsError(msg); } catch {}
    showErr(msg);
  });

  if (window.api) return;
  const B = window.EsmairoAndroidHub;
  const noop = () => {};
  const okP = (v) => Promise.resolve(v);
  const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
  // Concurrent views can request the same native dataset; keep every caller's promise.
  const listRequests = Object.create(null);
  function loadNativeList(key, callback, start) {
    if (listRequests[key]) return listRequests[key];
    let finish, fail;
    const promise = new Promise((resolve, reject) => { finish = resolve; fail = reject; });
    listRequests[key] = promise;
    let done = false;
    const complete = value => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      delete listRequests[key];
      window[callback] = null;
      if (key === 'sms' && !Array.isArray(value)) fail(new Error('SMS provider unavailable'));
      else finish(Array.isArray(value) ? value : []);
    };
    const timer = setTimeout(() => complete(key === 'sms' ? null : []), 30000);
    const id = key + Date.now() + '_' + Math.random().toString(36).slice(2);
    window[callback] = (requestId, value) => { if (requestId === id) complete(value); };
    try { start(id); } catch { complete(key === 'sms' ? null : []); }
    return promise;
  }
  const jsonWaiters = Object.create(null);
  window.__esmairoJsonDone = (id, result) => {
    const done = jsonWaiters[id];
    if (done) done(result);
  };
  const licenseWaiters = Object.create(null);
  window.__esmairoLicenseDone = (id, result) => {
    const done = licenseWaiters[id];
    if (done) { delete licenseWaiters[id]; done(result); }
  };
  function licenseRequest(action, key, reclaim, fallback) {
    return new Promise(resolve => {
      const id = 'l' + Date.now() + '_' + Math.random().toString(36).slice(2);
      licenseWaiters[id] = result => resolve(parse(result, fallback));
      try { B.licenseRequestAsync(id, action, key || '', !!reclaim); }
      catch { delete licenseWaiters[id]; resolve(fallback); }
    });
  }
  let pendingMon = null;
  window.__esmairoMonDone = (id, result) => {
    if (!pendingMon || pendingMon.id !== id) return;
    const done = pendingMon.done;
    pendingMon = null;
    done(parse(result, null));
  };
  function readMonAsync() {
    if (pendingMon) return pendingMon.promise;
    let done;
    const promise = new Promise(resolve => { done = resolve; });
    const id = 'm' + Date.now() + '_' + Math.random().toString(36).slice(2);
    pendingMon = { id, done, promise };
    try { B.getMonLiveAsync(id); } catch { pendingMon = null; done(null); }
    return promise;
  }
  const brandingCbs = [];
  window.__esmairoBrandingChanged = b => brandingCbs.forEach(cb => { try { cb(b); } catch {} });
  const monCbs = [];
  window.__esmairoOnMon = (m) => monCbs.forEach(cb => { try { cb(m); } catch {} });
  const pickWaiters = {};
  const wpWaiters = Object.create(null);
  window.__esmairoWpDone = (id, res) => {
    const fn = wpWaiters[id];
    if (fn) { delete wpWaiters[id]; fn(res || { ok: false }); }
  };
  window.__esmairoPickDone = (id, res) => {
    const fn = pickWaiters[id];
    if (fn) { delete pickWaiters[id]; fn(res); }
  };
  const scanWaiters = {};
  window.__esmairoScanDone = (id, res) => {
    const fn = scanWaiters[id];
    if (fn) { delete scanWaiters[id]; fn(Array.isArray(res) ? res : []); }
  };
  const infoFromPath = (p) => {
    const s = String(p || '');
    if (s.includes('/tree/')) {
      let name = 'Folder';
      try { name = String(B.folderName(s) || 'Folder'); } catch {}
      return { kind: 'folder', path: s, name };
    }
    let name = s.split(/[\\/]/).pop() || s;
    if (s.includes('__esmairo_uri?')) {
      try { const nm = new URL(s).searchParams.get('name'); if (nm) name = nm; } catch {}
    }
    return { kind: 'file', path: s, name };
  };
  const handlers = {
    boot: () => okP(parse(B.getBootJson(), { appVersion: '3.0.14', pop: [], license: { licensed: false, maxFreeApps: 5, maxFreeGroups: 1 } })),
    load: () => okP(parse(B.loadState(), null)),
    save: (d) => { try { B.saveState(JSON.stringify(d)); } catch {} return okP(true); },
    saveNow: (d) => { try { B.saveState(JSON.stringify(d)); } catch {} return okP(true); },
    prefs: () => okP(true),
    appReady: () => okP(true),
    syncTheme: (dark, bg) => { try { B.syncTheme(Boolean(dark), String(bg || '')); } catch {} return okP(true); },
    apps: async () => {
      // Wait for the initial background package scan instead of reporting an empty list at startup.
      for (let i = 0; i < 50; i++) {
        const apps = parse(B.getAppsJson(), []);
        if (!B.isAppsLoading()) return apps;
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return parse(B.getAppsJson(), []);
    },
    open: (u) => { B.openExternal(String(u || '')); return okP(true); },
    launch: (x) => {
      const p = x && (x.url || x.path || x.id);
      if (p) B.launchTarget(String(p));
      return okP({ ok: true });
    },
    licenseStatus: (force) => force
      ? licenseRequest('refresh', '', false, null)
      : okP(parse(B.getLicenseJson(), { licensed: false, maxFreeApps: 5, maxFreeGroups: 1 })),
    licenseSubmit: (k, rec) => licenseRequest('submit', String(k || ''), rec, { ok: false, error: 'Error' }),
    licenseClear: () => licenseRequest('clear', '', false, { ok: false, error: 'Error' }),
    factoryReset: (o) => okP(parse(B.factoryReset(Boolean(o && o.includeLicense)), { ok: true })),
    json: (url) => new Promise(resolve => {
      const id = 'j' + Date.now() + '_' + Math.random().toString(36).slice(2);
      const done = result => {
        if (!jsonWaiters[id]) return;
        clearTimeout(timer);
        delete jsonWaiters[id];
        const value = parse(result, null);
        resolve(value && typeof value === 'object' ? { data: value } : { error: 'fetch' });
      };
      const timer = setTimeout(() => done(null), 25000);
      jsonWaiters[id] = done;
      try { B.fetchJsonAsync(id, String(url || '')); } catch { done(null); }
    }),
    geo: () => new Promise(resolve => {
      window.__esmairoGeoDone = (g) => resolve(g && g.lat != null ? { lat: +g.lat, lon: +g.lon } : null);
      try { B.requestGeo(); } catch { resolve(null); }
    }),
    jsonSave: (d) => okP(parse(B.saveTextFile('esmairo-hub-backup.json', JSON.stringify(d || {})), { ok: false })),
    jsonOpen: () => new Promise(resolve => {
      const id = 'j' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      pickWaiters[id] = (res) => {
        try {
          const p = Array.isArray(res) ? res[0] : (res && (res.path || res.url)) || '';
          if (!p) { resolve(null); return; }
          resolve(parse(B.readPickedText(String(p)), null));
        } catch { resolve(null); }
      };
      try { B.startPick(id, 'json'); } catch { delete pickWaiters[id]; resolve(null); }
    }),
    clipRead: () => okP(String(B.clipRead() || '')),
    clipWrite: (t) => okP(Boolean(B.clipWrite(String(t || '')))),
    notifyShow: (t, b) => { B.showToast((t ? t + ': ' : '') + (b || '')); return okP(true); },
    saveTextFile: (name, text) => okP(parse(B.saveTextFile(String(name || 'export.txt'), String(text || '')), { ok: false })),
    saveBinaryBase64: (name, b64, mime) => okP(parse(B.saveBinaryBase64(String(name || 'export.bin'), String(b64 || ''), String(mime || 'application/octet-stream')), { ok: false })),
    printHtml: (title, html) => { B.printHtml(String(title || 'Document'), String(html || '')); return okP(true); },
    musicSessionUpdate: (title, playing, pos, duration) => { try { B.musicSessionUpdate(String(title || ''), !!playing, Number(pos) || 0, Number(duration) || 0); } catch {} },
    musicSessionStop: () => { try { B.musicSessionStop(); } catch {} },
    inlineVideoPlay: (url) => { B.inlineVideoPlay(String(url || '')); },
    inlineVideoStop: () => { B.inlineVideoStop(); },
    inlineVideoCommand: (name, value) => { B.inlineVideoCommand(String(name), Number(value) || 0); },
    inlineVideoFullscreen: on => { B.inlineVideoFullscreen(Boolean(on)); },
    inlineVideoPosition: (x,y,w,h,scale,visible) => { B.inlineVideoPosition(x,y,w,h,scale,visible); },
    inlineNavigate: (url, tabId) => { B.inlineNavigate(String(url || ''), Number(tabId) || 0); return okP(true); },
    inlineClose: tabId => { B.inlineClose(Number(tabId) || 0); },
    inlineCommand: (name) => { B.inlineCommand(String(name || '')); },
    inlinePosition: (x,y,w,h,scale,visible,tabId,url) => { B.inlinePosition(x,y,w,h,scale,visible,Number(tabId)||0,String(url||'')); },
    openBrowser: (url) => { try { B.openBrowser(String(url || '')); return okP({ok:true}); } catch { return okP({ok:false}); } },
    openDownloads: () => { B.openDownloads(''); return okP(true); },
    dmAdd: (url) => { B.openDownloads(typeof url === 'string' ? url : (Array.isArray(url) && url[0] && url[0].url ? url[0].url : '')); return okP({ ok: true }); },
    dmList: () => okP({ jobs: [], cfg: { dir: 'Downloads/ESMAIRO Hub', conn: 4, limit: 0 }, speedHist: [] }),
    dmExport: () => okP('[]'),
    dmAct: () => okP({ ok: true }),
    dmCfg: (p) => okP(Object.assign({ dir: 'Downloads/ESMAIRO Hub', conn: 4, limit: 0 }, p || {})),
    fsDrives: () => okP([]),
    fsKnown: () => okP([]),
    fsList: () => okP({ items: [] }),
    gStatus: () => okP({ has: false, email: '' }),
    monStatic: () => okP(parse(B.getMonStaticJson(), {})),
    monLive: () => readMonAsync(),
    monCfg: (ms) => { try { B.setMonInterval(Math.max(5000, Number(ms) || 30000)); } catch {} return okP(true); },
    launcherGetMode: () => okP({ mode: B.isDefaultHomeLauncher() ? 'shell' : 'app', isDefault: Boolean(B.isDefaultHomeLauncher()), hideNavigation: Boolean(B.launcherHideNavigation()), platform: 'android' }),
    launcherSetHideNavigation: on => { B.launcherSetHideNavigation(Boolean(on)); return okP(true); },
    launcherSetMode: () => { try { B.openHomeSettings(); } catch {} return okP({ ok: true }); },
    openNavSettings: () => { try { B.openNavSettings(); } catch {} return okP(true); },
    expandShade: () => { try { B.expandShade(); } catch {} return okP(true); },
    openExplorer: () => okP({ ok: false }),
    onMon: (cb) => { if (typeof cb === 'function') monCbs.push(cb); },
    brandingRefresh: () => okP(parse(B.getBootJson(), {}).branding || null),
    pricingRefresh: () => okP(null),
    pick: (kind) => new Promise(resolve => {
      const k = String(kind || 'files');
      const id = 'p' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      pickWaiters[id] = resolve;
      try {
        if (k === 'folder') B.startFolderPick(id);
        else B.startPick(id, k);
      } catch { delete pickWaiters[id]; resolve(null); }
    }),
    backupFolder: () => new Promise(resolve => {
      const id = 'bf' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      pickWaiters[id] = resolve;
      try { B.startBackupFolderPick(id); } catch { delete pickWaiters[id]; resolve(null); }
    }),
    commsBackupState: kind => okP(parse(B.commsBackupState(String(kind)), {})),
    commsBackupConfigure: (kind, folder, amount, unit) => okP(parse(B.commsBackupConfigure(String(kind), String(folder), Number(amount), String(unit)), {ok:false})),
    commsBackupStop: kind => okP(parse(B.commsBackupStop(String(kind)), {ok:false})),
    scan: (dir, kind) => new Promise(resolve => {
      const d = String(dir || '');
      if (!d || !d.includes('/tree/')) { resolve([]); return; }
      const id = 's' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      scanWaiters[id] = resolve;
      try { B.startScan(id, d, String(kind || '')); } catch { delete scanWaiters[id]; resolve([]); }
    }),
    linkStatus: () => okP(parse(B.linkStatus(), { running: false, port: 48250, pin: '000000', ifaces: [], peers: 0 })),
    linkStart: (port) => okP(parse(B.linkStart(Number(port) || 48250), { ok: false })),
    linkStop: () => okP(parse(B.linkStop(), { running: false })),
    linkRegenPin: () => okP(parse(B.linkRegenPin(), { running: false })),
    linkIfaces: () => okP(parse(B.linkIfaces(), [])),
    linkBtDevices: () => okP(parse(B.linkBtDevices(), [])),
    linkRequestScreen: () => okP(parse(B.linkRequestScreen(), { ok: true, mode: 'app' })),
    openNativePlayer: (u, title, listJson, idx) => { try { B.openNativePlayerEx(String(u || ''), String(title || ''), String(listJson || ''), Number(idx || 0)); } catch {} return okP(true); },
    setFullscreenMode: (on, landscape) => { try { B.setFullscreenMode(Boolean(on), Boolean(landscape)); } catch {} return okP(true); },
    trimAppMemory: () => okP(parse(B.trimAppMemory(), { ok: true })),
    cacheWallpaper: (url, maxDim) => new Promise(resolve => {
      const id = 'w' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      wpWaiters[id] = resolve;
      try { B.cacheWallpaperAsync(id, String(url || ''), Number(maxDim || 1920)); } catch { delete wpWaiters[id]; resolve({ ok: false }); }
    }),
    saveWallpaperDataUrl: (dataUrl, maxDim) => new Promise(resolve => {
      const id = 'wl' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      wpWaiters[id] = resolve;
      try { B.saveWallpaperDataUrlAsync(id, String(dataUrl || ''), Number(maxDim || 1920)); } catch { delete wpWaiters[id]; resolve({ ok: false }); }
    }),
    getCachedWallpaper: () => okP(parse(B.getCachedWallpaperJson(), { ok: false })),
    clearCachedWallpaper: () => okP(parse(B.clearCachedWallpaper(), { ok: true })),
    powerAct: (a) => okP(parse(B.powerAct(String(a || '')), { ok: false })),
    checkPowerRoot: () => { try { B.checkPowerRoot(); } catch {} },
    wol: (mac) => okP(parse(B.wol(String(mac || '')), { ok: false })),
    getSims: () => okP(parse(B.getSimsJson(), [])),
    phonePermStatus: () => okP(parse(B.phonePermStatus(), { contacts: false, writeContacts: false, callLog: false, callPhone: false, sms: false })),
    requestCommsPerm: (which) => new Promise(resolve => {
      const k = String(which || 'all');
      window.__esmairoPermDone = (_k, res) => resolve(res || {});
      try { B.requestCommsPerm(k); } catch { resolve({}); }
    }),
    getContacts: () => loadNativeList('contacts', '__esmairoContactsDone', id => B.loadContactsAsync(id)),
    getCallLogs: () => loadNativeList('calls', '__esmairoCallsDone', id => B.loadCallLogsAsync(id)),
    deleteCallLogs: ids => okP(parse(B.deleteCallLogs(JSON.stringify(ids)), {ok:false})),
    getSmsList: () => loadNativeList('sms', '__esmairoSmsDone', id => B.loadSmsAsync(id)),
    getStoredMms: () => loadNativeList('mms', '__esmairoMmsDone', id => B.loadStoredMmsAsync(id)),
    openStoredMmsPart: id => { try { B.openStoredMmsPart(String(id || '')); } catch {} },
    openExternalMmsComposer: () => { try { return okP(Boolean(B.openExternalMmsComposer())); } catch { return okP(false); } },
    placeCall: (num, subId) => { try { B.placeCallWithSim(String(num || ''), subId == null ? -1 : Number(subId)); } catch {} return okP(true); },
    sendSmsDirect: (num, body, subId) => okP(parse(B.sendSmsDirectWithSim(String(num || ''), String(body || ''), subId == null ? -1 : Number(subId)), { ok: false })),
    setDefaultDialer: () => { try { B.setDefaultDialer(); } catch {} return okP(true); },
    takeCommsIntent: () => okP(parse(B.takeCommsIntentJson(), null)),
    takeShortcutTab: () => okP(String(B.takeShortcutTab() || '')),
    exitCommsShortcut: () => { try { B.exitCommsShortcut(); } catch {} return okP(true); },
    pinCommsShortcut: (tool, lang) => okP(parse(B.pinCommsShortcut(String(tool || ''), String(lang || '')), {ok:false})),
    pinToolShortcut: (tool, label) => okP(parse(B.pinToolShortcut(String(tool || ''), String(label || '')), {ok:false})),
    openCallRecordingSettings: () => { try { B.openCallRecordingSettings(); } catch {} return okP(true); },
    openIncomingCallSettings: () => { try { B.openIncomingCallSettings(); } catch {} return okP(true); },
    isDefaultDialer: () => okP(Boolean(B.isDefaultDialer())),
    isDefaultSms: () => okP(Boolean(B.isDefaultSms())),
    setDefaultSms: () => {
      const lang = document.documentElement.lang;
      const warning = lang === 'fa' ? 'این برنامه هنوز از پیام چندرسانه‌ای (MMS) پشتیبانی نمی‌کند. اگر آن را پیش‌فرض کنید، ممکن است MMSها را دریافت نکنید. ادامه می‌دهید؟' : lang === 'ar' ? 'لا يدعم هذا التطبيق رسائل MMS بعد. قد لا تتلقى هذه الرسائل إذا جعلته افتراضياً. هل تريد المتابعة؟' : 'MMS is not yet supported. You may not receive MMS messages if you set this as your default. Continue?';
      if (!window.confirm(warning)) return okP(false);
      try { B.setDefaultSms(); } catch { return okP(false); } return okP(true);
    },
    smsSpamState: () => okP(parse(B.smsSpamState(), {})),
    smsSpamSchedule: (ids, minutes) => okP(parse(B.smsSpamSchedule(JSON.stringify(ids || []), Number(minutes)), {ok:false})),
    smsSpamRule: (sender, minutes) => okP(parse(B.smsSpamRule(String(sender || ''), Number(minutes)), {ok:false})),
    smsSpamCancel: (id) => okP(parse(B.smsSpamCancel(String(id || '')), {ok:false})),
    deleteSms: (ids) => okP(parse(B.deleteSmsJson(JSON.stringify(ids || [])), { ok: false, deleted: 0, needDefaultSms: false })),
    deleteSmsThread: (tid, addr) => okP(parse(B.deleteSmsThread(String(tid || ''), String(addr || '')), { ok: false, deleted: 0, needDefaultSms: false })),
    openAppInfo: () => { try { B.openAppInfo(); } catch {} return okP(true); },
    openSmsCompose: (num, body) => { try { B.openSmsCompose(String(num || ''), String(body || '')); } catch {} return okP(true); },
    addContactNative: (name, num) => { try { B.addContactNative(String(name || ''), String(num || '')); } catch {} return okP(true); },
    importContacts: (items) => okP(parse(B.importContactsJson(JSON.stringify(items || [])), { ok: false, count: 0 })),
    info: (p) => okP(infoFromPath(p)),
    mediaProbe: () => okP({ ffmpeg: false, duration: 0, audio: [], subs: [], sidecars: [], skipped: 0 }),
    lyricsGet: () => okP({ text: '', lines: [], synced: false, source: 'none' }),
    lyricsSave: () => okP(true),
    lyricsDelete: () => okP(true),
    streamStart: () => okP({ ok: false, error: 'noffmpeg' }),
    streamStop: () => okP(true),
    onLicenseChanged: noop, onBrandingChanged: cb => { if (typeof cb === 'function') brandingCbs.push(cb); }, onPricingChanged: noop,
    onMediaKey: noop, onDm: noop, onDmCap: noop, onDmClip: noop,
    onDmDone: noop, onBlocked: noop, onBrOpen: noop, onMedia: noop, onOpen: noop
  };
  window.api = new Proxy(handlers, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop === 'string' && prop.startsWith('on')) return noop;
      return () => Promise.resolve(null);
    }
  });
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[download]');
    if (!a || !a.href || !a.href.startsWith('blob:')) return;
    e.preventDefault();
    const fname = a.getAttribute('download') || 'export.bin';
    fetch(a.href).then(r => r.blob()).then(blob => {
      const fr = new FileReader();
      fr.onload = () => {
        const res = String(fr.result || '');
        const idx = res.indexOf(',');
        if (idx >= 0) B.saveBinaryBase64(fname, res.slice(idx + 1), blob.type || 'application/octet-stream');
      };
      fr.readAsDataURL(blob);
    }).catch(() => {});
  }, true);
})();
        """.trimIndent()
    }

    private inner class AndroidHubBridge {
        @JavascriptInterface
        fun logJsError(msg: String) {
            Log.e(TAG, "JS: $msg")
        }

        @JavascriptInterface
        fun cacheWallpaperAsync(id: String, url: String, maxDim: Int) {
            downloadWallpaperAsync(id, url, maxDim)
        }

        @JavascriptInterface
        fun saveWallpaperDataUrlAsync(id: String, dataUrl: String, maxDim: Int) {
            this@HubWebActivity.saveWallpaperDataUrlAsync(id, dataUrl, maxDim)
        }

        @JavascriptInterface
        fun getCachedWallpaperJson(): String {
            return try {
                val f = wallpaperFile()
                if (f.exists() && f.length() >= 128L) {
                    JSONObject()
                        .put("ok", true)
                        .put("url", "https://$APP_HOST$WALLPAPER_PROXY_PATH?t=${f.lastModified()}")
                        .put("bytes", f.length())
                        .toString()
                } else {
                    JSONObject().put("ok", false).toString()
                }
            } catch (_: Exception) {
                JSONObject().put("ok", false).toString()
            }
        }

        @JavascriptInterface
        fun clearCachedWallpaper(): String {
            return try {
                val f = wallpaperFile()
                if (f.exists()) f.delete()
                JSONObject().put("ok", true).toString()
            } catch (_: Exception) {
                JSONObject().put("ok", false).toString()
            }
        }

        @JavascriptInterface
        fun loadState(): String = LicenseStore.loadHubJson(this@HubWebActivity)

        @JavascriptInterface
        fun saveState(json: String) {
            LicenseStore.saveHubJson(this@HubWebActivity, json)
            try {
                val lang = JSONObject(json).optJSONObject("s")?.optString("lang", "") ?: ""
                if (lang in listOf("en", "fa", "ar")) LicenseStore.saveLang(this@HubWebActivity, lang)
            } catch (_: Exception) { }
        }

        @JavascriptInterface
        fun syncTheme(dark: Boolean, bgHex: String) {
            getSharedPreferences("hub_appearance", MODE_PRIVATE).edit().putBoolean("dark", dark).apply()
            runOnUiThread {
                try {
                    val col = try {
                        if (bgHex.startsWith("#")) Color.parseColor(bgHex)
                        else if (dark) Color.parseColor(DEFAULT_DARK_BG)
                        else Color.parseColor("#f1f5f9")
                    } catch (_: Exception) {
                        if (dark) Color.parseColor(DEFAULT_DARK_BG) else Color.parseColor("#f1f5f9")
                    }
                    window.statusBarColor = col
                    window.navigationBarColor = col
                    rootFrame.setBackgroundColor(col)
                    webView?.setBackgroundColor(col)
                    val ctl = WindowInsetsControllerCompat(window, window.decorView)
                    ctl.isAppearanceLightStatusBars = !dark
                    ctl.isAppearanceLightNavigationBars = !dark
                } catch (_: Exception) { }
            }
        }

        @JavascriptInterface
        fun getAppsJson(): String {
            if (!appsReady) preloadInstalledAppsAsync()
            return cachedAppsJson
        }

        @JavascriptInterface
        fun isAppsLoading(): Boolean = appsLoading.get()

        @JavascriptInterface
        fun getMonStaticJson(): String {
            val cores = Runtime.getRuntime().availableProcessors()
            val abi = Build.SUPPORTED_ABIS.firstOrNull() ?: "unknown"
            return JSONObject()
                .put("cpu", "${Build.HARDWARE.ifBlank { "SoC" }} · $cores cores ($abi)")
                .put("gpu", "${Build.MANUFACTURER} ${Build.MODEL}")
                .toString()
        }

        @JavascriptInterface
        fun getMonLiveJson(): String = buildMonLiveJson()

        @JavascriptInterface
        fun launcherHideNavigation(): Boolean = this@HubWebActivity.launcherHideNavigation()

        @JavascriptInterface
        fun launcherSetHideNavigation(on: Boolean) {
            getSharedPreferences("launcher_ui", MODE_PRIVATE).edit().putBoolean("hide_navigation", on).apply()
            applyLauncherNavigation()
        }

        @JavascriptInterface
        fun isDefaultHomeLauncher(): Boolean = this@HubWebActivity.isDefaultHomeLauncher()

        @JavascriptInterface
        fun openHomeSettings() {
            runOnUiThread {
                try {
                    startActivity(Intent(Settings.ACTION_HOME_SETTINGS))
                } catch (_: Exception) {
                    try { startActivity(Intent(Settings.ACTION_SETTINGS)) } catch (_: Exception) { }
                }
            }
        }

        @JavascriptInterface
        fun openNavSettings() {
            runOnUiThread {
                try {
                    startActivity(Intent("android.settings.SYSTEM_NAVIGATION_SETTINGS"))
                } catch (_: Exception) {
                    try { startActivity(Intent(Settings.ACTION_SETTINGS)) } catch (_: Exception) { }
                }
            }
        }

        @JavascriptInterface
        @SuppressLint("WrongConstant")
        fun expandShade() {
            runOnUiThread {
                try {
                    val sb = getSystemService("statusbar") ?: return@runOnUiThread
                    val cls = Class.forName("android.app.StatusBarManager")
                    cls.getMethod("expandNotificationsPanel").invoke(sb)
                } catch (_: Exception) { }
            }
        }

        @JavascriptInterface
        fun startPick(id: String, kind: String) {
            runOnUiThread {
                pendingPickId = id
                pendingPickKind = kind
                try {
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = when (kind) {
                            "audio" -> "audio/*"
                            "video" -> "video/*"
                            "image" -> "image/*"
                            else -> "*/*"
                        }
                        if (kind == "audio" || kind == "video" || kind == "files") {
                            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                        }
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                    }
                    nativePickLauncher.launch(intent)
                } catch (_: Exception) {
                    resolvePick(id, "null")
                }
            }
        }

        @JavascriptInterface
        fun startFolderPick(id: String) {
            runOnUiThread {
                pendingFolderPickId = id
                pendingFolderWrite = false
                try {
                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                    }
                    folderPickLauncher.launch(intent)
                } catch (_: Exception) {
                    pendingFolderPickId = null
                    resolvePick(id, "null")
                }
            }
        }

        @JavascriptInterface
        fun startBackupFolderPick(id: String) {
            runOnUiThread {
                pendingFolderPickId = id
                pendingFolderWrite = true
                try {
                    folderPickLauncher.launch(Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
                    })
                } catch (_: Exception) { pendingFolderPickId = null; pendingFolderWrite = false; resolvePick(id, "null") }
            }
        }
        @JavascriptInterface fun commsBackupState(kind: String): String = try { CommsBackupScheduler.state(this@HubWebActivity, kind).toString() } catch (_: Exception) { "{}" }
        @JavascriptInterface fun commsBackupConfigure(kind: String, folder: String, amount: Int, unit: String): String = try { CommsBackupScheduler.configure(this@HubWebActivity, kind, folder, amount, unit).toString() } catch (_: Exception) { "{\"ok\":false}" }
        @JavascriptInterface fun commsBackupStop(kind: String): String = try { CommsBackupScheduler.stop(this@HubWebActivity, kind).toString() } catch (_: Exception) { "{\"ok\":false}" }

        @JavascriptInterface
        fun folderName(treeUriStr: String): String = resolveFolderName(treeUriStr)

        @JavascriptInterface
        fun startScan(id: String, treeUriStr: String, kind: String) {
            Thread {
                val arr = scanTreeDocuments(treeUriStr, kind)
                val safeId = JSONObject.quote(id)
                val json = arr.toString()
                webView?.post {
                    webView?.evaluateJavascript("window.__esmairoScanDone && window.__esmairoScanDone($safeId, $json);", null)
                }
            }.start()
        }

        @JavascriptInterface
        fun linkStatus(): String = linkStatusObj().toString()

        @JavascriptInterface
        fun linkStart(port: Int): String = startLinkServer(port).toString()

        @JavascriptInterface
        fun linkStop(): String {
            stopLinkServer()
            return linkStatusObj().toString()
        }

        @JavascriptInterface
        fun linkRegenPin(): String {
            synchronized(linkPairLock) {
                linkPin = generateLinkPin()
                linkTokens.clear()
            }
            return linkStatusObj().toString()
        }

        @JavascriptInterface
        fun linkIfaces(): String = getLanIfacesJson().toString()

        @JavascriptInterface
        fun linkBtDevices(): String {
            val out = JSONArray()
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    if (checkSelfPermission(android.Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
                        return out.toString()
                    }
                }
                val bm = getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
                val adapter = bm?.adapter ?: return out.toString()
                val bonded = adapter.bondedDevices ?: return out.toString()
                for (dev in bonded) {
                    out.put(JSONObject().put("name", dev.name ?: dev.address).put("address", dev.address))
                }
            } catch (_: Exception) { }
            return out.toString()
        }

        @JavascriptInterface
        fun linkRequestScreen(): String {
            // In-app live frame capture works immediately without needing Android 14 MediaProjection foreground service.
            return JSONObject().put("ok", true).put("mode", "app").toString()
        }

        @JavascriptInterface
        fun openNativePlayer(target: String, title: String) {
            runOnUiThread { launchNativeMedia(target, title) }
        }

        @JavascriptInterface
        fun openNativePlayerEx(target: String, title: String, listJson: String, idx: Int) {
            runOnUiThread {
                try {
                    val i = Intent(this@HubWebActivity, NativeMediaActivity::class.java).apply {
                        putExtra(NativeMediaActivity.EXTRA_URI, target)
                        putExtra(NativeMediaActivity.EXTRA_TITLE, title.ifBlank { "ESMAIRO Player" })
                        if (listJson.isNotBlank()) putExtra(NativeMediaActivity.EXTRA_LIST_JSON, listJson)
                        putExtra(NativeMediaActivity.EXTRA_INDEX, idx)
                    }
                    startActivity(i)
                } catch (e: Exception) {
                    launchNativeMedia(target, title)
                }
            }
        }

        @JavascriptInterface
        fun setFullscreenMode(on: Boolean, landscape: Boolean) {
            applyImmersiveMode(on, landscape)
        }

        @JavascriptInterface
        fun trimAppMemory(): String {
            runOnUiThread {
                try { webView?.clearCache(false) } catch (_: Exception) { }
            }
            System.gc()
            return JSONObject().put("ok", true).toString()
        }

        @JavascriptInterface
        fun getSimsJson(): String {
            val arr = JSONArray()
            getActiveSimList().forEach { arr.put(it) }
            return arr.toString()
        }

        @JavascriptInterface
        fun phonePermStatus(): String = buildPermStatusObj().toString()

        @JavascriptInterface
        fun requestGeo() {
            runOnUiThread {
                try {
                    val granted = checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
                        checkSelfPermission(android.Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    if (granted) { deliverGeo(); return@runOnUiThread }
                    pendingGeo = true
                    geoPermLauncher.launch(arrayOf(android.Manifest.permission.ACCESS_FINE_LOCATION, android.Manifest.permission.ACCESS_COARSE_LOCATION))
                } catch (_: Exception) {
                    evalGeo(null, null)
                }
            }
        }

        @JavascriptInterface
        fun readPickedText(uriStr: String): String {
            return try {
                var s = uriStr
                if (s.contains("?u=")) {
                    try {
                        val inner = Uri.parse(s).getQueryParameter("u")
                        if (!inner.isNullOrEmpty()) s = inner
                    } catch (_: Exception) { }
                }
                val u = Uri.parse(s)
                when (u.scheme) {
                    "content" -> contentResolver.openInputStream(u)?.bufferedReader()?.use { it.readText() } ?: ""
                    "file" -> java.io.File("" + (u.path ?: s)).readText()
                    else -> if (s.startsWith("/")) java.io.File(s).readText() else ""
                }
            } catch (_: Exception) { "" }
        }

        @JavascriptInterface
        fun checkPowerRoot() {
            // Test the privilege actually granted to this app, without blocking the WebView.
            Thread {
                var granted = false
                var process: Process? = null
                try {
                    process = ProcessBuilder("su", "-c", "id -u").redirectErrorStream(true).start()
                    if (process.waitFor(15, java.util.concurrent.TimeUnit.SECONDS)) {
                        val uid = process.inputStream.bufferedReader().use { it.readLine() }
                        granted = process.exitValue() == 0 && uid?.trim() == "0"
                    }
                } catch (_: Exception) { }
                finally { process?.destroy() }
                webView?.post { webView?.evaluateJavascript("window.__esmairoPowerRootChanged && window.__esmairoPowerRootChanged($granted);", null) }
            }.start()
        }

        @JavascriptInterface
        fun powerAct(action: String): String = performPower(action).toString()

        @JavascriptInterface
        fun wol(mac: String): String {
            return try {
                val clean = mac.replace(Regex("[^0-9A-Fa-f]"), "")
                if (clean.length != 12) {
                    JSONObject().put("ok", false).put("error", "bad_mac").toString()
                } else {
                    val macBytes = ByteArray(6) { i -> clean.substring(i * 2, i * 2 + 2).toInt(16).toByte() }
                    val pkt = ByteArray(6 + 16 * 6)
                    java.util.Arrays.fill(pkt, 0, 6, 0xFF.toByte())
                    for (i in 0 until 16) System.arraycopy(macBytes, 0, pkt, 6 + i * 6, 6)
                    java.net.DatagramSocket().use { s ->
                        s.broadcast = true
                        s.send(java.net.DatagramPacket(pkt, pkt.size, java.net.InetAddress.getByName("255.255.255.255"), 9))
                        s.send(java.net.DatagramPacket(pkt, pkt.size, java.net.InetAddress.getByName("255.255.255.255"), 7))
                    }
                    JSONObject().put("ok", true).toString()
                }
            } catch (e: Exception) {
                JSONObject().put("ok", false).put("error", e.message ?: "err").toString()
            }
        }

        @JavascriptInterface
        fun requestCommsPerm(which: String) {
            runOnUiThread {
                pendingPermKey = which
                val perms = when (which.lowercase()) {
                    "contacts" -> arrayOf(android.Manifest.permission.READ_CONTACTS, android.Manifest.permission.WRITE_CONTACTS)
                    "sim" -> arrayOf(android.Manifest.permission.READ_PHONE_STATE)
                    "writecalls" -> arrayOf(android.Manifest.permission.WRITE_CALL_LOG)
                    "calls" -> arrayOf(android.Manifest.permission.READ_CALL_LOG, android.Manifest.permission.CALL_PHONE, android.Manifest.permission.READ_CONTACTS, android.Manifest.permission.READ_PHONE_STATE)
                    "sms" -> arrayOf(android.Manifest.permission.READ_SMS, android.Manifest.permission.SEND_SMS, android.Manifest.permission.RECEIVE_SMS, android.Manifest.permission.READ_CONTACTS, android.Manifest.permission.READ_PHONE_STATE)
                    else -> arrayOf(
                        android.Manifest.permission.READ_PHONE_STATE,
                        android.Manifest.permission.READ_CONTACTS,
                        android.Manifest.permission.WRITE_CONTACTS,
                        android.Manifest.permission.READ_CALL_LOG,
                        android.Manifest.permission.CALL_PHONE,
                        android.Manifest.permission.READ_SMS,
                        android.Manifest.permission.SEND_SMS,
                        android.Manifest.permission.RECEIVE_SMS
                    )
                }
                try {
                    commsPermLauncher.launch(perms)
                } catch (_: Exception) {
                    val status = buildPermStatusObj().toString()
                    webView?.evaluateJavascript("window.__esmairoPermDone && window.__esmairoPermDone('', $status);", null)
                }
            }
        }

        @JavascriptInterface
        fun loadContactsAsync(requestId: String) {
            Thread {
                val arr = JSONArray()
                try {
                    if (checkSelfPermission(android.Manifest.permission.READ_CONTACTS) == PackageManager.PERMISSION_GRANTED) {
                        val proj = arrayOf(
                            ContactsContract.CommonDataKinds.Phone.CONTACT_ID,
                            ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                            ContactsContract.CommonDataKinds.Phone.NUMBER,
                            ContactsContract.CommonDataKinds.Phone.TYPE,
                            ContactsContract.CommonDataKinds.Phone.PHOTO_THUMBNAIL_URI
                        )
                        val seen = HashSet<String>()
                        contentResolver.query(
                            ContactsContract.CommonDataKinds.Phone.CONTENT_URI,
                            proj,
                            null,
                            null,
                            "${ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME} COLLATE NOCASE ASC"
                        )?.use { c ->
                            while (c.moveToNext()) {
                                val id = c.getString(0) ?: ""
                                val name = c.getString(1) ?: ""
                                val num = (c.getString(2) ?: "").trim()
                                val ty = c.getInt(3)
                                if (num.isEmpty()) continue
                                val dk = "${name.lowercase()}|${num.replace(Regex("[\\s\\-()]"), "")}"
                                if (!seen.add(dk)) continue
                                arr.put(JSONObject().put("id", id).put("name", name.ifBlank { num }).put("number", num).put("type", ty).put("hasPhoto", !c.isNull(4)))
                            }
                        }
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "loadContactsAsync failed", e)
                }
                val json = arr.toString()
                webView?.post {
                    webView?.evaluateJavascript("window.__esmairoContactsDone && window.__esmairoContactsDone(${JSONObject.quote(requestId)}, $json);", null)
                }
            }.start()
        }

        @JavascriptInterface
        fun deleteCallLogs(idsJson: String): String {
            if (checkSelfPermission(android.Manifest.permission.WRITE_CALL_LOG) != PackageManager.PERMISSION_GRANTED) return JSONObject().put("ok", false).put("error", "permission").toString()
            return try {
                val input = JSONArray(idsJson)
                if (input.length() > 100000) throw IllegalArgumentException("too many")
                val ids = (0 until input.length()).map { input.getString(it) }.filter { it.matches(Regex("[0-9]+")) }.distinct()
                if (ids.size != input.length()) throw IllegalArgumentException("invalid ids")
                var deleted = 0
                for (chunk in ids.chunked(400)) {
                    val placeholders = chunk.joinToString(",") { "?" }
                    deleted += contentResolver.delete(CallLog.Calls.CONTENT_URI, "${CallLog.Calls._ID} IN ($placeholders)", chunk.toTypedArray())
                }
                JSONObject().put("ok", true).put("deleted", deleted).toString()
            } catch (_: Exception) { JSONObject().put("ok", false).put("error", "delete_failed").toString() }
        }

        @JavascriptInterface
        fun loadCallLogsAsync(requestId: String) {
            Thread {
                val arr = JSONArray()
                try {
                    if (checkSelfPermission(android.Manifest.permission.READ_CALL_LOG) == PackageManager.PERMISSION_GRANTED) {
                        val base = arrayOf(
                            CallLog.Calls._ID,
                            CallLog.Calls.CACHED_NAME,
                            CallLog.Calls.NUMBER,
                            CallLog.Calls.TYPE,
                            CallLog.Calls.DATE,
                            CallLog.Calls.DURATION,
                            CallLog.Calls.PHONE_ACCOUNT_ID
                        )
                        val order = "${CallLog.Calls.DATE} DESC"
                        var proj = base + arrayOf(CallLog.Calls.NUMBER_PRESENTATION, "subscription_id", "sim_slot_index")
                        var cc: android.database.Cursor? = null
                        try { cc = contentResolver.query(CallLog.Calls.CONTENT_URI, proj, null, null, order) } catch (_: Exception) { cc = null }
                        if (cc == null) { proj = base + arrayOf(CallLog.Calls.NUMBER_PRESENTATION); try { cc = contentResolver.query(CallLog.Calls.CONTENT_URI, proj, null, null, order) } catch (_: Exception) { cc = null } }
                        if (cc == null) { proj = base; try { cc = contentResolver.query(CallLog.Calls.CONTENT_URI, proj, null, null, order) } catch (_: Exception) { cc = null } }
                        val slotMap = subToSlotMap()
                        cc?.use { c ->
                            val presentationIdx = proj.indexOf(CallLog.Calls.NUMBER_PRESENTATION)
                            val simIdx = proj.indexOf("subscription_id")
                            val slotIdx = proj.indexOf("sim_slot_index")
                            while (c.moveToNext()) {
                                val id = c.getString(0) ?: ""
                                val nm = c.getString(1) ?: ""
                                val num = c.getString(2) ?: ""
                                val ty = c.getInt(3)
                                val dt = c.getLong(4)
                                val dur = c.getLong(5)
                                var subId = try { c.getString(6)?.toIntOrNull() ?: -1 } catch (_: Exception) { -1 }
                                if (simIdx >= 0) { try { if (!c.isNull(simIdx)) { val v = c.getInt(simIdx); if (v > 0) subId = v } } catch (_: Exception) { } }
                                var slot = -1
                                if (slotIdx >= 0) { try { if (!c.isNull(slotIdx)) slot = c.getInt(slotIdx) } catch (_: Exception) { } }
                                if (slot < 0 && subId > 0) slot = slotMap[subId] ?: -1
                                val item = JSONObject().put("id", id).put("name", nm).put("number", num).put("type", ty).put("date", dt).put("duration", dur).put("sim", subId).put("slot", slot)
                                if (presentationIdx >= 0 && !c.isNull(presentationIdx)) item.put("presentation", c.getInt(presentationIdx))
                                arr.put(item)
                            }
                        }
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "loadCallLogsAsync failed", e)
                }
                val json = arr.toString()
                webView?.post {
                    webView?.evaluateJavascript("window.__esmairoCallsDone && window.__esmairoCallsDone(${JSONObject.quote(requestId)}, $json);", null)
                }
            }.start()
        }

        @JavascriptInterface
        fun loadSmsAsync(requestId: String) {
            Thread {
                val arr = JSONArray()
                var failed = false
                try {
                    if (checkSelfPermission(android.Manifest.permission.READ_SMS) == PackageManager.PERMISSION_GRANTED) {
                        val base = arrayOf(
                            Telephony.Sms._ID,
                            Telephony.Sms.THREAD_ID,
                            Telephony.Sms.ADDRESS,
                            Telephony.Sms.BODY,
                            Telephony.Sms.DATE,
                            Telephony.Sms.TYPE,
                            Telephony.Sms.READ
                        )
                        val order = "${Telephony.Sms.DATE} DESC"
                        // Providers disagree on the SIM column name (AOSP uses sub_id).
                        // Ask for available columns, then fall back to the portable base projection.
                        var cc: android.database.Cursor? = try { contentResolver.query(Telephony.Sms.CONTENT_URI, null, null, null, order) } catch (_: Exception) { null }
                        if (cc == null) cc = try { contentResolver.query(Telephony.Sms.CONTENT_URI, base, null, null, order) } catch (_: Exception) { null }
                        if (cc == null) throw IllegalStateException("SMS provider returned no cursor")
                        val slotMap = subToSlotMap()
                        cc.use { c ->
                            fun indexOf(vararg names: String): Int = names.map { c.getColumnIndex(it) }.firstOrNull { it >= 0 } ?: -1
                            fun number(index: Int): Int = try { if (index >= 0 && !c.isNull(index)) c.getInt(index) else -1 } catch (_: Exception) { -1 }
                            fun text(name: String): String { val i = c.getColumnIndex(name); return if (i >= 0 && !c.isNull(i)) c.getString(i) ?: "" else "" }
                            val simIdx = indexOf("sub_id", "subscription_id")
                            val slotIdx = indexOf("sim_slot_index", "sim_slot", "slot_id", "phone_id", "sim_id")
                            while (c.moveToNext() && arr.length() < 1500) {
                                var subId = number(simIdx)
                                var slot = if (subId >= 0) slotMap[subId] ?: -1 else -1
                                if (slot < 0) {
                                    val rawSlot = number(slotIdx)
                                    if (rawSlot >= 0) { slot = rawSlot; subId = slotMap.entries.firstOrNull { it.value == rawSlot }?.key ?: subId }
                                }
                                arr.put(
                                    JSONObject()
                                        .put("id", text(Telephony.Sms._ID))
                                        .put("threadId", text(Telephony.Sms.THREAD_ID))
                                        .put("address", text(Telephony.Sms.ADDRESS))
                                        .put("body", text(Telephony.Sms.BODY))
                                        .put("date", text(Telephony.Sms.DATE).toLongOrNull() ?: 0L)
                                        .put("type", number(c.getColumnIndex(Telephony.Sms.TYPE)))
                                        .put("read", number(c.getColumnIndex(Telephony.Sms.READ)) == 1)
                                        .put("sim", subId)
                                        .put("slot", slot)
                                )
                            }
                        }
                    } else failed = true
                } catch (e: Exception) {
                    failed = true
                    Log.e(TAG, "loadSmsAsync failed", e)
                }
                val json = if (failed) "null" else arr.toString()
                webView?.post {
                    webView?.evaluateJavascript("window.__esmairoSmsDone && window.__esmairoSmsDone(${JSONObject.quote(requestId)}, $json);", null)
                }
            }.start()
        }

        // Read-only view of MMS already stored by another messaging app. This does
        // not handle WAP push or claim to download new MMS as the default app.
        @JavascriptInterface
        fun loadStoredMmsAsync(requestId: String) {
            Thread {
                val result = JSONArray()
                try {
                    if (checkSelfPermission(android.Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) throw SecurityException("READ_SMS required")
                    val projection = arrayOf("_id", "date", "msg_box", "sub")
                    val cursor = contentResolver.query(Uri.parse("content://mms"), projection, null, null, "date DESC")
                        ?: throw IllegalStateException("MMS provider unavailable")
                    cursor.use { c ->
                        while (c.moveToNext() && result.length() < 100) {
                            val id = c.getLong(0)
                            if (id < 0) continue
                            val parts = JSONArray()
                            contentResolver.query(Uri.parse("content://mms/$id/part"), arrayOf("_id", "ct", "text"), null, null, null)?.use { p ->
                                while (p.moveToNext() && parts.length() < 20) {
                                    val partId = p.getLong(0)
                                    val type = (p.getString(1) ?: "").lowercase(java.util.Locale.ROOT)
                                    if (type == "text/plain") {
                                        parts.put(JSONObject().put("type", "text").put("text", (p.getString(2) ?: "").take(8000)))
                                    } else if (partId >= 0 && (type.startsWith("image/") || type.startsWith("audio/") || type.startsWith("video/"))) {
                                        parts.put(JSONObject().put("type", "attachment").put("id", partId.toString()).put("mime", type.take(100)))
                                    }
                                }
                            }
                            val seconds = c.getLong(1).coerceIn(0L, Long.MAX_VALUE / 1000L)
                            result.put(JSONObject().put("id", id.toString()).put("date", seconds * 1000L)
                                .put("box", c.getInt(2)).put("subject", (c.getString(3) ?: "").take(500)).put("parts", parts))
                        }
                    }
                } catch (_: Exception) {
                    // Do not mistake a denied/unsupported provider for an empty inbox.
                    result.put(JSONObject().put("error", true))
                }
                val json = result.toString()
                webView?.post { webView?.evaluateJavascript("window.__esmairoMmsDone && window.__esmairoMmsDone(${JSONObject.quote(requestId)}, $json);", null) }
            }.start()
        }

        @JavascriptInterface
        fun openStoredMmsPart(rawId: String) {
            val id = rawId.toLongOrNull()?.takeIf { it >= 0 } ?: return
            if (checkSelfPermission(android.Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) return
            Thread {
                try {
                    val uri = Uri.parse("content://mms/part/$id")
                    val mime = contentResolver.query(uri, arrayOf("ct"), null, null, null)?.use { c ->
                        if (c.moveToFirst()) c.getString(0)?.lowercase(java.util.Locale.ROOT) else null
                    } ?: return@Thread
                    if (!(mime.startsWith("image/") || mime.startsWith("audio/") || mime.startsWith("video/"))) return@Thread
                    runOnUiThread {
                        try {
                            val view = Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime)
                                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            view.clipData = ClipData.newRawUri("MMS", uri)
                            startActivity(Intent.createChooser(view, ""))
                        } catch (_: Exception) { Toast.makeText(this@HubWebActivity, "Cannot open attachment", Toast.LENGTH_SHORT).show() }
                    }
                } catch (_: Exception) { }
            }.start()
        }

        // Handoff only: no MMS is sent until the user acts in another app.
        // Exclude this package to prevent the chooser from looping back into Hub.
        @JavascriptInterface
        fun openExternalMmsComposer(): Boolean {
            return try {
                val base = Intent(Intent.ACTION_SENDTO, Uri.parse("mmsto:"))
                    .addCategory(Intent.CATEGORY_DEFAULT)
                @Suppress("DEPRECATION")
                val matches = packageManager.queryIntentActivities(base, PackageManager.MATCH_DEFAULT_ONLY)
                val targets = matches.mapNotNull { resolved ->
                    val info = resolved.activityInfo ?: return@mapNotNull null
                    if (!info.exported || info.packageName == packageName) return@mapNotNull null
                    if (info.permission != null && checkSelfPermission(info.permission) != PackageManager.PERMISSION_GRANTED) return@mapNotNull null
                    Intent(base).setClassName(info.packageName, info.name)
                }.distinctBy { it.component?.packageName }
                if (targets.isEmpty()) return false
                val chooser = Intent.createChooser(targets.first(), "")
                if (targets.size > 1) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, targets.drop(1).toTypedArray())
                runOnUiThread {
                    try { startActivity(chooser) }
                    catch (_: Exception) { Toast.makeText(this@HubWebActivity, "Cannot open messaging app", Toast.LENGTH_SHORT).show() }
                }
                true
            } catch (_: Exception) { false }
        }

        @JavascriptInterface
        fun openIncomingCallSettings() {
            runOnUiThread {
                try {
                    val manager = getSystemService(android.app.NotificationManager::class.java)
                    val settings = if (Build.VERSION.SDK_INT >= 34 && manager != null && !manager.canUseFullScreenIntent()) {
                        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:$packageName"))
                    } else {
                        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                    }
                    startActivity(settings)
                } catch (_: Exception) {
                    try { startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))) } catch (_: Exception) { }
                }
            }
        }

        @JavascriptInterface
        fun placeCall(number: String) = placeCallWithSim(number, -1)

        @JavascriptInterface
        fun placeCallWithSim(number: String, subId: Int) {
            val clean = number.replace(Regex("[^0-9+*#]"), "")
            if (clean.isEmpty()) return
            runOnUiThread {
                if (checkSelfPermission(android.Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED) {
                    doPlaceCallWithSim(clean, subId)
                } else {
                    pendingCallNumber = clean
                    pendingCallSubId = subId
                    pendingPermKey = "call"
                    try {
                        commsPermLauncher.launch(arrayOf(android.Manifest.permission.CALL_PHONE, android.Manifest.permission.READ_PHONE_STATE))
                    } catch (_: Exception) {
                        Toast.makeText(this@HubWebActivity, "Grant Phone permission in App Info", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }

        @JavascriptInterface
        fun sendSmsDirect(number: String, body: String): String = sendSmsDirectWithSim(number, body, -1)

        @JavascriptInterface
        fun sendSmsDirectWithSim(number: String, body: String, subId: Int): String {
            val clean = number.replace(Regex("[^0-9+*#]"), "")
            if (clean.isEmpty() || body.isBlank()) {
                return JSONObject().put("ok", false).put("error", "empty").toString()
            }
            if (checkSelfPermission(android.Manifest.permission.SEND_SMS) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread {
                    pendingPermKey = "sms"
                    try {
                        commsPermLauncher.launch(arrayOf(android.Manifest.permission.SEND_SMS, android.Manifest.permission.READ_SMS, android.Manifest.permission.READ_PHONE_STATE))
                    } catch (_: Exception) { }
                }
                return JSONObject().put("ok", false).put("error", "perm_requested").toString()
            }
            val ok = doSendSms(clean, body, subId)
            return JSONObject().put("ok", ok).put("error", if (ok) "" else "send_failed").toString()
        }

        @JavascriptInterface
        fun takeCommsIntentJson(): String = takeCommsIntent()

        @JavascriptInterface
        fun takeShortcutTab(): String = this@HubWebActivity.takeShortcutTab()

        @JavascriptInterface
        fun exitCommsShortcut() { runOnUiThread { if (!moveTaskToBack(true)) finish() } }

        @JavascriptInterface
        fun openCallRecordingSettings() {
            runOnUiThread { try { startActivity(Intent(this@HubWebActivity, CallRecordingSettingsActivity::class.java)) } catch (_: Exception) { } }
        }

        @JavascriptInterface
        fun pinToolShortcut(tool: String, label: String): String {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !tool.matches(Regex("[a-z][a-z0-9_]{0,39}")))
                return JSONObject().put("ok", false).put("error", "invalid").toString()
            return try {
                val manager = getSystemService(ShortcutManager::class.java)
                if (manager == null || !manager.isRequestPinShortcutSupported) JSONObject().put("ok", false).put("error", "unsupported").toString()
                else {
                    val title = label.trim().take(40).ifBlank { "ESMAIRO Hub" }
                    val icon = when (tool) {
                        "esphone" -> Icon.createWithResource(this@HubWebActivity, R.mipmap.ic_module_phone)
                        "essms" -> Icon.createWithResource(this@HubWebActivity, R.mipmap.ic_module_messages)
                        "browser" -> Icon.createWithResource(this@HubWebActivity, R.mipmap.ic_module_browser)
                        "downloads" -> Icon.createWithResource(this@HubWebActivity, R.mipmap.ic_module_downloads)
                        else -> {
                            val palette = intArrayOf(Color.rgb(36, 83, 158), Color.rgb(12, 113, 113), Color.rgb(101, 70, 155), Color.rgb(156, 81, 67), Color.rgb(34, 112, 85))
                            val base = palette[Math.floorMod(tool.hashCode(), palette.size)]
                            val bitmap = Bitmap.createBitmap(192, 192, Bitmap.Config.ARGB_8888)
                            val canvas = Canvas(bitmap)
                            val paint = android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG)
                            paint.color = base; canvas.drawRoundRect(6f, 6f, 186f, 186f, 44f, 44f, paint)
                            paint.color = Color.argb(38, 255, 255, 255); canvas.drawCircle(138f, 50f, 55f, paint)
                            paint.color = Color.WHITE; paint.typeface = android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.BOLD)
                            paint.textAlign = android.graphics.Paint.Align.CENTER; paint.textSize = 92f
                            val symbol = title.firstOrNull()?.uppercase() ?: "E"
                            canvas.drawText(symbol, 96f, 96f - (paint.ascent() + paint.descent()) / 2f, paint)
                            Icon.createWithBitmap(bitmap)
                        }
                    }
                    val launch = Intent(this@HubWebActivity, HubWebActivity::class.java).apply {
                        action = "com.esmairo.hub.OPEN_" + tool.uppercase(java.util.Locale.ROOT)
                        putExtra(EXTRA_TAB, tool)
                    }
                    val id = if (tool == "esphone" || tool == "essms") "comms_" + tool else "tool_" + tool
                    val shortcut = ShortcutInfo.Builder(this@HubWebActivity, id).setShortLabel(title)
                        .setIcon(icon).setIntent(launch).build()
                    JSONObject().put("ok", manager.requestPinShortcut(shortcut, null)).toString()
                }
            } catch (_: Exception) { JSONObject().put("ok", false).put("error", "failed").toString() }
        }

        @JavascriptInterface
        fun pinCommsShortcut(tool: String, lang: String): String {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || tool !in listOf("esphone", "essms"))
                return JSONObject().put("ok", false).put("error", "unsupported").toString()
            return try {
                val manager = getSystemService(ShortcutManager::class.java)
                if (manager == null || !manager.isRequestPinShortcutSupported)
                    JSONObject().put("ok", false).put("error", "unsupported").toString()
                else {
                    val name = when (lang) {
                        "fa" -> if (tool == "esphone") "تلفن ESMAIRO" else "پیامک ESMAIRO"
                        "ar" -> if (tool == "esphone") "هاتف ESMAIRO" else "رسائل ESMAIRO"
                        else -> if (tool == "esphone") "ESMAIRO Phone" else "ESMAIRO Messages"
                    }
                    val icon = if (tool == "esphone") R.mipmap.ic_module_phone else R.mipmap.ic_module_messages
                    val launch = Intent(this@HubWebActivity, HubWebActivity::class.java).apply {
                        action = "com.esmairo.hub.OPEN_" + tool.uppercase()
                        putExtra(EXTRA_TAB, tool)
                    }
                    val shortcut = ShortcutInfo.Builder(this@HubWebActivity, "comms_" + tool)
                        .setShortLabel(name).setIcon(Icon.createWithResource(this@HubWebActivity, icon))
                        .setIntent(launch).build()
                    JSONObject().put("ok", manager.requestPinShortcut(shortcut, null)).toString()
                }
            } catch (_: Exception) { JSONObject().put("ok", false).put("error", "failed").toString() }
        }

        @JavascriptInterface
        fun isDefaultDialer(): Boolean = isDefaultDialerApp()

        @JavascriptInterface
        fun isDefaultSms(): Boolean = isDefaultSmsApp()

        @JavascriptInterface
        fun setDefaultSms() {
            runOnUiThread {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val rm = getSystemService(RoleManager::class.java)
                        if (rm != null && rm.isRoleAvailable(RoleManager.ROLE_SMS)) {
                            startActivityForResult(rm.createRequestRoleIntent(RoleManager.ROLE_SMS), 9124)
                            return@runOnUiThread
                        }
                    }
                    val i = Intent(Telephony.Sms.Intents.ACTION_CHANGE_DEFAULT).apply {
                        putExtra(Telephony.Sms.Intents.EXTRA_PACKAGE_NAME, packageName)
                    }
                    startActivity(i)
                } catch (_: Exception) {
                    openAppInfo()
                }
            }
        }

        @JavascriptInterface
        fun smsSpamState(): String = try { SmsSpamScheduler.state(this@HubWebActivity).toString() } catch (_: Exception) { "{}" }
        @JavascriptInterface
        fun smsSpamSchedule(ids: String, minutes: Long): String = try { SmsSpamScheduler.schedule(this@HubWebActivity, JSONArray(ids), minutes).toString() } catch (_: Exception) { "{\"ok\":false}" }
        @JavascriptInterface
        fun smsSpamRule(sender: String, minutes: Long): String = try { SmsSpamScheduler.setRule(this@HubWebActivity, sender, minutes).toString() } catch (_: Exception) { "{\"ok\":false}" }
        @JavascriptInterface
        fun smsSpamCancel(id: String): String = try { SmsSpamScheduler.cancel(this@HubWebActivity, id.toLong()).toString() } catch (_: Exception) { "{\"ok\":false}" }

        @JavascriptInterface
        fun deleteSmsJson(idsJson: String): String {
            if (!isDefaultSmsApp()) {
                return JSONObject().put("ok", false).put("deleted", 0).put("needDefaultSms", true).put("error", "not_default_sms").toString()
            }
            return try {
                val arr = JSONArray(idsJson)
                val cleanIds = ArrayList<String>()
                for (i in 0 until arr.length()) {
                    val raw = arr.optString(i, "").trim()
                    if (raw.matches(Regex("^\\d+$"))) cleanIds.add(raw)
                }
                if (cleanIds.isEmpty()) {
                    return JSONObject().put("ok", false).put("deleted", 0).put("needDefaultSms", false).put("error", "empty").toString()
                }
                var total = 0
                val chunkSize = 200
                var pos = 0
                while (pos < cleanIds.size) {
                    val chunk = cleanIds.subList(pos, minOf(pos + chunkSize, cleanIds.size))
                    val placeholders = chunk.joinToString(",") { "?" }
                    total += contentResolver.delete(
                        Telephony.Sms.CONTENT_URI,
                        "${Telephony.Sms._ID} IN ($placeholders)",
                        chunk.toTypedArray()
                    )
                    pos += chunkSize
                }
                JSONObject().put("ok", total > 0).put("deleted", total).put("needDefaultSms", false).put("error", if (total > 0) "" else "delete_failed").toString()
            } catch (e: Exception) {
                Log.e(TAG, "deleteSmsJson failed", e)
                JSONObject().put("ok", false).put("deleted", 0).put("needDefaultSms", false).put("error", e.message ?: "error").toString()
            }
        }

        @JavascriptInterface
        fun deleteSmsThread(threadId: String, address: String): String {
            if (!isDefaultSmsApp()) {
                return JSONObject().put("ok", false).put("deleted", 0).put("needDefaultSms", true).put("error", "not_default_sms").toString()
            }
            return try {
                var total = 0
                val tid = threadId.trim()
                val addr = address.trim()
                if (tid.matches(Regex("^\\d+$"))) {
                    total = contentResolver.delete(
                        Telephony.Sms.CONTENT_URI,
                        "${Telephony.Sms.THREAD_ID} = ?",
                        arrayOf(tid)
                    )
                    if (total == 0) {
                        total = contentResolver.delete(Uri.parse("content://sms/conversations/$tid"), null, null)
                    }
                }
                if (total == 0 && addr.isNotEmpty()) {
                    total = contentResolver.delete(
                        Telephony.Sms.CONTENT_URI,
                        "${Telephony.Sms.ADDRESS} = ?",
                        arrayOf(addr)
                    )
                }
                JSONObject().put("ok", total > 0).put("deleted", total).put("needDefaultSms", false).put("error", if (total > 0) "" else "delete_failed").toString()
            } catch (e: Exception) {
                Log.e(TAG, "deleteSmsThread failed", e)
                JSONObject().put("ok", false).put("deleted", 0).put("needDefaultSms", false).put("error", e.message ?: "error").toString()
            }
        }

        @JavascriptInterface
        fun setDefaultDialer() {
            runOnUiThread {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val rm = getSystemService(RoleManager::class.java)
                        if (rm != null && rm.isRoleAvailable(RoleManager.ROLE_DIALER)) {
                            startActivityForResult(rm.createRequestRoleIntent(RoleManager.ROLE_DIALER), 9123)
                            return@runOnUiThread
                        }
                    }
                    val i = Intent(TelecomManager.ACTION_CHANGE_DEFAULT_DIALER).apply {
                        putExtra(TelecomManager.EXTRA_CHANGE_DEFAULT_DIALER_PACKAGE_NAME, packageName)
                    }
                    startActivity(i)
                } catch (_: Exception) {
                    openAppInfo()
                }
            }
        }

        @JavascriptInterface
        fun openAppInfo() {
            runOnUiThread {
                try {
                    val i = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName"))
                    startActivity(i)
                } catch (_: Exception) { }
            }
        }

        @JavascriptInterface
        fun openSmsCompose(number: String, body: String) {
            runOnUiThread {
                try {
                    val uri = if (number.isNotBlank()) Uri.parse("smsto:${Uri.encode(number)}") else Uri.parse("smsto:")
                    val i = Intent(Intent.ACTION_SENDTO, uri)
                    if (body.isNotBlank()) i.putExtra("sms_body", body)
                    startActivity(i)
                } catch (_: Exception) {
                    Toast.makeText(this@HubWebActivity, "No SMS app found", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun addContactNative(name: String, number: String) {
            runOnUiThread {
                try {
                    val i = Intent(ContactsContract.Intents.Insert.ACTION).apply {
                        type = ContactsContract.RawContacts.CONTENT_TYPE
                        if (name.isNotBlank()) putExtra(ContactsContract.Intents.Insert.NAME, name)
                        if (number.isNotBlank()) putExtra(ContactsContract.Intents.Insert.PHONE, number)
                    }
                    startActivity(i)
                } catch (_: Exception) { }
            }
        }

        @JavascriptInterface
        fun importContactsJson(jsonStr: String): String {
            return try {
                if (checkSelfPermission(android.Manifest.permission.WRITE_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
                    return JSONObject().put("ok", false).put("error", "no_perm").toString()
                }
                val arr = JSONArray(jsonStr)
                var count = 0
                for (i in 0 until minOf(arr.length(), 1000)) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val nm = obj.optString("name", "").trim()
                    val num = obj.optString("number", "").trim()
                    if (num.isEmpty()) continue
                    val ops = ArrayList<ContentProviderOperation>()
                    ops.add(
                        ContentProviderOperation.newInsert(ContactsContract.RawContacts.CONTENT_URI)
                            .withValue(ContactsContract.RawContacts.ACCOUNT_TYPE, null)
                            .withValue(ContactsContract.RawContacts.ACCOUNT_NAME, null)
                            .build()
                    )
                    if (nm.isNotEmpty()) {
                        ops.add(
                            ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                                .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                                .withValue(ContactsContract.Data.MIMETYPE, ContactsContract.CommonDataKinds.StructuredName.CONTENT_ITEM_TYPE)
                                .withValue(ContactsContract.CommonDataKinds.StructuredName.DISPLAY_NAME, nm)
                                .build()
                        )
                    }
                    ops.add(
                        ContentProviderOperation.newInsert(ContactsContract.Data.CONTENT_URI)
                            .withValueBackReference(ContactsContract.Data.RAW_CONTACT_ID, 0)
                            .withValue(ContactsContract.Data.MIMETYPE, ContactsContract.CommonDataKinds.Phone.CONTENT_ITEM_TYPE)
                            .withValue(ContactsContract.CommonDataKinds.Phone.NUMBER, num)
                            .withValue(ContactsContract.CommonDataKinds.Phone.TYPE, ContactsContract.CommonDataKinds.Phone.TYPE_MOBILE)
                            .build()
                    )
                    contentResolver.applyBatch(ContactsContract.AUTHORITY, ops)
                    count++
                }
                JSONObject().put("ok", true).put("count", count).toString()
            } catch (e: Exception) {
                JSONObject().put("ok", false).put("error", e.message ?: "import_failed").toString()
            }
        }

        @JavascriptInterface
        fun printHtml(title: String, html: String) {
            runOnUiThread {
                try {
                    printWebView?.destroy()
                    val pwv = WebView(this@HubWebActivity)
                    printWebView = pwv
                    pwv.webViewClient = object : WebViewClient() {
                        override fun onPageFinished(view: WebView?, url: String?) {
                            val pm = getSystemService(Context.PRINT_SERVICE) as PrintManager
                            val jobName = title.ifBlank { "ESMAIRO Document" }
                            val adapter = pwv.createPrintDocumentAdapter(jobName)
                            pm.print(jobName, adapter, PrintAttributes.Builder().build())
                        }
                    }
                    pwv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
                } catch (e: Exception) {
                    Toast.makeText(this@HubWebActivity, e.message ?: "Print failed", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun launchTarget(target: String) {
            runOnUiThread {
                try {
                    if (target.startsWith("android-setting:")) {
                        val key = target.removePrefix("android-setting:").uppercase()
                        val act = when (key) {
                            "WIFI" -> Settings.ACTION_WIFI_SETTINGS
                            "BT", "BLUETOOTH" -> Settings.ACTION_BLUETOOTH_SETTINGS
                            "NET", "HOTSPOT", "WIRELESS" -> Settings.ACTION_WIRELESS_SETTINGS
                            "DISPLAY" -> Settings.ACTION_DISPLAY_SETTINGS
                            "SOUND" -> Settings.ACTION_SOUND_SETTINGS
                            "BATTERY" -> Settings.ACTION_BATTERY_SAVER_SETTINGS
                            "STORAGE" -> Settings.ACTION_INTERNAL_STORAGE_SETTINGS
                            "APPS" -> Settings.ACTION_APPLICATION_SETTINGS
                            "DATE" -> Settings.ACTION_DATE_SETTINGS
                            "DOWNLOADS", "FILES" -> {
                                try {
                                    startActivity(Intent(DownloadManager.ACTION_VIEW_DOWNLOADS))
                                    return@runOnUiThread
                                } catch (_: Exception) {
                                    Settings.ACTION_INTERNAL_STORAGE_SETTINGS
                                }
                            }
                            else -> Settings.ACTION_SETTINGS
                        }
                        try {
                            startActivity(Intent(act))
                        } catch (_: Exception) {
                            startActivity(Intent(Settings.ACTION_SETTINGS))
                        }
                        return@runOnUiThread
                    }
                    if (target.contains("__esmairo_uri?")) {
                        val pu = Uri.parse(target)
                        val rawU = pu.getQueryParameter("u")
                        val nm = pu.getQueryParameter("name") ?: ""
                        if (!rawU.isNullOrBlank()) {
                            val cu = Uri.parse(rawU)
                            val ext = nm.substringAfterLast('.', "").lowercase()
                            val mime = contentResolver.getType(cu)
                                ?: MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)
                                ?: "*/*"
                            val vi = Intent(Intent.ACTION_VIEW).apply {
                                setDataAndType(cu, mime)
                                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            }
                            startActivity(Intent.createChooser(vi, nm.ifBlank { "Open with" }))
                            return@runOnUiThread
                        }
                    }
                    if (target.startsWith("http://") || target.startsWith("https://")) {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(target)))
                        return@runOnUiThread
                    }
                    val launch = packageManager.getLaunchIntentForPackage(target)
                    if (launch != null) {
                        startActivity(launch)
                        return@runOnUiThread
                    }
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(target)))
                } catch (_: Exception) {
                    Toast.makeText(this@HubWebActivity, "Cannot open: $target", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun getLicenseJson(): String {
            val ctx = this@HubWebActivity
            val key = LicenseStore.loadKey(ctx)
            val g = LicenseStore.evaluateGrace(ctx)
            return JSONObject()
                .put("licensed", g.licensed)
                .put("hardLock", g.hardLock)
                .put("plan", if (g.licensed) LicenseStore.loadPlan(ctx) else JSONObject.NULL)
                .put("expires", LicenseStore.loadExpires(ctx) ?: JSONObject.NULL)
                .put("keyMasked", if (key != null) LicenseStore.maskKey(key) else "")
                .put("maxFreeApps", LicenseStore.FREE_MAX_APPS)
                .put("maxFreeGroups", 1)
                .toString()
        }

        /** Force an online re-validation (used by the lock screen retry + settings refresh). */
        @JavascriptInterface
        fun refreshLicense(): String {
            LicenseStore.revalidate(this@HubWebActivity)
            return getLicenseJson()
        }

        @JavascriptInterface
        fun licenseRequestAsync(id: String, action: String, key: String, reclaim: Boolean) {
            licenseExecutor.execute {
                val result = try {
                    when (action) {
                        "refresh" -> refreshLicense()
                        "submit" -> submitLicense(key, reclaim)
                        "clear" -> clearLicense()
                        else -> "null"
                    }
                } catch (_: Exception) { "null" }
                val script = "window.__esmairoLicenseDone && window.__esmairoLicenseDone(${JSONObject.quote(id)}, ${JSONObject.quote(result)});"
                webView?.post { webView?.evaluateJavascript(script, null) }
            }
        }

        @JavascriptInterface
        fun getMonLiveAsync(id: String) {
            Thread {
                val result = try { buildMonLiveJson() } catch (_: Exception) { "null" }
                val script = "window.__esmairoMonDone && window.__esmairoMonDone(${JSONObject.quote(id)}, ${JSONObject.quote(result)});"
                webView?.post { webView?.evaluateJavascript(script, null) }
            }.start()
        }

        /** Sets the telemetry push interval from JS (settings → monitor interval). */
        @JavascriptInterface
        fun setMonInterval(ms: Long) {
            monIntervalMs = ms.coerceIn(5000L, 3600000L)
        }

        @JavascriptInterface
        fun getBootJson(): String {
            val ctx = this@HubWebActivity
            val branding = JSONObject()
                .put("en", LicenseStore.loadPoweredBy(ctx, "en"))
                .put("fa", LicenseStore.loadPoweredBy(ctx, "fa"))
                .put("ar", LicenseStore.loadPoweredBy(ctx, "ar"))
            val ver = try {
                @Suppress("DEPRECATION")
                packageManager.getPackageInfo(packageName, 0).versionName ?: "3.0.14"
            } catch (_: Exception) { "3.0.14" }
            return JSONObject()
                .put("appVersion", ver)
                .put("ua", "ESMAIROHubAndroid/3.0.14")
                .put("license", JSONObject(getLicenseJson()))
                .put("branding", branding)
                .put("maxFreeApps", LicenseStore.FREE_MAX_APPS)
                .put("maxFreeGroups", 1)
                .put("pop", JSONArray())
                .toString()
        }

        @JavascriptInterface
        fun submitLicense(rawKey: String, reclaim: Boolean = false): String {
            val ctx = this@HubWebActivity
            val key = LicenseStore.normalizeKey(rawKey)
            if (key.isEmpty()) return JSONObject().put("ok", false).put("error", "Please enter a license key.").toString()
            val res = WorkerApi.checkKey(key, LicenseStore.getDeviceId(ctx), LicenseStore.getLegacyDeviceId(ctx), reclaim)
            return if (res.ok) {
                LicenseStore.clearLegacyDeviceId(ctx)
                LicenseStore.save(ctx, key, res.plan, res.expires, res.offlineDays)
                JSONObject().put("ok", true).put("status", JSONObject(getLicenseJson())).toString()
            } else {
                JSONObject()
                    .put("ok", false)
                    .put("code", res.code ?: "")
                    .put("canReclaim", res.canReclaim)
                    .put("error", res.error ?: "Invalid license key.")
                    .toString()
            }
        }

        @JavascriptInterface
        fun clearLicense(): String {
            val ctx = this@HubWebActivity
            val key = LicenseStore.loadKey(ctx)
            if (key != null) {
                WorkerApi.deactivate(key, LicenseStore.getDeviceId(ctx), LicenseStore.getLegacyDeviceId(ctx))
            }
            LicenseStore.clearLicense(ctx)
            return JSONObject().put("ok", true).put("status", JSONObject(getLicenseJson())).toString()
        }

        @JavascriptInterface
        fun factoryReset(includeLicense: Boolean): String {
            LicenseStore.factoryReset(this@HubWebActivity, includeLicense)
            return JSONObject().put("ok", true).toString()
        }

        @JavascriptInterface
        fun fetchJson(rawUrl: String): String {
            return try {
                if (!rawUrl.startsWith("https://") && !rawUrl.startsWith("http://")) return "null"
                val conn = URL(rawUrl).openConnection() as HttpURLConnection
                conn.connectTimeout = 10000
                conn.readTimeout = 12000
                conn.setRequestProperty("User-Agent", "ESMAIRO-Hub/3.0.14 (Android; https://github.com/SENFIB/ESMAIRO-Hub)")
                val code = conn.responseCode
                val body = (if (code in 200..299) conn.inputStream else conn.errorStream)?.bufferedReader()?.use { it.readText() } ?: "null"
                conn.disconnect()
                body
            } catch (_: Exception) {
                "null"
            }
        }

        @JavascriptInterface
        fun fetchJsonAsync(requestId: String, rawUrl: String) {
            Thread {
                val result = fetchJson(rawUrl)
                val script = "window.__esmairoJsonDone && window.__esmairoJsonDone(${JSONObject.quote(requestId)}, ${JSONObject.quote(result)});"
                webView?.post { webView?.evaluateJavascript(script, null) }
            }.start()
        }

        @JavascriptInterface
        fun saveReminders(raw: String) {
            try { ReminderScheduler.save(applicationContext, JSONArray(raw)) } catch (_: Exception) { }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !(getSystemService(Context.ALARM_SERVICE) as android.app.AlarmManager).canScheduleExactAlarms() && !getSharedPreferences("reminder_permission", MODE_PRIVATE).getBoolean("asked", false)) {
                getSharedPreferences("reminder_permission", MODE_PRIVATE).edit().putBoolean("asked", true).apply()
                runOnUiThread {
                    AlertDialog.Builder(this@HubWebActivity)
                        .setMessage("برای هشدارهای دقیق، دسترسی هشدار و یادآور را در تنظیمات فعال کنید. / Allow exact alarms for reliable reminders.")
                        .setPositiveButton(android.R.string.ok) { _, _ -> try { startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:$packageName"))) } catch (_: Exception) { } }
                        .setNegativeButton(android.R.string.cancel, null).show()
                }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread { requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 1192) }
            }
        }
        @JavascriptInterface
        fun loadReminders(): String = ReminderScheduler.load(applicationContext).toString()

        @JavascriptInterface
        fun startCompass(lat: Double, lon: Double): Boolean = beginCompass(lat, lon)

        @JavascriptInterface
        fun stopCompass() { runOnUiThread { stopCompassSensor() } }

        @JavascriptInterface
        fun musicSessionUpdate(title: String, playing: Boolean, position: Double, duration: Double) { runOnUiThread { if (musicNotification == null) musicNotification = MusicNotification(this@HubWebActivity); musicNotification?.update(title, playing, position, duration) } }
        @JavascriptInterface
        fun musicSessionStop() { runOnUiThread { musicNotification?.release(); musicNotification = null } }
        @JavascriptInterface
        fun inlineVideoPlay(url: String) { runOnUiThread { if (inlineVideo == null) inlineVideo = InlineVideo(this@HubWebActivity, rootFrame); inlineVideo?.play(url) } }
        @JavascriptInterface
        fun inlineVideoCommand(name: String, value: Double) { runOnUiThread { inlineVideo?.command(name, value) } }
        @JavascriptInterface
        fun inlineVideoFullscreen(on: Boolean) { runOnUiThread { setInlineVideoFullscreen(on) } }
        @JavascriptInterface
        fun inlineVideoStop() { runOnUiThread { inlineVideo?.release(); inlineVideo = null } }
        @JavascriptInterface
        fun inlineVideoPosition(x: Double, y: Double, w: Double, h: Double, scale: Double, visible: Boolean) {
            runOnUiThread { inlineVideo?.position(x, y, w, h, scale, visible) }
        }

        @JavascriptInterface
        fun inlineNavigate(url: String, tabId: Int) { runOnUiThread { showInlineBrowser(tabId, url) } }

        @JavascriptInterface
        fun inlineClose(tabId: Int) { runOnUiThread { closeInlineBrowser(tabId) } }

        @JavascriptInterface
        fun inlineCommand(name: String) {
            runOnUiThread {
                val browser = inlineBrowser ?: return@runOnUiThread
                when (name) {
                    "back" -> if (browser.canGoBack()) browser.goBack()
                    "forward" -> if (browser.canGoForward()) browser.goForward()
                    "reload" -> browser.reload()
                }
                Unit
            }
        }

        @JavascriptInterface
        fun inlinePosition(x: Double, y: Double, w: Double, h: Double, scale: Double, visible: Boolean, tabId: Int, url: String) {
            runOnUiThread { positionInlineBrowser(x, y, w, h, scale, visible, tabId, url) }
        }

        @JavascriptInterface
        fun openBrowser(url: String) {
            runOnUiThread { startActivity(Intent(this@HubWebActivity, BrowserActivity::class.java).putExtra("url", url)) }
        }

        @JavascriptInterface
        fun openExternal(url: String) {
            runOnUiThread {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                } catch (_: Exception) { }
            }
        }

        @JavascriptInterface
        fun openDownloads(url: String) {
            runOnUiThread {
                val i = Intent(this@HubWebActivity, DownloadManagerActivity::class.java)
                if (url.isNotBlank()) i.putExtra("url", url)
                startActivity(i)
            }
        }

        @JavascriptInterface
        fun clipRead(): String {
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            return cm.primaryClip?.getItemAt(0)?.text?.toString() ?: ""
        }

        @JavascriptInterface
        fun clipWrite(text: String): Boolean {
            val cm = getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            cm.setPrimaryClip(ClipData.newPlainText("ESMAIRO Hub", text))
            return true
        }

        @JavascriptInterface
        fun saveTextFile(name: String, text: String): String {
            return saveBytesToDownloads(name, text.toByteArray(Charsets.UTF_8), "text/plain").toString()
        }

        @JavascriptInterface
        fun saveBinaryBase64(name: String, b64: String, mime: String): String {
            return try {
                saveBytesToDownloads(name, Base64.decode(b64, Base64.DEFAULT), mime).toString()
            } catch (e: Exception) {
                JSONObject().put("ok", false).put("error", e.message ?: "Decode failed").toString()
            }
        }

        @JavascriptInterface
        fun showToast(msg: String) {
            runOnUiThread { Toast.makeText(this@HubWebActivity, msg, Toast.LENGTH_SHORT).show() }
        }
    }

    override fun onDestroy() {
        unregisterSmsObserver()
        musicNotification?.release(); musicNotification = null
        inlineVideo?.release(); inlineVideo = null
        inlineBrowsers.keys.toList().forEach { closeInlineBrowser(it) }
        inlineBrowser = null; inlineBrowserBox = null
        stopCompassSensor()
        stopLinkServer()
        licenseExecutor.shutdown()
        monRunning = false
        mainHandler.removeCallbacks(monRunnable)
        iconCache.evictAll()
        printWebView?.destroy()
        printWebView = null
        webView?.let { rootFrame.removeView(it); it.destroy() }
        webView = null
        super.onDestroy()
    }
}

package com.esmairo.hub

import android.annotation.SuppressLint
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL

/**
 * ESMAIRO Hub Full Suite (Android WebView).
 * Embeds the exact same renderer/ bundle as Windows Installer & Portable
 * (copied at build time via Gradle syncWebRenderer task — zero duplication):
 *   - ESMAIRO Docs, Sheets, Slides & Base (4 offline Office apps)
 *   - All 31 offline tools (Windows-style Calculator, World Clock, 3-Calendar Alarms, etc.)
 *   - Music Player with all 68 unique pause-freezing visualizers & Auto-Next toggle
 *   - Video Player, Weather, Download Manager integration, Localized FA/AR/EN digits
 */
class HubWebActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_TAB = "extra_tab"
        private const val APP_HOST = "appassets.androidplatform.net"
        private const val BASE_URL = "https://$APP_HOST/assets/hub/index.html"
    }

    private lateinit var webView: WebView
    private lateinit var rootFrame: FrameLayout
    private var customView: View? = null
    private var customCallback: WebChromeClient.CustomViewCallback? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        rootFrame = FrameLayout(this)
        rootFrame.setBackgroundColor(Color.parseColor("#0b0f17"))
        webView = WebView(this)
        rootFrame.addView(
            webView,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        )
        setContentView(rootFrame)

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain(APP_HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            useWideViewPort = true
            loadWithOverviewMode = true
            userAgentString = "$userAgentString ESMAIROHubAndroid/2.7"
        }

        webView.addJavascriptInterface(AndroidHubBridge(), "EsmairoAndroidHub")

        webView.webChromeClient = object : WebChromeClient() {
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
                webView.visibility = View.GONE
            }

            override fun onHideCustomView() {
                customView?.let { rootFrame.removeView(it) }
                customView = null
                customCallback?.onCustomViewHidden()
                customCallback = null
                webView.visibility = View.VISIBLE
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                val uri = request.url
                if (uri.host == APP_HOST && uri.path == "/assets/hub/android-shim.js") {
                    return WebResourceResponse(
                        "application/javascript",
                        "utf-8",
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
                            ByteArrayInputStream(out.toByteArray(Charsets.UTF_8))
                        )
                    } catch (_: Exception) {
                        assetLoader.shouldInterceptRequest(uri)
                    }
                }
                return assetLoader.shouldInterceptRequest(uri)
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

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (customView != null) {
                    webView.webChromeClient?.onHideCustomView()
                } else if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        val startTab = intent.getStringExtra(EXTRA_TAB) ?: ""
        val target = if (startTab.isNotBlank()) "$BASE_URL?tab=$startTab" else BASE_URL
        webView.loadUrl(target)
    }

    private fun buildApiShimJs(): String {
        return """
(function(){
  if (window.api) return;
  const B = window.EsmairoAndroidHub;
  const noop = () => {};
  const okP = (v) => Promise.resolve(v);
  const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
  const handlers = {
    boot: () => okP(parse(B.getBootJson(), { appVersion: '2.7.0', pop: [], license: { licensed: false, maxFreeApps: 5, maxFreeGroups: 1 } })),
    load: () => okP(parse(B.loadState(), null)),
    save: (d) => { try { B.saveState(JSON.stringify(d)); } catch {} return okP(true); },
    saveNow: (d) => { try { B.saveState(JSON.stringify(d)); } catch {} return okP(true); },
    prefs: () => okP(true),
    appReady: () => okP(true),
    apps: () => okP([]),
    open: (u) => { B.openExternal(String(u || '')); return okP(true); },
    launch: (x) => { const u = x && (x.url || x.path); if (u) B.openExternal(String(u)); return okP({ ok: true }); },
    licenseStatus: () => okP(parse(B.getLicenseJson(), { licensed: false, maxFreeApps: 5, maxFreeGroups: 1 })),
    licenseSubmit: (k, rec) => okP(parse(B.submitLicense(String(k || ''), Boolean(rec)), { ok: false, error: 'Error' })),
    licenseClear: () => okP(parse(B.clearLicense(), { ok: true })),
    factoryReset: (o) => okP(parse(B.factoryReset(Boolean(o && o.includeLicense)), { ok: true })),
    json: (url) => okP(parse(B.fetchJson(String(url || '')), null)),
    clipRead: () => okP(String(B.clipRead() || '')),
    clipWrite: (t) => okP(Boolean(B.clipWrite(String(t || '')))),
    notifyShow: (t, b) => { B.showToast((t ? t + ': ' : '') + (b || '')); return okP(true); },
    saveTextFile: (name, text) => okP(parse(B.saveTextFile(String(name || 'export.txt'), String(text || '')), { ok: false })),
    dmAdd: (url) => { B.openDownloads(String(url || '')); return okP({ ok: true }); },
    dmList: () => okP([]),
    dmAct: () => okP({ ok: true }),
    dmCfg: () => okP({ ok: true }),
    monStatic: () => okP({}),
    monCfg: () => okP(true),
    brandingRefresh: () => okP(parse(B.getBootJson(), {}).branding || null),
    pricingRefresh: () => okP(null),
    pick: () => okP(null),
    scan: () => okP([]),
    info: () => okP(null),
    mediaProbe: () => okP({ ffmpeg: false, duration: 0, audio: [], subs: [], sidecars: [] }),
    lyricsGet: () => okP({ text: '', lines: [], synced: false, source: 'none' }),
    lyricsSave: () => okP(true),
    lyricsDelete: () => okP(true),
    streamStart: () => okP({ ok: false, error: 'noffmpeg' }),
    streamStop: () => okP(true),
    onLicenseChanged: noop, onBrandingChanged: noop, onPricingChanged: noop,
    onMediaKey: noop, onMon: noop, onDm: noop, onDmCap: noop, onDmClip: noop,
    onDmDone: noop, onBlocked: noop, onBrOpen: noop, onMedia: noop, onOpen: noop
  };
  window.api = new Proxy(handlers, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (typeof prop === 'string' && prop.startsWith('on')) return noop;
      return () => Promise.resolve(null);
    }
  });
})();
        """.trimIndent()
    }

    private inner class AndroidHubBridge {
        @JavascriptInterface
        fun loadState(): String = LicenseStore.loadHubJson(this@HubWebActivity)

        @JavascriptInterface
        fun saveState(json: String) {
            LicenseStore.saveHubJson(this@HubWebActivity, json)
        }

        @JavascriptInterface
        fun getLicenseJson(): String {
            val ctx = this@HubWebActivity
            val key = LicenseStore.loadKey(ctx)
            val licensed = key != null
            return JSONObject()
                .put("licensed", licensed)
                .put("plan", if (licensed) LicenseStore.loadPlan(ctx) else JSONObject.NULL)
                .put("expires", LicenseStore.loadExpires(ctx) ?: JSONObject.NULL)
                .put("keyMasked", if (licensed) LicenseStore.maskKey(key) else "")
                .put("maxFreeApps", LicenseStore.FREE_MAX_APPS)
                .put("maxFreeGroups", 1)
                .toString()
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
                packageManager.getPackageInfo(packageName, 0).versionName ?: "2.7.0"
            } catch (_: Exception) { "2.7.0" }
            return JSONObject()
                .put("appVersion", ver)
                .put("ua", webView.settings.userAgentString ?: "")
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
                LicenseStore.save(ctx, key, res.plan, res.expires)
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
                conn.setRequestProperty("User-Agent", "ESMAIRO Hub Android/2.7")
                val code = conn.responseCode
                val body = (if (code in 200..299) conn.inputStream else conn.errorStream)?.bufferedReader()?.use { it.readText() } ?: "null"
                conn.disconnect()
                body
            } catch (_: Exception) {
                "null"
            }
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
            return try {
                val safe = name.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "export.txt" }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val cv = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safe)
                        put(MediaStore.Downloads.MIME_TYPE, "text/plain")
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/ESMAIRO Hub")
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv)
                        ?: return JSONObject().put("ok", false).toString()
                    contentResolver.openOutputStream(uri)?.use { it.write(text.toByteArray(Charsets.UTF_8)) }
                } else {
                    val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "ESMAIRO Hub")
                    dir.mkdirs()
                    FileOutputStream(File(dir, safe)).use { it.write(text.toByteArray(Charsets.UTF_8)) }
                }
                runOnUiThread { Toast.makeText(this@HubWebActivity, "Saved: $safe", Toast.LENGTH_SHORT).show() }
                JSONObject().put("ok", true).put("name", safe).toString()
            } catch (e: Exception) {
                JSONObject().put("ok", false).put("error", e.message ?: "Save failed").toString()
            }
        }

        @JavascriptInterface
        fun showToast(msg: String) {
            runOnUiThread { Toast.makeText(this@HubWebActivity, msg, Toast.LENGTH_SHORT).show() }
        }
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}

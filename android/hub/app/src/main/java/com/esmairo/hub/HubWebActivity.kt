package com.esmairo.hub

import android.annotation.SuppressLint
import android.app.Activity
import android.app.ActivityManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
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
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.MimeTypeMap
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLDecoder
import java.net.URLEncoder
import kotlin.math.abs

/**
 * ESMAIRO Hub Full Suite (Android WebView — 1:1 Parity with Windows).
 * Direct LAUNCHER activity embedding the exact same renderer/ bundle as Windows
 * Installer & Portable (copied at build time via Gradle syncWebRenderer):
 *   - Home launcher with real installed Android apps + icons
 *   - Full ESMAIRO Office Suite (Docs, Sheets, Slides, VaultDB)
 *   - All 31 offline tools, 68 Music visualizers, Video player, Weather, Settings
 *   - Real SAF file chooser, HTTP Range local media stream proxy, MediaStore downloads,
 *     Android PrintManager PDF/print, live RAM/Storage telemetry, dynamic theme bars
 */
class HubWebActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_TAB = "extra_tab"
        private const val APP_HOST = "appassets.androidplatform.net"
        private const val BASE_URL = "https://$APP_HOST/assets/hub/index.html"
        private const val MEDIA_PROXY_PATH = "/__esmairo_uri"
    }

    private lateinit var webView: WebView
    private lateinit var rootFrame: FrameLayout
    private var customView: View? = null
    private var customCallback: WebChromeClient.CustomViewCallback? = null
    private var printWebView: WebView? = null

    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private var pendingPickId: String? = null
    private var pendingPickKind: String = "files"

    private val mainHandler = Handler(Looper.getMainLooper())
    private var monRunning = false
    private val monRunnable = object : Runnable {
        override fun run() {
            if (!monRunning) return
            pushTelemetry()
            mainHandler.postDelayed(this, 4000L)
        }
    }

    private var cachedAppsJson: String? = null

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
            for (i in 0 until clip.itemCount) {
                clip.getItemAt(i)?.uri?.let { uris.add(it) }
            }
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
        for (u in uris) {
            try {
                contentResolver.takePersistableUriPermission(
                    u,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            } catch (_: Exception) { }
        }
        val proxyUrls = uris.map { u ->
            "https://$APP_HOST$MEDIA_PROXY_PATH?u=${URLEncoder.encode(u.toString(), "UTF-8")}"
        }
        val jsonResult = if (kind == "image" || kind == "sub") {
            JSONObject.quote(proxyUrls.first())
        } else {
            JSONArray(proxyUrls).toString()
        }
        resolvePick(pid, jsonResult)
    }

    private fun resolvePick(id: String, jsonLiteral: String) {
        val safeId = JSONObject.quote(id)
        webView.post {
            webView.evaluateJavascript("window.__esmairoPickDone && window.__esmairoPickDone($safeId, $jsonLiteral);", null)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        rootFrame = FrameLayout(this)
        rootFrame.setBackgroundColor(Color.parseColor("#070b14"))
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
            setSupportMultipleWindows(false)
            userAgentString = "$userAgentString ESMAIROHubAndroid/2.8"
        }

        webView.addJavascriptInterface(AndroidHubBridge(), "EsmairoAndroidHub")

        webView.setDownloadListener { url, _, contentDisposition, mimeType, _ ->
            if (url.startsWith("data:")) {
                saveDataUrl(url, URLUtil.guessFileName(url, contentDisposition, mimeType))
            } else if (url.startsWith("blob:")) {
                // Blob URLs are intercepted inside the injected shim helper
                Toast.makeText(this, "Preparing download…", Toast.LENGTH_SHORT).show()
            } else {
                val i = Intent(this, DownloadManagerActivity::class.java)
                i.putExtra("url", url)
                startActivity(i)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                wv: WebView?,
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
                if (uri.host == APP_HOST && uri.path == MEDIA_PROXY_PATH) {
                    return serveContentUri(uri, request)
                }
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

    override fun onResume() {
        super.onResume()
        monRunning = true
        mainHandler.post(monRunnable)
    }

    override fun onPause() {
        monRunning = false
        mainHandler.removeCallbacks(monRunnable)
        super.onPause()
    }

    private fun serveContentUri(proxyUri: Uri, request: WebResourceRequest): WebResourceResponse? {
        return try {
            val rawTarget = proxyUri.getQueryParameter("u") ?: return null
            val target = Uri.parse(URLDecoder.decode(rawTarget, "UTF-8"))
            if (target.scheme != "content") return null
            val mime = contentResolver.getType(target)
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
                val headers = mapOf(
                    "Accept-Ranges" to "bytes",
                    "Content-Range" to "bytes $start-$end/$totalLen",
                    "Content-Length" to len.toString()
                )
                WebResourceResponse(mime, null, 206, "Partial Content", headers, bounded)
            } else {
                val stream = contentResolver.openInputStream(target) ?: return null
                val headers = mutableMapOf("Accept-Ranges" to "bytes")
                if (totalLen > 0) headers["Content-Length"] = totalLen.toString()
                WebResourceResponse(mime, null, 200, "OK", headers, stream)
            }
        } catch (_: Exception) {
            null
        }
    }

    private fun pushTelemetry() {
        try {
            val am = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
            val mi = ActivityManager.MemoryInfo()
            am.getMemoryInfo(mi)
            val usedRam = (mi.totalMem - mi.availMem).coerceAtLeast(0L)
            val sf = StatFs(Environment.getDataDirectory().path)
            val totalDisk = sf.totalBytes
            val freeDisk = sf.availableBytes
            val usedDisk = (totalDisk - freeDisk).coerceAtLeast(0L)
            val bm = getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
            val bat = bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: -1
            val payload = JSONObject()
                .put("ram", JSONObject().put("used", usedRam).put("total", mi.totalMem).put("avail", mi.availMem))
                .put("disk", JSONArray().put(JSONObject().put("mount", "Internal").put("used", usedDisk).put("size", totalDisk)))
                .put("bat", if (bat in 0..100) bat else JSONObject.NULL)
                .toString()
            webView.post {
                webView.evaluateJavascript("window.__esmairoOnMon && window.__esmairoOnMon($payload);", null)
            }
        } catch (_: Exception) { }
    }

    private fun saveDataUrl(dataUrl: String, name: String) {
        try {
            val comma = dataUrl.indexOf(',')
            if (comma < 0) return
            val b64 = dataUrl.substring(comma + 1)
            val bytes = Base64.decode(b64, Base64.DEFAULT)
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
            val size = 64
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
            bmp.compress(Bitmap.CompressFormat.PNG, 85, bos)
            "data:image/png;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP)
        } catch (_: Exception) {
            ""
        }
    }

    private fun loadInstalledAppsJson(): String {
        cachedAppsJson?.let { return it }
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
                val icon = try { drawableToDataUrl(ri.loadIcon(pm)) } catch (_: Exception) { "" }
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
        val s = out.toString()
        cachedAppsJson = s
        return s
    }

    private fun buildApiShimJs(): String {
        return """
(function(){
  if (window.api) return;
  const B = window.EsmairoAndroidHub;
  const noop = () => {};
  const okP = (v) => Promise.resolve(v);
  const parse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch { return d; } };
  const monCbs = [];
  window.__esmairoOnMon = (m) => monCbs.forEach(cb => { try { cb(m); } catch {} });
  const pickWaiters = {};
  window.__esmairoPickDone = (id, res) => {
    const fn = pickWaiters[id];
    if (fn) { delete pickWaiters[id]; fn(res); }
  };
  const handlers = {
    boot: () => okP(parse(B.getBootJson(), { appVersion: '2.8.0', pop: [], license: { licensed: false, maxFreeApps: 5, maxFreeGroups: 1 } })),
    load: () => okP(parse(B.loadState(), null)),
    save: (d) => { try { B.saveState(JSON.stringify(d)); } catch {} return okP(true); },
    saveNow: (d) => { try { B.saveState(JSON.stringify(d)); } catch {} return okP(true); },
    prefs: () => okP(true),
    appReady: () => okP(true),
    syncTheme: (dark, bg) => { try { B.syncTheme(Boolean(dark), String(bg || '')); } catch {} return okP(true); },
    apps: () => okP(parse(B.getAppsJson(), [])),
    open: (u) => { B.openExternal(String(u || '')); return okP(true); },
    launch: (x) => {
      const p = x && (x.url || x.path || x.id);
      if (p) B.launchTarget(String(p));
      return okP({ ok: true });
    },
    licenseStatus: () => okP(parse(B.getLicenseJson(), { licensed: false, maxFreeApps: 5, maxFreeGroups: 1 })),
    licenseSubmit: (k, rec) => okP(parse(B.submitLicense(String(k || ''), Boolean(rec)), { ok: false, error: 'Error' })),
    licenseClear: () => okP(parse(B.clearLicense(), { ok: true })),
    factoryReset: (o) => okP(parse(B.factoryReset(Boolean(o && o.includeLicense)), { ok: true })),
    json: (url) => okP(parse(B.fetchJson(String(url || '')), null)),
    clipRead: () => okP(String(B.clipRead() || '')),
    clipWrite: (t) => okP(Boolean(B.clipWrite(String(t || '')))),
    notifyShow: (t, b) => { B.showToast((t ? t + ': ' : '') + (b || '')); return okP(true); },
    saveTextFile: (name, text) => okP(parse(B.saveTextFile(String(name || 'export.txt'), String(text || '')), { ok: false })),
    saveBinaryBase64: (name, b64, mime) => okP(parse(B.saveBinaryBase64(String(name || 'export.bin'), String(b64 || ''), String(mime || 'application/octet-stream')), { ok: false })),
    printHtml: (title, html) => { B.printHtml(String(title || 'Document'), String(html || '')); return okP(true); },
    dmAdd: (url) => { B.openDownloads(String(url || '')); return okP({ ok: true }); },
    dmList: () => okP([]),
    dmAct: () => okP({ ok: true }),
    dmCfg: () => okP({ ok: true }),
    monStatic: () => okP(parse(B.getMonStaticJson(), {})),
    monCfg: () => okP(true),
    onMon: (cb) => { if (typeof cb === 'function') monCbs.push(cb); },
    brandingRefresh: () => okP(parse(B.getBootJson(), {}).branding || null),
    pricingRefresh: () => okP(null),
    pick: (kind) => new Promise(resolve => {
      const k = String(kind || 'files');
      if (k === 'folder') { resolve(null); return; }
      const id = 'p' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      pickWaiters[id] = resolve;
      try { B.startPick(id, k); } catch { delete pickWaiters[id]; resolve(null); }
    }),
    scan: () => okP([]),
    info: () => okP(null),
    mediaProbe: () => okP({ ffmpeg: false, duration: 0, audio: [], subs: [], sidecars: [] }),
    lyricsGet: () => okP({ text: '', lines: [], synced: false, source: 'none' }),
    lyricsSave: () => okP(true),
    lyricsDelete: () => okP(true),
    streamStart: () => okP({ ok: false, error: 'noffmpeg' }),
    streamStop: () => okP(true),
    onLicenseChanged: noop, onBrandingChanged: noop, onPricingChanged: noop,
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
            runOnUiThread {
                try {
                    val col = try {
                        if (bgHex.startsWith("#")) Color.parseColor(bgHex) else if (dark) Color.parseColor("#070b14") else Color.parseColor("#f1f5f9")
                    } catch (_: Exception) {
                        if (dark) Color.parseColor("#070b14") else Color.parseColor("#f1f5f9")
                    }
                    window.statusBarColor = col
                    window.navigationBarColor = col
                    rootFrame.setBackgroundColor(col)
                    val ctl = WindowInsetsControllerCompat(window, window.decorView)
                    ctl.isAppearanceLightStatusBars = !dark
                    ctl.isAppearanceLightNavigationBars = !dark
                } catch (_: Exception) { }
            }
        }

        @JavascriptInterface
        fun getAppsJson(): String = loadInstalledAppsJson()

        @JavascriptInterface
        fun getMonStaticJson(): String {
            val cores = Runtime.getRuntime().availableProcessors()
            val abi = Build.SUPPORTED_ABIS.firstOrNull() ?: "unknown"
            return JSONObject()
                .put("cpu", "Android ${Build.VERSION.RELEASE} · $cores cores ($abi)")
                .put("gpu", "${Build.MANUFACTURER} ${Build.MODEL}")
                .toString()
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
                packageManager.getPackageInfo(packageName, 0).versionName ?: "2.8.0"
            } catch (_: Exception) { "2.8.0" }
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
                conn.setRequestProperty("User-Agent", "ESMAIRO Hub Android/2.8")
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
        monRunning = false
        mainHandler.removeCallbacks(monRunnable)
        printWebView?.destroy()
        printWebView = null
        webView.destroy()
        super.onDestroy()
    }
}

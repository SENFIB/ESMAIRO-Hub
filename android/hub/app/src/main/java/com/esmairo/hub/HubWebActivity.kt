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
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.ConsoleMessage
import android.webkit.JavascriptInterface
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.MimeTypeMap
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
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
        private const val DEFAULT_DARK_BG = "#070d19"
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

    private val mainHandler = Handler(Looper.getMainLooper())
    private var monRunning = false
    private val monRunnable = object : Runnable {
        override fun run() {
            if (!monRunning) return
            pushTelemetry()
            mainHandler.postDelayed(this, 4000L)
        }
    }

    @Volatile
    private var cachedAppsJson: String = "[]"
    private val appsLoading = AtomicBoolean(false)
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

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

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
                if (customView != null) {
                    wv?.webChromeClient?.onHideCustomView()
                } else if (wv != null && wv.canGoBack()) {
                    wv.goBack()
                } else {
                    finish()
                }
            }
        })

        // Warm installed apps cache on background thread so JS startup is instant (<1ms)
        preloadInstalledAppsAsync()

        val startTab = intent.getStringExtra(EXTRA_TAB) ?: ""
        mountWebView(if (startTab.isNotBlank()) "$BASE_URL?tab=$startTab" else BASE_URL)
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
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            useWideViewPort = true
            loadWithOverviewMode = false
            textZoom = 100
            cacheMode = WebSettings.LOAD_DEFAULT
            setSupportMultipleWindows(false)
            userAgentString = "$userAgentString ESMAIROHubAndroid/2.8"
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
            }

            override fun onHideCustomView() {
                customView?.let { rootFrame.removeView(it) }
                customView = null
                customCallback?.onCustomViewHidden()
                customCallback = null
                webView?.visibility = View.VISIBLE
            }
        }

        wv.webViewClient = object : WebViewClient() {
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
                    runOnUiThread { showDarkFallback("Display renderer stopped. Tap Reload to restart.") }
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
            val nameHint = proxyUri.getQueryParameter("name")?.let { URLDecoder.decode(it, "UTF-8") } ?: ""
            val extFromName = nameHint.substringAfterLast('.', "").lowercase()
            val mime = contentResolver.getType(target)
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
            webView?.post {
                webView?.evaluateJavascript("window.__esmairoOnMon && window.__esmairoOnMon($payload);", null)
            }
        } catch (_: Exception) { }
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
                    .take(120)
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
            cachedAppsJson = out.toString()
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
  const monCbs = [];
  window.__esmairoOnMon = (m) => monCbs.forEach(cb => { try { cb(m); } catch {} });
  const pickWaiters = {};
  window.__esmairoPickDone = (id, res) => {
    const fn = pickWaiters[id];
    if (fn) { delete pickWaiters[id]; fn(res); }
  };
  const infoFromPath = (p) => {
    const s = String(p || '');
    let name = s.split(/[\\/]/).pop() || s;
    if (s.includes('__esmairo_uri?')) {
      try { const nm = new URL(s).searchParams.get('name'); if (nm) name = nm; } catch {}
    }
    return { kind: 'file', path: s, name };
  };
  const handlers = {
    boot: () => okP(parse(B.getBootJson(), { appVersion: '2.8.1', pop: [], license: { licensed: false, maxFreeApps: 5, maxFreeGroups: 1 } })),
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
    info: (p) => okP(infoFromPath(p)),
    mediaProbe: () => okP({ ffmpeg: false, duration: 0, audio: [], subs: [], sidecars: [], skipped: 0 }),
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
        fun logJsError(msg: String) {
            Log.e(TAG, "JS: $msg")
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
            if (cachedAppsJson == "[]") preloadInstalledAppsAsync()
            return cachedAppsJson
        }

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
                packageManager.getPackageInfo(packageName, 0).versionName ?: "2.8.1"
            } catch (_: Exception) { "2.8.1" }
            return JSONObject()
                .put("appVersion", ver)
                .put("ua", "ESMAIROHubAndroid/2.8")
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
        webView?.destroy()
        webView = null
        super.onDestroy()
    }
}

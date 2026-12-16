package com.esmairo.hub.admin

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * ESMAIRO Hub Admin — Thin Android WebView Shell.
 * Hosts the single unified web admin panel (copied from ../../../admin at build time).
 * Contains no duplicated UI; forwards allowlisted API calls origin-free over HTTPS via OkHttp.
 */
class MainActivity : AppCompatActivity() {

    companion object {
        private const val WORKER_BASE = "https://esmairo-hub-license.pocof5-2302.workers.dev"
        private const val APP_HOST = "appassets.androidplatform.net"
        private const val START_URL = "https://$APP_HOST/assets/admin/index.html"
        private val ALLOWED_PATH_REGEX = Regex("^/(health|check|verify|admin)(/|\\?|\$)")
        private val ALLOWED_METHODS = setOf("GET", "POST", "PATCH", "DELETE")
        private val ALLOWED_REQUEST_HEADERS = setOf("authorization", "x-csrf-token", "content-type", "accept")
        private val ALLOWED_RESPONSE_HEADERS = setOf("content-type", "cache-control", "retry-after", "content-disposition")
    }

    private lateinit var webView: WebView
    private val executor = Executors.newCachedThreadPool()
    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .writeTimeout(20, TimeUnit.SECONDS)
        .build()

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain(APP_HOST)
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            databaseEnabled = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
            userAgentString = "$userAgentString ESMAIROHubAdminAndroid/2.0"
        }

        webView.addJavascriptInterface(NativeBridge(), "EsmairoNative")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ): Boolean {
                val uri = request.url
                if (uri.scheme == "https" && uri.host == APP_HOST && (uri.path ?: "").startsWith("/assets/admin/")) {
                    return false
                }
                if (uri.scheme == "https" || uri.scheme == "http") {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                    } catch (_: Exception) {
                        // ignore missing browser
                    }
                }
                return true
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) webView.goBack()
                else finish()
            }
        })

        webView.loadUrl(START_URL)
    }

    override fun onDestroy() {
        executor.shutdownNow()
        webView.destroy()
        super.onDestroy()
    }

    private fun resolveToJs(id: String, payload: JSONObject) {
        val quotedId = JSONObject.quote(id)
        val quotedPayload = JSONObject.quote(payload.toString())
        val script = "window.__esmairoNativeResolve && window.__esmairoNativeResolve($quotedId, $quotedPayload);"
        runOnUiThread {
            if (!isFinishing && !isDestroyed) {
                webView.evaluateJavascript(script, null)
            }
        }
    }

    private inner class NativeBridge {
        @JavascriptInterface
        fun request(id: String, methodRaw: String, pathRaw: String, headersJson: String, bodyRaw: String) {
            val method = methodRaw.trim().uppercase()
            val path = pathRaw.trim()
            if (method !in ALLOWED_METHODS ||
                !ALLOWED_PATH_REGEX.containsMatchIn(path) ||
                path.contains("..") ||
                path.contains("://") ||
                path.contains('\n') ||
                path.contains('\r')
            ) {
                resolveToJs(id, JSONObject().put("status", 400).put("body", """{"ok":false,"error":"Blocked request."}"""))
                return
            }

            executor.execute {
                try {
                    val reqBuilder = Request.Builder()
                        .url(WORKER_BASE + path)
                        .header("User-Agent", "ESMAIRO Hub Admin Android")

                    var contentType: String? = null
                    if (headersJson.isNotBlank()) {
                        val hObj = JSONObject(headersJson)
                        val keys = hObj.keys()
                        while (keys.hasNext()) {
                            val k = keys.next()
                            val lk = k.lowercase()
                            if (lk in ALLOWED_REQUEST_HEADERS) {
                                val v = hObj.optString(k, "")
                                if (v.isNotEmpty() && !v.contains('\n') && !v.contains('\r')) {
                                    reqBuilder.header(k, v)
                                    if (lk == "content-type") contentType = v
                                }
                            }
                        }
                    }

                    val body = if (method == "GET" || (method == "DELETE" && bodyRaw.isEmpty())) {
                        null
                    } else {
                        bodyRaw.toByteArray(Charsets.UTF_8)
                            .toRequestBody((contentType ?: "application/json; charset=utf-8").toMediaTypeOrNull())
                    }
                    reqBuilder.method(method, body)

                    httpClient.newCall(reqBuilder.build()).execute().use { resp ->
                        val outHeaders = JSONObject()
                        for (name in resp.headers.names()) {
                            val lower = name.lowercase()
                            if (lower in ALLOWED_RESPONSE_HEADERS) {
                                outHeaders.put(lower, resp.header(name) ?: "")
                            }
                        }
                        val respBody = resp.body?.string() ?: ""
                        resolveToJs(
                            id,
                            JSONObject()
                                .put("status", resp.code)
                                .put("headers", outHeaders)
                                .put("body", respBody)
                        )
                    }
                } catch (e: Exception) {
                    resolveToJs(
                        id,
                        JSONObject()
                            .put("networkError", true)
                            .put("error", e.message ?: "Network error")
                    )
                }
            }
        }

        @JavascriptInterface
        fun saveFile(filenameRaw: String, mimeTypeRaw: String, contentBase64: String): Boolean {
            return try {
                val safeName = filenameRaw.replace(Regex("[^A-Za-z0-9._-]"), "_").take(80)
                    .ifBlank { "esmairo-hub-export.csv" }
                val mime = if (mimeTypeRaw == "application/json" || mimeTypeRaw == "text/csv") mimeTypeRaw else "application/octet-stream"
                val bytes = Base64.decode(contentBase64, Base64.DEFAULT)

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                        put(MediaStore.Downloads.MIME_TYPE, mime)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    }
                    val uri: Uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: return false
                    contentResolver.openOutputStream(uri)?.use { it.write(bytes) } ?: return false
                } else {
                    @Suppress("DEPRECATION")
                    val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                    if (!dir.exists()) dir.mkdirs()
                    FileOutputStream(File(dir, safeName)).use { it.write(bytes) }
                }
                true
            } catch (_: Exception) {
                false
            }
        }
    }
}

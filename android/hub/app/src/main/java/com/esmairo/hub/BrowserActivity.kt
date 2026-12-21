package com.esmairo.hub

import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.KeyEvent
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity

/** Untrusted sites are isolated from the privileged launcher WebView and its JavaScript bridge. */
class BrowserActivity : AppCompatActivity() {
    private lateinit var browser: WebView
    private lateinit var address: EditText
    private fun label(en: String, fa: String, ar: String) = when (LicenseStore.loadLang(this)) { "fa" -> fa; "ar" -> ar; else -> en }
    private fun navigate(raw: String) {
        val text = raw.trim()
        if (text.isEmpty()) return
        val url = when {
            text.startsWith("https://", true) || text.startsWith("http://", true) -> text
            !text.contains(' ') && text.contains('.') -> "https://$text"
            else -> "https://www.google.com/search?q=" + Uri.encode(text)
        }
        browser.loadUrl(url)
    }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        supportActionBar?.hide()
        val root = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setBackgroundColor(Color.rgb(8, 15, 30)) }
        val bar = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        fun button(text: String, action: () -> Unit) = Button(this).apply { this.text = text; setOnClickListener { action() } }
        bar.addView(button("‹") { if (browser.canGoBack()) browser.goBack() else finish() })
        address = EditText(this).apply {
            setSingleLine(true); setTextColor(Color.WHITE); setHintTextColor(Color.LTGRAY)
            hint = label("Search or enter address", "جستجو یا نشانی", "بحث أو عنوان")
            imeOptions = EditorInfo.IME_ACTION_GO
            setOnEditorActionListener { _, action, event ->
                if (action == EditorInfo.IME_ACTION_GO || (event?.keyCode == KeyEvent.KEYCODE_ENTER && event.action == KeyEvent.ACTION_DOWN)) { navigate(text.toString()); clearFocus(); true } else false
            }
        }
        bar.addView(address, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        bar.addView(button("↻") { browser.reload() })
        bar.addView(button("↓") { startActivity(Intent(this, DownloadManagerActivity::class.java)) })
        root.addView(bar)
        browser = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.javaScriptCanOpenWindowsAutomatically = false
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val uri = request.url
                    if (uri.scheme == "https" || uri.scheme == "http") return false
                    // Only explicit user gestures may leave the sandbox for a non-web link.
                    if (request.isForMainFrame && request.hasGesture() && uri.scheme in listOf("tel", "mailto", "sms")) {
                        try { startActivity(Intent(Intent.ACTION_VIEW, uri)) } catch (_: Exception) { }
                    }
                    return true
                }
                override fun onPageFinished(view: WebView, url: String) { if (!address.hasFocus()) address.setText(url) }
            }
            setDownloadListener { url, _, _, _, _ ->
                if (url.startsWith("https://") || url.startsWith("http://")) {
                    startActivity(Intent(this@BrowserActivity, DownloadManagerActivity::class.java).putExtra("url", url))
                } else Toast.makeText(this@BrowserActivity, label("This download type is not supported", "این نوع دانلود پشتیبانی نمی‌شود", "نوع التنزيل غير مدعوم"), Toast.LENGTH_LONG).show()
            }
        }
        BrowserImageActions.install(this, browser)
        root.addView(browser, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        setContentView(root)
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() { if (browser.canGoBack()) browser.goBack() else finish() }
        })
        navigate(intent.getStringExtra("url") ?: "https://www.google.com/")
    }
    override fun onDestroy() { browser.destroy(); super.onDestroy() }
}

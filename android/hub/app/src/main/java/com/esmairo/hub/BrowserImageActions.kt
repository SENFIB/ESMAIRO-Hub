package com.esmairo.hub

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.net.Uri
import android.webkit.WebView
import android.widget.Toast

/** Long-press actions for web images; pages never receive access to the Hub bridge. */
object BrowserImageActions {
    fun install(activity: Activity, web: WebView) {
        web.setOnLongClickListener {
            val hit = web.hitTestResult
            if (hit.type != WebView.HitTestResult.IMAGE_TYPE && hit.type != WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE) return@setOnLongClickListener false
            val url = hit.extra ?: return@setOnLongClickListener false
            val uri = Uri.parse(url)
            if (uri.scheme != "http" && uri.scheme != "https") return@setOnLongClickListener false
            val lang = LicenseStore.loadLang(activity)
            fun label(en: String, fa: String, ar: String) = when (lang) { "fa" -> fa; "ar" -> ar; else -> en }
            val options = arrayOf(label("Open image", "باز کردن تصویر", "فتح الصورة"), label("Download image", "دانلود تصویر", "تنزيل الصورة"), label("Open in another app", "باز کردن در برنامه دیگر", "فتح في تطبيق آخر"), label("Share image link", "اشتراک‌گذاری پیوند تصویر", "مشاركة رابط الصورة"))
            AlertDialog.Builder(activity).setItems(options) { _, index ->
                try {
                    when (index) {
                        0 -> web.loadUrl(url)
                        1 -> activity.startActivity(Intent(activity, DownloadManagerActivity::class.java).putExtra("url", url))
                        2 -> activity.startActivity(Intent.createChooser(Intent(Intent.ACTION_VIEW, uri), options[2]))
                        3 -> activity.startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, url), options[3]))
                    }
                } catch (_: Exception) { Toast.makeText(activity, label("Unable to open link", "باز کردن پیوند ممکن نیست", "تعذر فتح الرابط"), Toast.LENGTH_SHORT).show() }
            }.show()
            true
        }
    }
}

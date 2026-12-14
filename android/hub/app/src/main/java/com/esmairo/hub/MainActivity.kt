package com.esmairo.hub

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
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
import android.widget.Button
import android.widget.GridLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * ESMAIRO Hub (Android) — native hub:
 * license gate, popular-app launcher, all installed apps, weather, market ticker,
 * device info and system shortcuts. Launches real Android apps via PackageManager.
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

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // ---- license gate (mirror desktop: trust cached activation when offline) ----
        val cached = LicenseStore.loadKey(this)
        if (cached == null) {
            startActivity(Intent(this, LicenseActivity::class.java))
            finish()
            return
        }
        setContentView(R.layout.activity_main)

        Thread {
            val res = WorkerApi.checkKey(cached)
            if (!res.ok && !res.networkError) {
                runOnUiThread {
                    LicenseStore.clear(this)
                    startActivity(Intent(this, LicenseActivity::class.java))
                    finish()
                }
            }
        }.start()

        buildPopular()
        buildShortcuts()
        buildDeviceInfo()
        buildAllApps()
        loadWeather()
        loadMarket()
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    // ---------- popular apps grid ----------
    private fun buildPopular() {
        val grid = findViewById<GridLayout>(R.id.popularGrid)
        grid.columnCount = 4
        val cellW = resources.displayMetrics.widthPixels / 4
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
            val size = dp(52)
            circle.width = size
            circle.height = size
            circle.gravity = Gravity.CENTER
            circle.text = app.letter
            circle.textSize = 20f
            circle.setTextColor(Color.WHITE)
            val bg = GradientDrawable()
            bg.shape = GradientDrawable.OVAL
            bg.setColor(app.color)
            circle.background = bg

            val name = TextView(this)
            name.text = app.name
            name.textSize = 11f
            name.setTextColor(Color.parseColor("#9AA3B2"))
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
            try {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(webUrl)))
            } catch (e: Exception) {
            }
        }
    }

    // ---------- system shortcuts ----------
    private fun buildShortcuts() {
        findViewById<Button>(R.id.btnSettings).setOnClickListener { openSettings(Settings.ACTION_SETTINGS) }
        findViewById<Button>(R.id.btnWifi).setOnClickListener { openSettings(Settings.ACTION_WIFI_SETTINGS) }
        findViewById<Button>(R.id.btnBluetooth).setOnClickListener { openSettings(Settings.ACTION_BLUETOOTH_SETTINGS) }
        findViewById<Button>(R.id.btnApps).setOnClickListener { openSettings(Settings.ACTION_APPLICATION_SETTINGS) }
        findViewById<Button>(R.id.btnStorage).setOnClickListener { openSettings(Settings.ACTION_INTERNAL_STORAGE_SETTINGS) }
        findViewById<Button>(R.id.btnDisplay).setOnClickListener { openSettings(Settings.ACTION_DISPLAY_SETTINGS) }
    }

    private fun openSettings(action: String) {
        try {
            startActivity(Intent(action))
        } catch (e: Exception) {
        }
    }

    // ---------- device info (Android equivalent of the hardware monitor) ----------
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
        } catch (e: Exception) {
        }
        try {
            val am = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
            val mi = ActivityManager.MemoryInfo()
            am.getMemoryInfo(mi)
            sb.append("RAM: ").append(mi.totalMem / (1024L * 1024L * 1024L)).append(" GB total, ")
                .append(mi.availMem / (1024L * 1024L * 1024L)).append(" GB available")
        } catch (e: Exception) {
        }
        tv.text = sb.toString()
    }

    // ---------- all installed apps (the real hub launcher) ----------
    private fun buildAllApps() {
        val container = findViewById<LinearLayout>(R.id.allAppsContainer)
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
            label.setTextColor(Color.parseColor("#F2F4F8"))
            label.setPadding(dp(14), 0, 0, 0)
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

    // ---------- weather (Open-Meteo, same API as desktop) ----------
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
                    temp.text = if (t.isNaN()) "--°C" else String.format("%.0f°C", t)
                    desc.text = buildString {
                        append(weatherText(code))
                        if (hum >= 0) append(" • Humidity ").append(hum).append("%")
                        if (!wind.isNaN()) append(" • Wind ").append(wind.toInt()).append(" km/h")
                    }
                }
            } catch (e: Exception) {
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

    // ---------- market ticker (Yahoo Finance, same source as desktop Analysis tab) ----------
    private fun loadMarket() {
        val btc = findViewById<TextView>(R.id.marketBtc)
        val eth = findViewById<TextView>(R.id.marketEth)
        Thread {
            val b = fetchQuote("BTC-USD")
            val e = fetchQuote("ETH-USD")
            runOnUiThread {
                btc.text = if (b != null) "BTC/USD  " + fmt(b.first) + "  (" + pct(b.second) + "%)" else "BTC/USD  unavailable"
                eth.text = if (e != null) "ETH/USD  " + fmt(e.first) + "  (" + pct(e.second) + "%)" else "ETH/USD  unavailable"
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
        } catch (e: Exception) {
            null
        }
    }

    private fun fmt(v: Double): String = String.format("%,.2f", v)
    private fun pct(v: Double): String = String.format("%+.2f", v)
}

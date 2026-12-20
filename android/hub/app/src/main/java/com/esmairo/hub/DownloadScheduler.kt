package com.esmairo.hub

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Environment
import android.provider.Settings
import android.webkit.CookieManager
import android.telephony.SubscriptionManager
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.Calendar
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

/**
 * Real Android Download Manager + Schedule Window engine.
 * Supports:
 *   - Resumable HTTP Range downloads saved in app Downloads/ESMAIRO Hub folder
 *   - Schedule window (Start time -> End time, handles overnight ranges e.g. 02:00 -> 07:00)
 *   - Network constraint (Any / Wi-Fi Only / Mobile Data Only)
 *   - SIM slot check (Auto / SIM 1 / SIM 2) when READ_PHONE_STATE is granted
 *   - Honest Android 10+ notification prompt with one-tap OS Settings Panel if required network is OFF
 */
object DownloadScheduler {
    private const val PREFS = "esmairo_downloads"
    private const val K_JOBS = "jobs"
    private const val K_CFG = "cfg"
    const val CH_ID = "esmairo_dl_channel"
    const val ACTION_START = "com.esmairo.hub.DL_WINDOW_START"
    const val ACTION_END = "com.esmairo.hub.DL_WINDOW_END"

    private val pool = Executors.newFixedThreadPool(1)
    private val activeFlags = ConcurrentHashMap<String, Boolean>()
    @Volatile var onUpdate: (() -> Unit)? = null

    data class Config(
        val schedOn: Boolean = false,
        val startHour: Int = 2,
        val startMin: Int = 0,
        val endHour: Int = 7,
        val endMin: Int = 0,
        val netMode: String = "wifi", // "any" | "wifi" | "mobile"
        val simSlot: Int = 0,         // 0=auto, 1=SIM 1, 2=SIM 2
        val autoPause: Boolean = true
    )

    data class Job(
        val id: String,
        val url: String,
        val name: String,
        var total: Long = 0,
        var got: Long = 0,
        var status: String = "queued", // queued | downloading | paused | done | error
        var error: String = "",
        var speedBps: Long = 0,
        var filePath: String = ""
    )

    fun loadCfg(ctx: Context): Config {
        val raw = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(K_CFG, null) ?: return Config()
        return try {
            val j = JSONObject(raw)
            Config(
                schedOn = j.optBoolean("schedOn", false),
                startHour = j.optInt("startHour", 2).coerceIn(0, 23),
                startMin = j.optInt("startMin", 0).coerceIn(0, 59),
                endHour = j.optInt("endHour", 7).coerceIn(0, 23),
                endMin = j.optInt("endMin", 0).coerceIn(0, 59),
                netMode = j.optString("netMode", "wifi"),
                simSlot = j.optInt("simSlot", 0).coerceIn(0, 2),
                autoPause = j.optBoolean("autoPause", true)
            )
        } catch (_: Exception) { Config() }
    }

    fun saveCfg(ctx: Context, cfg: Config) {
        val j = JSONObject()
            .put("schedOn", cfg.schedOn)
            .put("startHour", cfg.startHour)
            .put("startMin", cfg.startMin)
            .put("endHour", cfg.endHour)
            .put("endMin", cfg.endMin)
            .put("netMode", cfg.netMode)
            .put("simSlot", cfg.simSlot)
            .put("autoPause", cfg.autoPause)
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(K_CFG, j.toString()).apply()
        scheduleAlarms(ctx, cfg)
    }

    fun loadJobs(ctx: Context): MutableList<Job> {
        val raw = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(K_JOBS, "[]") ?: "[]"
        val out = mutableListOf<Job>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val j = arr.getJSONObject(i)
                val st = j.optString("status", "paused")
                val safeSt = if (st == "downloading" && !activeFlags.containsKey(j.optString("id"))) "paused" else st
                out.add(Job(
                    id = j.optString("id"),
                    url = j.optString("url"),
                    name = j.optString("name"),
                    total = j.optLong("total", 0),
                    got = j.optLong("got", 0),
                    status = safeSt,
                    error = j.optString("error", ""),
                    speedBps = 0,
                    filePath = j.optString("filePath", "")
                ))
            }
        } catch (_: Exception) {}
        return out
    }

    private fun saveJobs(ctx: Context, list: List<Job>) {
        val arr = JSONArray()
        for (item in list) {
            arr.put(JSONObject()
                .put("id", item.id)
                .put("url", item.url)
                .put("name", item.name)
                .put("total", item.total)
                .put("got", item.got)
                .put("status", item.status)
                .put("error", item.error)
                .put("filePath", item.filePath))
        }
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(K_JOBS, arr.toString()).apply()
    }

    @Synchronized
    fun addJob(ctx: Context, url: String, startImmediately: Boolean): Boolean {
        val clean = url.trim()
        if (!clean.startsWith("http://") && !clean.startsWith("https://")) return false
        val name = try {
            val seg = URL(clean).path.substringAfterLast('/').ifBlank { "download-${System.currentTimeMillis()}" }
            seg.replace(Regex("[<>:\"/\\\\|?*]"), "_").take(90)
        } catch (_: Exception) { "download-${System.currentTimeMillis()}" }
        val list = loadJobs(ctx)
        val dir = downloadDir(ctx)
        var target = File(dir, name)
        var suffix = 1
        while (target.exists() || File(target.path + ".part").exists() || list.any { it.filePath == target.absolutePath }) {
            target = File(dir, "${name.substringBeforeLast('.', name)}-${suffix++}" + if (name.contains('.')) ".${name.substringAfterLast('.')}" else "")
        }
        val job = Job(
            id = "d" + System.currentTimeMillis() + (100..999).random(),
            url = clean,
            name = target.name,
            status = if (startImmediately) "queued" else "scheduled",
            filePath = target.absolutePath
        )
        list.add(0, job)
        saveJobs(ctx, list)
        if (startImmediately) startMatchingDownloads(ctx, ignoreWindow = true)
        onUpdate?.invoke()
        return true
    }

    fun downloadDir(ctx: Context): File {
        val base = ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: ctx.filesDir
        val dir = File(base, "ESMAIRO-Hub")
        if (!dir.exists()) dir.mkdirs()
        return dir
    }

    @Synchronized
    fun pauseJob(ctx: Context, id: String) {
        activeFlags[id] = false
        val list = loadJobs(ctx)
        list.find { it.id == id }?.let {
            if (it.status == "downloading" || it.status == "queued") {
                it.status = "paused"
                it.speedBps = 0
            }
        }
        saveJobs(ctx, list)
        onUpdate?.invoke()
    }

    @Synchronized
    fun resumeJob(ctx: Context, id: String) {
        val list = loadJobs(ctx)
        list.find { it.id == id }?.let {
            it.status = "queued"
            it.error = ""
        }
        saveJobs(ctx, list)
        runJobAsync(ctx.applicationContext, id)
        onUpdate?.invoke()
    }

    @Synchronized
    fun pauseAll(ctx: Context) {
        activeFlags.keys.forEach { activeFlags[it] = false }
        val list = loadJobs(ctx)
        list.forEach {
            if (it.status == "downloading" || it.status == "queued") {
                it.status = "paused"
                it.speedBps = 0
            }
        }
        saveJobs(ctx, list)
        onUpdate?.invoke()
    }

    @Synchronized
    fun pauseForSchedule(ctx: Context) {
        val ids = activeFlags.keys.toSet()
        ids.forEach { activeFlags[it] = false }
        val list = loadJobs(ctx)
        list.filter { it.id in ids && it.status != "done" }.forEach { it.status = "scheduled" }
        saveJobs(ctx, list)
        onUpdate?.invoke()
    }

    @Synchronized
    fun deleteJob(ctx: Context, id: String, removeFile: Boolean) {
        activeFlags[id] = false
        val list = loadJobs(ctx)
        val item = list.find { it.id == id }
        if (removeFile && item != null && item.filePath.isNotBlank()) {
            try { File(item.filePath).delete() } catch (_: Exception) {}
            try { File(item.filePath + ".part").delete() } catch (_: Exception) {}
        }
        list.removeAll { it.id == id }
        saveJobs(ctx, list)
        onUpdate?.invoke()
    }

    fun getSimLabel(ctx: Context, slotNumber: Int): String {
        if (ContextCompat.checkSelfPermission(ctx, android.Manifest.permission.READ_PHONE_STATE) != PackageManager.PERMISSION_GRANTED) {
            return "SIM $slotNumber"
        }
        return try {
            val sm = ctx.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as SubscriptionManager
            val list = sm.activeSubscriptionInfoList ?: return "SIM $slotNumber"
            val match = list.firstOrNull { it.simSlotIndex == slotNumber - 1 }
            val carrier = match?.carrierName?.toString()?.trim()
            if (carrier.isNullOrEmpty()) "SIM $slotNumber" else "SIM $slotNumber ($carrier)"
        } catch (_: Exception) { "SIM $slotNumber" }
    }

    /** Checks whether current active connection satisfies the configured Wi-Fi / Mobile / SIM slot preference. */
    fun checkNetworkSatisfied(ctx: Context, cfg: Config): Pair<Boolean, String> {
        val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val net = cm.activeNetwork ?: return Pair(false, "offline")
        val caps = cm.getNetworkCapabilities(net) ?: return Pair(false, "offline")
        val isWifi = caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
        val isCell = caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
        if (cfg.netMode == "wifi") return if (isWifi) Pair(true, "wifi") else Pair(false, "need_wifi")
        if (cfg.netMode == "mobile") {
            if (!isCell) return Pair(false, "need_mobile")
            if (cfg.simSlot in 1..2 && ContextCompat.checkSelfPermission(ctx, android.Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED) {
                try {
                    val sm = ctx.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as SubscriptionManager
                    val defSub = SubscriptionManager.getDefaultDataSubscriptionId()
                    val info = sm.activeSubscriptionInfoList?.firstOrNull { it.subscriptionId == defSub }
                    if (info != null && info.simSlotIndex + 1 != cfg.simSlot) {
                        return Pair(false, "wrong_sim_${cfg.simSlot}")
                    }
                } catch (_: Exception) {}
            }
            return Pair(true, "mobile")
        }
        return if (isWifi || isCell) Pair(true, "any") else Pair(false, "offline")
    }

    @Synchronized
    fun startMatchingDownloads(ctx: Context, ignoreWindow: Boolean) {
        val cfg = loadCfg(ctx)
        if (!ignoreWindow) {
            val (ok, reason) = checkNetworkSatisfied(ctx, cfg)
            if (!ok) {
                notifyNeedNetwork(ctx, reason, cfg)
                return
            }
        }
        val list = loadJobs(ctx)
        val pending = list.filter { it.status == "queued" || (if (ignoreWindow) it.status == "paused" || it.status == "scheduled" else it.status == "scheduled") }
        if (pending.isEmpty()) return
        pending.forEach { it.status = "queued"; it.error = "" }
        saveJobs(ctx, list)
        pending.forEach { runJobAsync(ctx.applicationContext, it.id) }
        onUpdate?.invoke()
    }

    private fun runJobAsync(ctx: Context, id: String) {
        if (activeFlags[id] == true) return
        activeFlags[id] = true
        pool.execute {
            try {
                val job = synchronized(this) {
                    val list = loadJobs(ctx)
                    val item = list.find { it.id == id } ?: return@execute
                    if (activeFlags[id] != true || item.status != "queued") return@execute
                    item.status = "downloading"
                    item.error = ""
                    saveJobs(ctx, list)
                    item
                }
                onUpdate?.invoke()

                val partFile = File(job.filePath + ".part")
                val existing = if (partFile.exists()) partFile.length() else 0L
                // Resolve redirects ourselves so each host receives only its own WebView cookies.
                var current = URL(job.url)
                var conn: HttpURLConnection? = null
                for (hop in 0 until 6) {
                    if (current.protocol != "http" && current.protocol != "https") throw IllegalStateException("Unsupported URL")
                    val request = current.openConnection() as HttpURLConnection
                    request.connectTimeout = 15000
                    request.readTimeout = 20000
                    request.instanceFollowRedirects = false
                    request.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36")
                    CookieManager.getInstance().getCookie(current.toString())?.takeIf { it.isNotBlank() }?.let { request.setRequestProperty("Cookie", it) }
                    if (existing > 0) request.setRequestProperty("Range", "bytes=$existing-")
                    val status = request.responseCode
                    if (status in listOf(301, 302, 303, 307, 308)) {
                        val location = request.getHeaderField("Location")
                        request.disconnect()
                        if (location.isNullOrBlank()) throw IllegalStateException("Invalid redirect")
                        val next = URL(current, location)
                        if (current.protocol == "https" && next.protocol != "https") throw IllegalStateException("Insecure redirect")
                        current = next
                        continue
                    }
                    if (status !in listOf(200, 206)) { request.disconnect(); throw RuntimeException("HTTP $status") }
                    conn = request
                    break
                }
                val response = conn ?: throw IllegalStateException("Too many redirects")
                val code = response.responseCode
                val append = (code == 206 && existing > 0)
                val totalLen = if (append) {
                    val cr = response.getHeaderField("Content-Range") ?: ""
                    cr.substringAfterLast('/').toLongOrNull() ?: (existing + response.contentLengthLong.coerceAtLeast(0L))
                } else response.contentLengthLong.coerceAtLeast(0L)
                var got = if (append) existing else 0L
                var lastTick = System.currentTimeMillis()
                var lastGot = got

                response.inputStream.use { input ->
                    FileOutputStream(partFile, append).use { out ->
                        val buf = ByteArray(16384)
                        while (activeFlags[id] == true) {
                            val n = input.read(buf)
                            if (n <= 0) break
                            out.write(buf, 0, n)
                            got += n
                            val now = System.currentTimeMillis()
                            if (now - lastTick >= 700L) {
                                val sp = ((got - lastGot) * 1000L / (now - lastTick).coerceAtLeast(1L))
                                lastTick = now; lastGot = got
                                synchronized(this) {
                                    val cur = loadJobs(ctx)
                                    cur.find { it.id == id }?.let {
                                        it.got = got; it.total = totalLen; it.speedBps = sp
                                        saveJobs(ctx, cur)
                                    }
                                }
                                onUpdate?.invoke()
                            }
                        }
                    }
                }
                response.disconnect()
                synchronized(this) {
                    val after = loadJobs(ctx)
                    val j2 = after.find { it.id == id }
                    if (activeFlags[id] != true) {
                        j2?.let { it.got = got; it.total = totalLen; if (it.status != "scheduled") it.status = "paused"; it.speedBps = 0 }
                    } else {
                        if (totalLen > 0 && got != totalLen) throw IllegalStateException("Incomplete download")
                        val dst = File(job.filePath)
                        if (!partFile.renameTo(dst)) throw IllegalStateException("Cannot save download")
                        j2?.let { it.got = got; it.total = if (totalLen > 0) totalLen else got; it.status = "done"; it.speedBps = 0 }
                        notifyDone(ctx, job.name)
                    }
                    saveJobs(ctx, after)
                }
            } catch (e: Exception) {
                synchronized(this) {
                    val after = loadJobs(ctx)
                    after.find { it.id == id }?.let { it.status = if (activeFlags[id] == false) (if (it.status == "scheduled") "scheduled" else "paused") else "error"; it.error = e.message ?: "error"; it.speedBps = 0 }
                    saveJobs(ctx, after)
                }
            } finally {
                activeFlags.remove(id)
                onUpdate?.invoke()
            }
        }
    }

    fun hasActiveDownloads(): Boolean = activeFlags.values.any { it }

    fun scheduleAlarms(ctx: Context, cfg: Config) {
        val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val startPi = PendingIntent.getBroadcast(
            ctx, 4101, Intent(ctx, DownloadAlarmReceiver::class.java).setAction(ACTION_START),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val endPi = PendingIntent.getBroadcast(
            ctx, 4102, Intent(ctx, DownloadAlarmReceiver::class.java).setAction(ACTION_END),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        am.cancel(startPi)
        am.cancel(endPi)
        if (!cfg.schedOn) return
        val nextStart = nextTimeMillis(cfg.startHour, cfg.startMin)
        val nextEnd = nextTimeMillis(cfg.endHour, cfg.endMin)
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()) {
            try {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextStart, startPi)
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextEnd, endPi)
            } catch (_: SecurityException) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextStart, startPi)
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextEnd, endPi)
            }
        } else {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextStart, startPi)
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextEnd, endPi)
        }
    }

    private fun nextTimeMillis(hour: Int, min: Int): Long {
        val c = Calendar.getInstance()
        c.set(Calendar.HOUR_OF_DAY, hour)
        c.set(Calendar.MINUTE, min)
        c.set(Calendar.SECOND, 0)
        c.set(Calendar.MILLISECOND, 0)
        if (c.timeInMillis <= System.currentTimeMillis() + 1000) c.add(Calendar.DAY_OF_YEAR, 1)
        return c.timeInMillis
    }

    private fun ensureChannel(ctx: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val ch = NotificationChannel(CH_ID, "ESMAIRO Hub Downloads", NotificationManager.IMPORTANCE_HIGH)
            nm.createNotificationChannel(ch)
        }
    }

    fun notifyNeedNetwork(ctx: Context, reason: String, cfg: Config) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(ctx, android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        ensureChannel(ctx)
        val lang = LicenseStore.loadLang(ctx)
        val title = when (lang) {
            "fa" -> "زمان دانلود فرا رسید"
            "ar" -> "حان وقت التنزيل المجدول"
            else -> "Scheduled download ready"
        }
        val body = when {
            reason == "need_wifi" && lang == "fa" -> "اندروید اجازه روشن کردن خودکار Wi-Fi را نمی‌دهد. روی این اعلان بزنید تا Wi-Fi را روشن کنید."
            reason.startsWith("wrong_sim") && lang == "fa" -> "دیتای سیم‌کارت انتخاب‌شده (SIM ${cfg.simSlot}) فعال نیست. برای جابه‌جایی کلیک کنید."
            reason == "need_mobile" && lang == "fa" -> "نت سیم‌کارت خاموش است. برای فعال‌سازی روی اعلان بزنید."
            reason == "need_wifi" -> "Android blocks silent Wi-Fi toggle. Tap to open Internet panel and enable Wi-Fi."
            reason.startsWith("wrong_sim") -> "Selected SIM ${cfg.simSlot} is not active for mobile data. Tap to switch in Settings."
            else -> "Enable mobile data or Wi-Fi to start your scheduled downloads."
        }
        val panelIntent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            Intent(if (reason == "need_wifi") Settings.Panel.ACTION_WIFI else Settings.Panel.ACTION_INTERNET_CONNECTIVITY)
        } else {
            Intent(if (reason == "need_wifi") Settings.ACTION_WIFI_SETTINGS else Settings.ACTION_WIRELESS_SETTINGS)
        }
        val pi = PendingIntent.getActivity(ctx, 4109, panelIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notif = NotificationCompat.Builder(ctx, CH_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setContentIntent(pi)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).notify(4109, notif)
    }

    private fun notifyDone(ctx: Context, name: String) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(ctx, android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        ensureChannel(ctx)
        val notif = NotificationCompat.Builder(ctx, CH_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle("ESMAIRO Hub")
            .setContentText("✓ $name")
            .setAutoCancel(true)
            .build()
        (ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).notify(name.hashCode(), notif)
    }
}

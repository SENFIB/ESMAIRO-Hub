package com.esmairo.hub

import android.content.Context
import org.json.JSONArray

/** Persists license status, language, and user-added home apps (enforces 5-app cap in Free mode). */
object LicenseStore {
    const val FREE_MAX_APPS = 5
    const val DEFAULT_POWERED_EN = "Powered by Esmaeil"
    const val DEFAULT_POWERED_FA = "قدرت گرفته از اسماعیل"
    const val DEFAULT_POWERED_AR = "مدعوم من إسماعيل"

    private const val PREFS = "esmairo_license"
    private const val KEY = "key"
    private const val VALID = "valid"
    private const val PLAN = "plan"
    private const val EXPIRES = "expires"
    private const val LANG = "lang"
    private const val SAVED_APPS = "saved_apps"
    private const val POWERED_EN = "powered_en"
    private const val POWERED_FA = "powered_fa"
    private const val POWERED_AR = "powered_ar"
    private const val DEVICE_ID = "device_id"
    private const val LEGACY_DEVICE_ID = "legacy_device_id"
    private const val HUB_STATE = "hub_web_state"
    private const val LAST_ONLINE = "last_online"
    private const val MAX_SEEN = "max_seen"
    private const val SERVER_REJECTED = "server_rejected"
    private const val OFFLINE_DAYS = "offline_days"
    private const val LAST_ELAPSED = "last_elapsed"
    private const val TAMPER_MS = 2L * 60000L

    private fun sha256Hex(s: String): String {
        val md = java.security.MessageDigest.getInstance("SHA-256")
        return md.digest(s.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
    }

    private fun getAndroidIdHash(context: Context): String {
        val androidId = try {
            android.provider.Settings.Secure.getString(
                context.contentResolver,
                android.provider.Settings.Secure.ANDROID_ID
            )
        } catch (_: Exception) { null }
        if (androidId.isNullOrBlank() || androidId == "9774d56d682e549c") return ""
        return "and-" + sha256Hex("esmairo-and:$androidId").take(32)
    }

    fun getDeviceId(context: Context): String {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val oldSaved = p.getString(DEVICE_ID, null)
        // ANDROID_ID is per-device/app-signing key. Model names alone collide across identical phones.
        val androidId = getAndroidIdHash(context)
        val id = androidId.ifEmpty { oldSaved ?: ("and-" + java.util.UUID.randomUUID().toString()) }
        if (oldSaved != id) {
            val edit = p.edit().putString(DEVICE_ID, id)
            if (!oldSaved.isNullOrBlank()) edit.putString(LEGACY_DEVICE_ID, oldSaved)
            edit.apply()
        }
        return id
    }

    fun getLegacyDeviceId(context: Context): String {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val saved = p.getString(LEGACY_DEVICE_ID, "") ?: ""
        return if (saved.isNotBlank()) saved else getAndroidIdHash(context)
    }

    fun clearLegacyDeviceId(context: Context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .remove(LEGACY_DEVICE_ID).apply()
    }

    fun loadHubJson(context: Context): String {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(HUB_STATE, "") ?: ""
    }

    fun saveHubJson(context: Context, json: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(HUB_STATE, json).apply()
    }

    fun normalizeKey(raw: String?): String {
        return (raw ?: "").trim().uppercase().replace(Regex("\\s+"), "-")
    }

    fun maskKey(raw: String?): String {
        val s = normalizeKey(raw)
        if (s.isEmpty()) return ""
        return if (s.length <= 8) "****" else s.take(8) + "••••-" + s.takeLast(4)
    }

    fun save(context: Context, key: String, plan: String? = null, expires: String? = null, offlineDays: Int = 30) {
        val norm = normalizeKey(key)
        if (norm.isEmpty()) return
        val ed = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY, norm)
            .putBoolean(VALID, true)
            .putBoolean(SERVER_REJECTED, false)
            .putLong(LAST_ONLINE, System.currentTimeMillis())
            .putLong(MAX_SEEN, System.currentTimeMillis())
            .putLong(LAST_ELAPSED, android.os.SystemClock.elapsedRealtime())
            .putInt(OFFLINE_DAYS, offlineDays.coerceIn(1, 365))
        if (plan != null) ed.putString(PLAN, plan) else ed.remove(PLAN)
        if (expires != null) ed.putString(EXPIRES, expires) else ed.remove(EXPIRES)
        ed.apply()
        touchSeen(context)
    }

    /** Highest wall-clock time ever observed — rolling the clock back past this trips tamper mode. */
    fun touchSeen(context: Context) {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        if (p.getLong(MAX_SEEN, 0L) < now) p.edit().putLong(MAX_SEEN, now).apply()
    }

    data class Grace(val licensed: Boolean, val hardLock: Boolean)

    /** Local clock checks are best-effort; trusted time across reboot requires online verification. */
    @Synchronized fun evaluateGrace(context: Context): Grace {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (loadKey(context) == null) return Grace(false, false)
        val now = System.currentTimeMillis()
        val elapsed = android.os.SystemClock.elapsedRealtime()
        val lastOnline = p.getLong(LAST_ONLINE, 0L)
        val maxSeen = p.getLong(MAX_SEEN, 0L)
        val lastElapsed = p.getLong(LAST_ELAPSED, 0L)
        val sameBoot = lastElapsed > 0 && elapsed >= lastElapsed
        val tampered = (maxSeen > 0 && now < maxSeen - TAMPER_MS) ||
            (sameBoot && maxSeen > 0 && now + TAMPER_MS < maxSeen + elapsed - lastElapsed)
        val stale = lastOnline <= 0L || now - lastOnline >= p.getInt(OFFLINE_DAYS, 30).coerceIn(1, 365) * 86400000L
        val expires = loadExpires(context)
        val expMs = try { if (expires.isNullOrEmpty()) 0L else java.time.Instant.parse(expires).toEpochMilli() } catch (_: Exception) { 1L }
        val expired = expMs > 0 && expMs <= now
        if (!tampered) p.edit().putLong(MAX_SEEN, maxOf(maxSeen, now)).putLong(LAST_ELAPSED, elapsed).apply()
        // Leave free functionality available; only premium privileges are removed.
        return Grace(!(tampered || stale || expired || p.getBoolean(SERVER_REJECTED, false)), false)
    }

    /** Online re-validation (boot + manual refresh). Never throws. */
    fun revalidate(context: Context) {
        val key = loadKey(context) ?: return
        val res = WorkerApi.checkKey(key, getDeviceId(context), getLegacyDeviceId(context), false)
        if (res.ok) save(context, key, res.plan, res.expires, res.offlineDays)
        else if (!res.networkError) context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(SERVER_REJECTED, true).apply()
    }

    fun loadKey(context: Context): String? {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!p.getBoolean(VALID, false)) return null
        val k = normalizeKey(p.getString(KEY, null))
        return if (k.isEmpty()) null else k
    }

    fun isRealLicensed(context: Context): Boolean = evaluateGrace(context).licensed

    fun loadPlan(context: Context): String {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(PLAN, "pro") ?: "pro"
    }

    fun loadExpires(context: Context): String? {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(EXPIRES, null)
    }

    fun clearLicense(context: Context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .remove(KEY)
            .remove(VALID)
            .remove(PLAN)
            .remove(EXPIRES)
            .remove(SERVER_REJECTED)
            .apply()
    }

    fun loadLang(context: Context): String {
        val code = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(LANG, "fa") ?: "fa"
        return if (code == "fa" || code == "ar") code else "en"
    }

    fun saveLang(context: Context, lang: String) {
        val safe = if (lang == "fa" || lang == "ar") lang else "en"
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(LANG, safe)
            .apply()
    }

    fun loadSavedApps(context: Context): MutableList<String> {
        val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(SAVED_APPS, "[]") ?: "[]"
        val out = mutableListOf<String>()
        try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val pkg = arr.optString(i, "")
                if (pkg.isNotEmpty() && !out.contains(pkg)) out.add(pkg)
            }
        } catch (_: Exception) {
        }
        return out
    }

    fun saveSavedApps(context: Context, list: List<String>) {
        val arr = JSONArray()
        list.distinct().forEach { arr.put(it) }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(SAVED_APPS, arr.toString())
            .apply()
    }

    fun addSavedApp(context: Context, pkg: String): Boolean {
        val list = loadSavedApps(context)
        if (list.contains(pkg)) return true
        if (!isRealLicensed(context) && list.size >= FREE_MAX_APPS) return false
        list.add(pkg)
        saveSavedApps(context, list)
        return true
    }

    fun removeSavedApp(context: Context, pkg: String) {
        val list = loadSavedApps(context)
        if (list.remove(pkg)) saveSavedApps(context, list)
    }

    fun saveBranding(context: Context, en: String, fa: String, ar: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(POWERED_EN, en.trim().ifEmpty { DEFAULT_POWERED_EN }.take(120))
            .putString(POWERED_FA, fa.trim().ifEmpty { DEFAULT_POWERED_FA }.take(120))
            .putString(POWERED_AR, ar.trim().ifEmpty { DEFAULT_POWERED_AR }.take(120))
            .apply()
    }

    fun loadPoweredBy(context: Context, lang: String): String {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        return when (lang) {
            "fa" -> p.getString(POWERED_FA, DEFAULT_POWERED_FA)?.ifBlank { DEFAULT_POWERED_FA } ?: DEFAULT_POWERED_FA
            "ar" -> p.getString(POWERED_AR, DEFAULT_POWERED_AR)?.ifBlank { DEFAULT_POWERED_AR } ?: DEFAULT_POWERED_AR
            else -> p.getString(POWERED_EN, DEFAULT_POWERED_EN)?.ifBlank { DEFAULT_POWERED_EN } ?: DEFAULT_POWERED_EN
        }
    }

    fun factoryReset(context: Context, includeLicense: Boolean) {
        val keepLang = loadLang(context)
        val ed = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        ed.remove(SAVED_APPS)
        ed.remove(POWERED_EN)
        ed.remove(POWERED_FA)
        ed.remove(POWERED_AR)
        ed.remove(HUB_STATE)
        if (includeLicense) {
            ed.remove(KEY)
            ed.remove(VALID)
            ed.remove(PLAN)
            ed.remove(EXPIRES)
        }
        ed.putString(LANG, keepLang)
        ed.apply()
    }
}

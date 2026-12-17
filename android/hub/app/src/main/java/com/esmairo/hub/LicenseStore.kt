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
        // Stable hardware fingerprint independent of ephemeral debug keystores & app reinstalls!
        val hwParts = listOf(
            android.os.Build.MANUFACTURER,
            android.os.Build.BRAND,
            android.os.Build.MODEL,
            android.os.Build.DEVICE,
            android.os.Build.HARDWARE,
            android.os.Build.BOARD,
            android.os.Build.PRODUCT
        ).joinToString("|") { (it ?: "").trim().lowercase() }
        val hwStable = "and-" + sha256Hex("esmairo-hw:$hwParts").take(32)
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val oldSaved = p.getString(DEVICE_ID, null)
        val oldAidHash = getAndroidIdHash(context)
        if (!oldSaved.isNullOrBlank() && oldSaved != hwStable) {
            p.edit().putString(LEGACY_DEVICE_ID, oldSaved).putString(DEVICE_ID, hwStable).apply()
        } else if (oldAidHash.isNotEmpty() && oldAidHash != hwStable && p.getString(LEGACY_DEVICE_ID, "").isNullOrBlank()) {
            p.edit().putString(LEGACY_DEVICE_ID, oldAidHash).putString(DEVICE_ID, hwStable).apply()
        } else if (oldSaved != hwStable) {
            p.edit().putString(DEVICE_ID, hwStable).apply()
        }
        return hwStable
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

    fun save(context: Context, key: String, plan: String? = null, expires: String? = null) {
        val norm = normalizeKey(key)
        if (norm.isEmpty()) return
        val ed = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY, norm)
            .putBoolean(VALID, true)
        if (plan != null) ed.putString(PLAN, plan) else ed.remove(PLAN)
        if (expires != null) ed.putString(EXPIRES, expires) else ed.remove(EXPIRES)
        ed.apply()
    }

    fun loadKey(context: Context): String? {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!p.getBoolean(VALID, false)) return null
        val k = normalizeKey(p.getString(KEY, null))
        return if (k.isEmpty()) null else k
    }

    fun isRealLicensed(context: Context): Boolean = loadKey(context) != null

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
            .apply()
    }

    fun loadLang(context: Context): String {
        val code = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(LANG, "en") ?: "en"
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

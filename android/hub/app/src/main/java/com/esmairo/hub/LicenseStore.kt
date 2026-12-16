package com.esmairo.hub

import android.content.Context
import org.json.JSONArray

/** Persists license status, language, and user-added home apps (enforces 5-app cap in Free mode). */
object LicenseStore {
    const val DEMO_KEY = "ESMAIRO-DEMO-0000-0000-0000"
    const val FREE_MAX_APPS = 5

    private const val PREFS = "esmairo_license"
    private const val KEY = "key"
    private const val VALID = "valid"
    private const val PLAN = "plan"
    private const val EXPIRES = "expires"
    private const val LANG = "lang"
    private const val SAVED_APPS = "saved_apps"

    fun normalizeKey(raw: String?): String {
        return (raw ?: "").trim().uppercase().replace(Regex("\\s+"), "-")
    }

    fun isDemoKey(raw: String?): Boolean = normalizeKey(raw) == DEMO_KEY

    fun maskKey(raw: String?): String {
        val s = normalizeKey(raw)
        if (s.isEmpty()) return ""
        return if (s.length <= 8) "****" else s.take(8) + "••••-" + s.takeLast(4)
    }

    fun save(context: Context, key: String, plan: String? = null, expires: String? = null) {
        val norm = normalizeKey(key)
        if (norm.isEmpty() || isDemoKey(norm)) return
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
        return if (k.isEmpty() || isDemoKey(k)) null else k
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
}

package com.esmairo.hub

import android.content.Context

/** Persists the activated license key (mirrors esmiro-license.json on desktop). */
object LicenseStore {
    private const val PREFS = "esmairo_license"
    private const val KEY = "key"
    private const val VALID = "valid"

    fun save(context: Context, key: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString(KEY, key)
            .putBoolean(VALID, true)
            .apply()
    }

    fun loadKey(context: Context): String? {
        val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        return if (p.getBoolean(VALID, false)) p.getString(KEY, null) else null
    }

    fun clear(context: Context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().apply()
    }
}

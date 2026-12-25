package com.esmairo.hub

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.ContactsContract
import android.telephony.PhoneNumberUtils
import org.json.JSONArray

/** Opt-in policy. Contact lookup failures are never interpreted as unknown callers. */
object CallRecordingPolicy {
    const val OFF = "off"
    const val MANUAL = "manual"
    const val ALL = "all"
    const val UNKNOWN = "unknown"
    const val SELECTED = "selected"
    const val UNKNOWN_SELECTED = "unknown_selected"
    private val modes = setOf(OFF, MANUAL, ALL, UNKNOWN, SELECTED, UNKNOWN_SELECTED)
    private fun prefs(c: Context) = c.getSharedPreferences("call_recording_policy_v1", Context.MODE_PRIVATE)
    fun mode(c: Context) = prefs(c).getString("mode", MANUAL)?.takeIf { it in modes } ?: MANUAL
    fun setMode(c: Context, mode: String) { if (mode in modes) prefs(c).edit().putString("mode", mode).apply() }
    fun selected(c: Context): List<String> = try {
        val a = JSONArray(prefs(c).getString("selected", "[]")); (0 until a.length()).mapNotNull { a.optString(it).takeIf(String::isNotBlank) }
    } catch (_: Exception) { emptyList() }
    // Exact normalized matches only: avoid recording an unrelated person due to
    // permissive suffix-based phone-number comparison.
    private fun sameNumber(a: String, b: String): Boolean {
        val left = PhoneNumberUtils.normalizeNumber(a)
        val right = PhoneNumberUtils.normalizeNumber(b)
        return left.isNotBlank() && left == right
    }
    fun addNumber(c: Context, number: String) {
        val n = number.trim().take(128); if (n.isEmpty()) return
        val list = selected(c).toMutableList()
        if (list.none { sameNumber(it, n) }) list.add(n)
        prefs(c).edit().putString("selected", JSONArray(list).toString()).apply()
    }
    fun removeNumber(c: Context, number: String) {
        prefs(c).edit().putString("selected", JSONArray(selected(c).filter { it != number }).toString()).apply()
    }
    fun excluded(c: Context): List<String> = try {
        val a = JSONArray(prefs(c).getString("excluded", "[]")); (0 until a.length()).mapNotNull { a.optString(it).takeIf(String::isNotBlank) }
    } catch (_: Exception) { emptyList() }
    fun addExcluded(c: Context, number: String) {
        val n = number.trim().take(128); if (PhoneNumberUtils.normalizeNumber(n).isBlank()) return
        val list = excluded(c).toMutableList()
        if (list.none { sameNumber(it, n) }) list.add(n)
        prefs(c).edit().putString("excluded", JSONArray(list).toString()).apply()
    }
    fun removeExcluded(c: Context, number: String) {
        prefs(c).edit().putString("excluded", JSONArray(excluded(c).filter { it != number }).toString()).apply()
    }
    private fun isUnknown(c: Context, number: String): Boolean? {
        if (number.isBlank()) return true
        if (c.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return null
        return try {
            val uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number))
            c.contentResolver.query(uri, arrayOf(ContactsContract.PhoneLookup._ID), null, null, null)?.use { !it.moveToFirst() }
        } catch (_: Exception) { null }
    }
    fun shouldAutoRecord(c: Context, number: String): Boolean {
        val mode = mode(c)
        if (number.isNotBlank() && excluded(c).any { sameNumber(it, number) }) return false
        val selected = mode in setOf(SELECTED, UNKNOWN_SELECTED) && number.isNotBlank() && selected(c).any { sameNumber(it, number) }
        return when (mode) {
            ALL -> true
            SELECTED -> selected
            UNKNOWN -> isUnknown(c, number) == true
            UNKNOWN_SELECTED -> selected || isUnknown(c, number) == true
            else -> false
        }
    }
}

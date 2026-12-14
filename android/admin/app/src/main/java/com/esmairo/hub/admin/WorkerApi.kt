package com.esmairo.hub.admin

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Talks to the اسمایرو پارتی license Worker (admin-managed endpoints). */
object WorkerApi {
    const val BASE = "https://esmairo-hub-license.pocof5-2302.workers.dev"

    data class ApiResult(val status: Int, val body: JSONObject)

    fun health(): Boolean {
        return try {
            val conn = URL(BASE + "/").openConnection() as HttpURLConnection
            conn.connectTimeout = 8000
            conn.readTimeout = 8000
            val code = conn.responseCode
            conn.disconnect()
            code in 200..299
        } catch (e: Exception) {
            false
        }
    }

    private fun request(method: String, path: String, body: JSONObject?, adminKey: String): ApiResult {
        val url = URL(BASE + path)
        val conn = url.openConnection() as HttpURLConnection
        conn.connectTimeout = 15000
        conn.readTimeout = 15000
        conn.requestMethod = method
        conn.setRequestProperty("User-Agent", "ESMAIRO Hub Admin Android")
        conn.setRequestProperty("Accept", "application/json")
        conn.setRequestProperty("x-admin-key", adminKey)
        if (body != null) {
            conn.setRequestProperty("Content-Type", "application/json")
            conn.doOutput = true
            conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
        }
        val code = conn.responseCode
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        val text = stream?.bufferedReader()?.use { it.readText() } ?: ""
        conn.disconnect()
        val json = try {
            JSONObject(text)
        } catch (e: Exception) {
            JSONObject().put("ok", false).put("error", "bad response")
        }
        return ApiResult(code, json)
    }

    fun adminList(adminKey: String): ApiResult = request("GET", "/admin/keys", null, adminKey)

    fun adminPost(path: String, body: JSONObject?, adminKey: String): ApiResult =
        request("POST", path, body, adminKey)

    fun adminDelete(path: String, adminKey: String): ApiResult =
        request("DELETE", path, null, adminKey)

    data class Subscription(
        val key: String,
        val name: String,
        val plan: String,
        val createdAt: Long?,
        val expiresAt: Long?,
        val unlimited: Boolean,
        val suspensionUntil: Long?,
        val suspensionSubtractDays: Boolean,
        val status: String,
        val remainingDays: Int?
    )

    private fun longOrNull(j: JSONObject, field: String): Long? {
        return try {
            if (j.has(field) && !j.isNull(field)) j.getLong(field) else null
        } catch (e: Exception) {
            null
        }
    }

    private fun intOrNull(j: JSONObject, field: String): Int? {
        return try {
            if (j.has(field) && !j.isNull(field)) j.getInt(field) else null
        } catch (e: Exception) {
            null
        }
    }

    fun decodeSub(j: JSONObject): Subscription? {
        if (!j.has("key")) return null
        val suspension = if (j.has("suspension") && !j.isNull("suspension")) j.optJSONObject("suspension") else null
        return Subscription(
            key = j.optString("key", "?"),
            name = j.optString("name", ""),
            plan = j.optString("plan", "pro"),
            createdAt = longOrNull(j, "createdAt"),
            expiresAt = longOrNull(j, "expiresAt"),
            unlimited = j.optBoolean("unlimited", false),
            suspensionUntil = if (suspension != null) longOrNull(suspension, "until") else null,
            suspensionSubtractDays = if (suspension != null) suspension.optBoolean("subtractDays", false) else false,
            status = j.optString("status", "active"),
            remainingDays = intOrNull(j, "remainingDays")
        )
    }

    fun encodeKey(key: String): String = URLEncoder.encode(key, "UTF-8")
}

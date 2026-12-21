package com.esmairo.hub

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Talks to the ESMAIRO Hub license Worker (same endpoints as the desktop app). */
object WorkerApi {
    const val BASE = "https://esmairo-hub-license.pocof5-2302.workers.dev"

    data class Result(
        val ok: Boolean,
        val plan: String? = null,
        val expires: String? = null,
        val offlineDays: Int = 30,
        val error: String? = null,
        val code: String? = null,
        val canReclaim: Boolean = false,
        val networkError: Boolean = false
    )

    fun checkKey(key: String, deviceId: String = "", prevDeviceId: String = "", reclaim: Boolean = false): Result {
        return try {
            val sb = StringBuilder(BASE + "/check?key=" + URLEncoder.encode(key, "UTF-8"))
            if (deviceId.isNotBlank()) {
                sb.append("&deviceId=").append(URLEncoder.encode(deviceId, "UTF-8"))
                sb.append("&platform=android")
            }
            if (prevDeviceId.isNotBlank()) {
                sb.append("&prevDeviceId=").append(URLEncoder.encode(prevDeviceId, "UTF-8"))
            }
            if (reclaim) {
                sb.append("&reclaim=1")
            }
            val url = URL(sb.toString())
            val conn = url.openConnection() as HttpURLConnection
            conn.connectTimeout = 12000
            conn.readTimeout = 12000
            conn.setRequestProperty("User-Agent", "ESMAIRO Hub Android")
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = stream?.bufferedReader()?.readText() ?: ""
            conn.disconnect()
            val j = JSONObject(body)
            if (j.optBoolean("ok", false) && j.has("serverTime") &&
                kotlin.math.abs(System.currentTimeMillis() - j.optLong("serverTime")) > 5 * 60000L) {
                return Result(ok = false, error = "Device clock differs from server", networkError = true)
            }
            val errMsg = if (j.has("error") && !j.isNull("error")) j.optString("error") else null
            val errCode = if (j.has("code") && !j.isNull("code")) j.optString("code") else null
            val lowErr = (errMsg ?: "").lowercase()
            val inferReclaim = j.optBoolean("canReclaim", false) ||
                errCode == "DEVICE_SLOT_TAKEN" ||
                (code in listOf(403, 409) && (
                    lowErr.contains("device") || lowErr.contains("slot") || lowErr.contains("seat") ||
                    lowErr.contains("already") || lowErr.contains("limit") || lowErr.contains("max") ||
                    lowErr.contains("دستگاه") || lowErr.contains("استفاده")
                ))
            Result(
                ok = j.optBoolean("ok", false),
                plan = if (j.has("plan") && !j.isNull("plan")) j.optString("plan") else null,
                expires = if (j.has("expires") && !j.isNull("expires")) j.optString("expires") else null,
                offlineDays = j.optInt("offlineDays", 30).coerceIn(1, 365),
                error = errMsg,
                code = errCode,
                canReclaim = inferReclaim,
                networkError = code >= 500 || code == 429
            )
        } catch (e: Exception) {
            Result(ok = false, error = e.message ?: "network error", networkError = true)
        }
    }

    fun deactivate(key: String, deviceId: String, prevDeviceId: String = ""): Boolean {
        return try {
            val conn = URL(BASE + "/deactivate").openConnection() as HttpURLConnection
            conn.requestMethod = "POST"
            conn.connectTimeout = 8000
            conn.readTimeout = 8000
            conn.doOutput = true
            conn.setRequestProperty("Content-Type", "application/json")
            conn.setRequestProperty("User-Agent", "ESMAIRO Hub Android")
            val payload = JSONObject()
                .put("key", key)
                .put("deviceId", deviceId)
                .put("platform", "android")
            if (prevDeviceId.isNotBlank()) payload.put("prevDeviceId", prevDeviceId)
            conn.outputStream.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)) }
            val code = conn.responseCode
            conn.disconnect()
            code in 200..299
        } catch (_: Exception) {
            false
        }
    }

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

    data class Branding(val en: String, val fa: String, val ar: String)

    fun fetchMeta(): Branding? {
        return try {
            val conn = URL(BASE + "/meta").openConnection() as HttpURLConnection
            conn.connectTimeout = 8000
            conn.readTimeout = 8000
            conn.setRequestProperty("User-Agent", "ESMAIRO Hub Android")
            val code = conn.responseCode
            if (code !in 200..299) {
                conn.disconnect()
                return null
            }
            val body = conn.inputStream.bufferedReader().readText()
            conn.disconnect()
            val pb = JSONObject(body).optJSONObject("poweredBy") ?: return null
            val en = pb.optString("en", "").trim()
            val fa = pb.optString("fa", "").trim()
            val ar = pb.optString("ar", "").trim()
            if (en.isEmpty() && fa.isEmpty() && ar.isEmpty()) null
            else Branding(
                en = en.ifEmpty { LicenseStore.DEFAULT_POWERED_EN },
                fa = fa.ifEmpty { LicenseStore.DEFAULT_POWERED_FA },
                ar = ar.ifEmpty { LicenseStore.DEFAULT_POWERED_AR }
            )
        } catch (_: Exception) {
            null
        }
    }
}

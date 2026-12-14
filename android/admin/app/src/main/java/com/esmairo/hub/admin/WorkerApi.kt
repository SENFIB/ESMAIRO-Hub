package com.esmairo.hub.admin

import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Talks to the ESMIRO Hub license Worker (same endpoints as the desktop admin). */
object WorkerApi {
    const val BASE = "https://esmairo-hub-license.pocof5-2302.workers.dev"

    data class Result(
        val ok: Boolean,
        val plan: String? = null,
        val expires: String? = null,
        val error: String? = null,
        val networkError: Boolean = false
    )

    fun checkKey(key: String): Result {
        return try {
            val url = URL(BASE + "/check?key=" + URLEncoder.encode(key, "UTF-8"))
            val conn = url.openConnection() as HttpURLConnection
            conn.connectTimeout = 12000
            conn.readTimeout = 12000
            conn.setRequestProperty("User-Agent", "ESMAIRO Hub Admin Android")
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = stream?.bufferedReader()?.readText() ?: ""
            conn.disconnect()
            val j = JSONObject(body)
            Result(
                ok = j.optBoolean("ok", false),
                plan = if (j.has("plan") && !j.isNull("plan")) j.optString("plan") else null,
                expires = if (j.has("expires") && !j.isNull("expires")) j.optString("expires") else null,
                error = if (j.has("error") && !j.isNull("error")) j.optString("error") else null,
                networkError = false
            )
        } catch (e: Exception) {
            Result(ok = false, error = e.message ?: "network error", networkError = true)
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
}

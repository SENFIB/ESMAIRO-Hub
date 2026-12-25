package com.esmairo.hub

import android.Manifest
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.CallLog
import android.provider.ContactsContract
import android.provider.DocumentsContract
import android.provider.Telephony
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

/** Opt-in local JSON snapshots in a user-selected folder; no network transfer. */
object CommsBackupScheduler {
    private const val PREF = "comms_backup_schedule_v1"
    private val kinds = setOf("sms", "phone")
    private fun pref(c: Context) = c.getSharedPreferences(PREF, Context.MODE_PRIVATE)
    private fun valid(k: String) = k in kinds
    private fun alarm(c: Context, kind: String): PendingIntent = PendingIntent.getBroadcast(c, if (kind == "sms") 91310 else 91311,
        Intent(c, CommsBackupReceiver::class.java).setAction("com.esmairo.hub.BACKUP_$kind"), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun next(now: Long, n: Int, unit: String): Long {
        val cal = Calendar.getInstance().apply { timeInMillis = now }
        when (unit) { "minute" -> cal.add(Calendar.MINUTE, n); "hour" -> cal.add(Calendar.HOUR_OF_DAY, n); "day" -> cal.add(Calendar.DAY_OF_MONTH, n); "month" -> cal.add(Calendar.MONTH, n); else -> error("unit") }
        return cal.timeInMillis
    }
    private fun arm(c: Context, kind: String, at: Long) {
        val am = c.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val pi = alarm(c, kind); am.cancel(pi)
        val whenMs = maxOf(System.currentTimeMillis() + 1000, at)
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenMs, pi)
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenMs, pi)
        } catch (_: SecurityException) { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, whenMs, pi) }
    }
    private fun load(c: Context, kind: String): JSONObject = try { JSONObject(pref(c).getString(kind, "{}") ?: "{}") } catch (_: Exception) { JSONObject() }
    private fun save(c: Context, kind: String, value: JSONObject) = pref(c).edit().putString(kind, value.toString()).commit()
    @Synchronized fun state(c: Context, kind: String): JSONObject = if (valid(kind)) load(c, kind) else JSONObject()
    @Synchronized fun configure(c: Context, kind: String, folder: String, amount: Int, unit: String): JSONObject {
        if (!valid(kind) || amount !in 1..10000 || unit !in setOf("minute", "hour", "day", "month")) return JSONObject().put("ok", false).put("error", "invalid")
        val required = if (kind == "sms") listOf(Manifest.permission.READ_SMS) else listOf(Manifest.permission.READ_CALL_LOG, Manifest.permission.READ_CONTACTS)
        if (required.any { c.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }) return JSONObject().put("ok", false).put("error", "permission")
        val tree = try { Uri.parse(folder) } catch (_: Exception) { return JSONObject().put("ok", false).put("error", "folder") }
        if (tree.scheme != "content" || !c.contentResolver.persistedUriPermissions.any { it.uri == tree && it.isWritePermission }) return JSONObject().put("ok", false).put("error", "folder")
        return try {
            val old = load(c, kind)
            val at = next(System.currentTimeMillis(), amount, unit)
            val cfg = JSONObject().put("enabled", true).put("folder", folder).put("amount", amount).put("unit", unit).put("next", at)
                .put("last", old.optLong("last", 0)).put("files", if (old.optString("folder") == folder) old.optJSONArray("files") ?: JSONArray() else JSONArray())
            if (!save(c, kind, cfg)) return JSONObject().put("ok", false).put("error", "storage")
            arm(c, kind, at)
            JSONObject().put("ok", true).put("state", cfg)
        } catch (_: Exception) { JSONObject().put("ok", false).put("error", "schedule") }
    }
    @Synchronized fun stop(c: Context, kind: String): JSONObject {
        if (!valid(kind)) return JSONObject().put("ok", false)
        val cfg = load(c, kind).put("enabled", false)
        val ok = save(c, kind, cfg)
        if (ok) (c.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(alarm(c, kind))
        return JSONObject().put("ok", ok)
    }
    @Synchronized fun reschedule(c: Context) { for (kind in kinds) try { val cfg=load(c, kind); if (cfg.optBoolean("enabled")) arm(c, kind, cfg.optLong("next", System.currentTimeMillis()+60000)) } catch (_: Exception) { } }
    private fun rows(c: Context, uri: Uri, fields: List<Pair<String, String>>): JSONArray {
        val out = JSONArray()
        val cursor = c.contentResolver.query(uri, null, null, null, null) ?: throw IllegalStateException("provider")
        cursor.use { cur ->
            while (cur.moveToNext()) {
                if (out.length() >= 100000) throw IllegalStateException("too_many_rows")
                val obj = JSONObject()
                for ((field, column) in fields) { val i=cur.getColumnIndex(column); if (i>=0 && !cur.isNull(i)) obj.put(field, cur.getString(i)) }
                out.put(obj)
            }
        }
        return out
    }
    @Synchronized fun run(c: Context, kind: String) {
        if (!valid(kind)) return
        val cfg = load(c, kind); if (!cfg.optBoolean("enabled")) return
        var created: Uri? = null
        try {
            val permissions = if (kind == "sms") listOf(Manifest.permission.READ_SMS) else listOf(Manifest.permission.READ_CALL_LOG, Manifest.permission.READ_CONTACTS)
            if (permissions.any { c.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }) throw SecurityException("permission")
            val payload = JSONObject().put("format", "ESMAIRO scheduled backup v1").put("kind", kind).put("at", System.currentTimeMillis())
            if (kind == "sms") payload.put("messages", rows(c, Telephony.Sms.CONTENT_URI, listOf("address" to Telephony.Sms.ADDRESS, "body" to Telephony.Sms.BODY, "date" to Telephony.Sms.DATE, "type" to Telephony.Sms.TYPE, "read" to Telephony.Sms.READ, "threadId" to Telephony.Sms.THREAD_ID)))
            else {
                payload.put("calls", rows(c, CallLog.Calls.CONTENT_URI, listOf("number" to CallLog.Calls.NUMBER, "date" to CallLog.Calls.DATE, "type" to CallLog.Calls.TYPE, "duration" to CallLog.Calls.DURATION, "name" to CallLog.Calls.CACHED_NAME)))
                payload.put("contacts", rows(c, ContactsContract.CommonDataKinds.Phone.CONTENT_URI, listOf("name" to ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, "number" to ContactsContract.CommonDataKinds.Phone.NUMBER)))
            }
            val tree = Uri.parse(cfg.getString("folder")); val root = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
            created = DocumentsContract.createDocument(c.contentResolver, root, "application/json", "ESMAIRO-$kind-${System.currentTimeMillis()}.json") ?: throw IllegalStateException("create")
            c.contentResolver.openOutputStream(created, "w")?.use { it.write(payload.toString().toByteArray(Charsets.UTF_8)); it.flush() } ?: throw IllegalStateException("write")
            val files = cfg.optJSONArray("files") ?: JSONArray(); files.put(created.toString())
            while (files.length() > 3) { val old=files.optString(0); try { DocumentsContract.deleteDocument(c.contentResolver, Uri.parse(old)) } catch (_: Exception) { }; files.remove(0) }
            cfg.put("files", files).put("last", System.currentTimeMillis()).put("error", "")
        } catch (e: Exception) {
            created?.let { try { DocumentsContract.deleteDocument(c.contentResolver, it) } catch (_: Exception) { } }
            cfg.put("error", when (e) { is SecurityException -> "permission"; else -> "write_failed" })
        }
        try { cfg.put("next", next(System.currentTimeMillis(), cfg.getInt("amount"), cfg.getString("unit"))); if (save(c, kind, cfg)) arm(c, kind, cfg.getLong("next")) } catch (_: Exception) { cfg.put("error", "schedule"); save(c, kind, cfg) }
    }
}
class CommsBackupReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val kind = intent.action?.substringAfterLast('_') ?: return
        val pending = goAsync()
        Thread { try { CommsBackupScheduler.run(context.applicationContext, kind) } finally { pending.finish() } }.start()
    }
}

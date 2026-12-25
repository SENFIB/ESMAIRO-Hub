package com.esmairo.hub

import android.app.role.RoleManager
import android.content.Context
import android.os.Build
import android.provider.Telephony

/** Use the same platform SMS-role check for UI, scheduling and notification actions. */
object DefaultSmsRole {
    fun isHeld(context: Context): Boolean {
        val c = context.applicationContext
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try {
                val roles = c.getSystemService(RoleManager::class.java)
                if (roles != null && roles.isRoleAvailable(RoleManager.ROLE_SMS)) {
                    return roles.isRoleHeld(RoleManager.ROLE_SMS)
                }
            } catch (_: Exception) { /* Older or vendor-specific role service: use Telephony below. */ }
        }
        return try { Telephony.Sms.getDefaultSmsPackage(c) == c.packageName } catch (_: Exception) { false }
    }
}

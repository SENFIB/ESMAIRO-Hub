package com.esmairo.hub

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Required for Android Default SMS App role (RoleManager.ROLE_SMS).
 */
class MmsDeliverReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent?) {
        // Placeholder receiver required by Android's ROLE_SMS contract.
    }
}

package com.esmairo.hub

import android.content.Intent
import android.telecom.Call
import android.telecom.InCallService

/**
 * Handles active cellular calls inside ESMAIRO Hub when selected as the Default Phone App.
 */
class EsmairoInCallService : InCallService() {

    companion object {
        @Volatile var currentCall: Call? = null
        @Volatile var instance: EsmairoInCallService? = null
        @Volatile var onCallChanged: ((Call?) -> Unit)? = null
    }

    private val callCallback = object : Call.Callback() {
        override fun onStateChanged(call: Call, state: Int) {
            onCallChanged?.invoke(call)
            if (state == Call.STATE_DISCONNECTED) {
                if (currentCall == call) {
                    stopService(Intent(this@EsmairoInCallService, CallRecordingService::class.java))
                    currentCall = null
                }
                onCallChanged?.invoke(null)
            }
        }
    }

    override fun onCreate() {
        super.onCreate()
        instance = this
    }

    override fun onDestroy() {
        stopService(Intent(this, CallRecordingService::class.java))
        if (instance == this) instance = null
        super.onDestroy()
    }

    override fun onCallAdded(call: Call) {
        super.onCallAdded(call)
        currentCall = call
        call.registerCallback(callCallback)
        onCallChanged?.invoke(call)
        try {
            val i = Intent(this, InCallActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            }
            startActivity(i)
        } catch (_: Exception) { }
    }

    override fun onCallRemoved(call: Call) {
        super.onCallRemoved(call)
        call.unregisterCallback(callCallback)
        if (currentCall == call) {
            stopService(Intent(this, CallRecordingService::class.java))
            currentCall = null
            onCallChanged?.invoke(null)
        }
    }
}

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
        @Volatile var callToken: Long = 0
        @Volatile var instance: EsmairoInCallService? = null
        @Volatile var onCallChanged: ((Call?) -> Unit)? = null
    }

    private var alertedCall: Call? = null
    private val callCallback = object : Call.Callback() {
        override fun onStateChanged(call: Call, state: Int) {
            if (currentCall != call) return
            onCallChanged?.invoke(call)
            if (state != Call.STATE_DISCONNECTED && state != Call.STATE_DISCONNECTING) {
                val alert = state == Call.STATE_RINGING && alertedCall !== call
                if (alert) alertedCall = call
                CallNotification.show(this@EsmairoInCallService, call, callToken, alert)
            }
            if (state == Call.STATE_DISCONNECTED) {
                if (currentCall == call) {
                    stopService(Intent(this@EsmairoInCallService, CallRecordingService::class.java))
                    currentCall = null
                    CallNotification.cancel(this@EsmairoInCallService)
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
        CallNotification.cancel(this)
        if (instance == this) instance = null
        super.onDestroy()
    }

    override fun onCallAdded(call: Call) {
        super.onCallAdded(call)
        currentCall = call
        callToken = java.util.UUID.randomUUID().mostSignificantBits
        call.registerCallback(callCallback)
        val alert = call.state == Call.STATE_RINGING
        if (alert) alertedCall = call
        CallNotification.show(this, call, callToken, alert)
        onCallChanged?.invoke(call)
        // Modern Android restricts background activity launches. Ringing calls use
        // the system full-screen/heads-up notification instead; older devices and
        // outgoing calls keep the existing direct launch path.
        if (call.state != Call.STATE_RINGING || android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.Q) try {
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
            CallNotification.cancel(this)
            onCallChanged?.invoke(null)
        }
    }
}

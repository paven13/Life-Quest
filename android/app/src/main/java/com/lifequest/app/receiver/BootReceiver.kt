package com.lifequest.app.receiver

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import com.lifequest.app.service.AppMonitorService

class BootReceiver : BroadcastReceiver() {
    companion object {
        private const val TAG = "LifeQuestBootReceiver"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        Log.i(TAG, "Device rebooted or app restarted: $action")
        if (action == Intent.ACTION_BOOT_COMPLETED ||
            action == "android.intent.action.QUICKBOOT_POWERON" ||
            action == "com.htc.intent.action.QUICKBOOT_POWERON"
        ) {
            try {
                AppMonitorService.start(context)
                Log.i(TAG, "AppMonitorService auto-started after reboot.")
            } catch (e: Exception) {
                Log.e(TAG, "Failed to start AppMonitorService on boot", e)
            }
        }
    }
}


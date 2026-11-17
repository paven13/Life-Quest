package com.lifequest.app.bridge

import android.content.Context
import android.os.Build
import android.webkit.JavascriptInterface
import android.widget.Toast
import com.lifequest.app.service.AppLockOverlay
import com.lifequest.app.service.AppMonitorService
import com.lifequest.app.service.DndHelper
import com.lifequest.app.service.ImpulseOverlayService
import com.lifequest.app.service.UsageTracker
import com.lifequest.app.widget.LifeQuestWidgetProvider

class LifeQuestBridge(private val context: Context) {

    @JavascriptInterface
    fun isNativeAndroid(): Boolean = true

    @JavascriptInterface
    fun getDeviceInfo(): String = "${Build.MANUFACTURER.uppercase()} ${Build.MODEL} (Android ${Build.VERSION.RELEASE}, API ${Build.VERSION.SDK_INT})"

    // Instagram & Usage Stats
    @JavascriptInterface
    fun hasUsagePermission(): Boolean = UsageTracker.hasUsagePermission(context)

    @JavascriptInterface
    fun requestUsagePermission() {
        UsageTracker.openUsageAccessSettings(context)
    }

    @JavascriptInterface
    fun getInstagramUsageMinutesToday(): Long {
        return UsageTracker.getInstagramUsageMinutesToday(context)
    }

    // Floating Breathing Overlay
    @JavascriptInterface
    fun hasOverlayPermission(): Boolean = ImpulseOverlayService.hasOverlayPermission(context)

    @JavascriptInterface
    fun requestOverlayPermission() {
        ImpulseOverlayService.openOverlaySettings(context)
    }

    @JavascriptInterface
    fun triggerBreathingOverlay(seconds: Int) {
        ImpulseOverlayService.startOverlay(context, if (seconds > 0) seconds else 120)
    }

    @JavascriptInterface
    fun stopBreathingOverlay() {
        ImpulseOverlayService.stopOverlay(context)
    }

    // Do Not Disturb Mode
    @JavascriptInterface
    fun hasDndPermission(): Boolean = DndHelper.hasDndPermission(context)

    @JavascriptInterface
    fun requestDndPermission() {
        DndHelper.openDndSettings(context)
    }

    @JavascriptInterface
    fun setDndMode(enabled: Boolean): Boolean {
        return DndHelper.setDndMode(context, enabled)
    }

    // Home Screen Widget Update
    @JavascriptInterface
    fun updateWidgetData(level: Int, streak: Int, coins: Int, nextQuest: String) {
        LifeQuestWidgetProvider.updateWidgetData(context, level, streak, coins, nextQuest)
    }

    // Task Deadlines & Background Alarm Scheduling
    @JavascriptInterface
    fun scheduleTaskDeadlineAlarm(taskId: String, taskTitle: String, deadlineEpochMs: Long) {
        com.lifequest.app.service.TaskAlarmScheduler.scheduleAlarm(context, taskId, taskTitle, deadlineEpochMs)
    }

    @JavascriptInterface
    fun cancelTaskDeadlineAlarm(taskId: String) {
        com.lifequest.app.service.TaskAlarmScheduler.cancelAlarm(context, taskId)
    }

    // System Notification Permissions (Android 13+ support)
    @JavascriptInterface
    fun hasNotificationPermission(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            androidx.core.content.ContextCompat.checkSelfPermission(
                context,
                android.Manifest.permission.POST_NOTIFICATIONS
            ) == android.content.pm.PackageManager.PERMISSION_GRANTED
        } else {
            androidx.core.app.NotificationManagerCompat.from(context).areNotificationsEnabled()
        }
    }

    @JavascriptInterface
    fun requestNotificationPermission() {
        if (context is android.app.Activity && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            androidx.core.app.ActivityCompat.requestPermissions(
                context,
                arrayOf(android.Manifest.permission.POST_NOTIFICATIONS),
                1002
            )
        }
    }

    // Quick Toast
    @JavascriptInterface
    fun showToast(message: String) {
        Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
    }

    // =========================================================================
    // INSTALLED APPS & SYSTEM SETTINGS UTILITIES
    // =========================================================================

    @JavascriptInterface
    fun getInstalledApps(): String {
        return try {
            val pm = context.packageManager
            val mainIntent = android.content.Intent(android.content.Intent.ACTION_MAIN, null).apply {
                addCategory(android.content.Intent.CATEGORY_LAUNCHER)
            }
            val resolveInfos = pm.queryIntentActivities(mainIntent, 0)
            val jsonArray = org.json.JSONArray()
            val seenPackages = HashSet<String>()

            // Sort alphabetically by app name
            val sortedList = resolveInfos.sortedBy { it.loadLabel(pm).toString().lowercase() }

            for (info in sortedList) {
                val pkg = info.activityInfo.packageName
                if (pkg != context.packageName && !seenPackages.contains(pkg)) {
                    seenPackages.add(pkg)
                    val label = info.loadLabel(pm).toString()
                    val obj = org.json.JSONObject().apply {
                        put("packageName", pkg)
                        put("label", label)
                    }
                    jsonArray.put(obj)
                }
            }
            jsonArray.toString()
        } catch (e: Exception) {
            "[]"
        }
    }

    @JavascriptInterface
    fun openAndroidSettings() {
        try {
            val intent = android.content.Intent(android.provider.Settings.ACTION_SETTINGS).apply {
                addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    // =========================================================================
    // INTELLIGENT PER-APP SCREEN TIME MONITORING & CONTROL CENTER APIS
    // =========================================================================

    @JavascriptInterface
    fun isMonitoringServiceRunning(): Boolean {
        return AppMonitorService.isRunning()
    }

    @JavascriptInterface
    fun startMonitoringService(): Boolean {
        return try {
            AppMonitorService.start(context)
            true
        } catch (e: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun stopMonitoringService(): Boolean {
        return try {
            AppMonitorService.stop(context)
            true
        } catch (e: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun getAppRules(): String {
        val service = AppMonitorService.getInstance()
        return service?.getRulesJson() ?: "[]"
    }

    @JavascriptInterface
    fun saveAppRule(ruleJson: String): Boolean {
        return try {
            val obj = org.json.JSONObject(ruleJson)
            val rule = AppMonitorService.Rule(
                packageName = obj.getString("packageName"),
                appName = obj.optString("appName", obj.getString("packageName")),
                isMonitored = obj.optBoolean("isMonitored", true),
                continuousLimitMinutes = obj.optInt("continuousLimitMinutes", 0),
                cumulativeLimitMinutes = obj.optInt("cumulativeLimitMinutes", 0),
                cooldownMinutes = obj.optInt("cooldownMinutes", 15),
                lockUntilMidnight = obj.optBoolean("lockUntilMidnight", false)
            )
            val service = AppMonitorService.getInstance()
            if (service != null) {
                service.saveRule(rule)
            } else {
                // If service isn't running yet, start it and save to prefs directly
                AppMonitorService.start(context)
                val prefs = context.getSharedPreferences("lifequest_app_monitor_prefs", Context.MODE_PRIVATE)
                val current = prefs.getString("app_rules_json", "[]") ?: "[]"
                val arr = org.json.JSONArray(current)
                var found = false
                val updatedArr = org.json.JSONArray()
                for (i in 0 until arr.length()) {
                    val item = arr.getJSONObject(i)
                    if (item.getString("packageName") == rule.packageName) {
                        updatedArr.put(obj)
                        found = true
                    } else {
                        updatedArr.put(item)
                    }
                }
                if (!found) {
                    updatedArr.put(obj)
                }
                prefs.edit().putString("app_rules_json", updatedArr.toString()).apply()
            }
            true
        } catch (e: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun deleteAppRule(packageName: String): Boolean {
        return try {
            val service = AppMonitorService.getInstance()
            if (service != null) {
                service.deleteRule(packageName)
            } else {
                val prefs = context.getSharedPreferences("lifequest_app_monitor_prefs", Context.MODE_PRIVATE)
                val current = prefs.getString("app_rules_json", "[]") ?: "[]"
                val arr = org.json.JSONArray(current)
                val updatedArr = org.json.JSONArray()
                for (i in 0 until arr.length()) {
                    val item = arr.getJSONObject(i)
                    if (item.getString("packageName") != packageName) {
                        updatedArr.put(item)
                    }
                }
                prefs.edit().putString("app_rules_json", updatedArr.toString()).apply()
            }
            true
        } catch (e: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun getAppUsageStats(): String {
        val service = AppMonitorService.getInstance()
        return service?.getUsageStatsJson() ?: "[]"
    }

    @JavascriptInterface
    fun getRestrictionHistory(): String {
        val service = AppMonitorService.getInstance()
        return service?.getHistoryJson() ?: "[]"
    }

    @JavascriptInterface
    fun unlockAppEmergency(packageName: String): Boolean {
        val service = AppMonitorService.getInstance()
        if (service != null) {
            service.grantEmergencyExtension(packageName)
            AppLockOverlay.hide()
            return true
        }
        return false
    }
}

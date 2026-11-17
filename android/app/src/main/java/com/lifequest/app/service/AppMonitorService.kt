package com.lifequest.app.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.SharedPreferences
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

/**
 * Native Android Background Screen-Time Monitoring & Automatic Application Blocker Service.
 *
 * Responsibilities:
 * 1. Tracks continuous and cumulative foreground usage per application.
 * 2. Checks customizable rules (continuous session limit, daily cumulative limit, cooldown).
 * 3. Enforces automatic locking via AppLockOverlay.
 * 4. Responds to screen on/off events so locked phones do not accumulate phantom screen time.
 * 5. Persists rules, live usage counters, and restriction history to SharedPreferences.
 */
class AppMonitorService : Service() {

    companion object {
        private const val TAG = "LifeQuestMonitor"
        const val CHANNEL_ID = "lifequest_monitor_channel"
        const val NOTIFICATION_ID = 2002
        private const val PREFS_NAME = "lifequest_app_monitor_prefs"
        private const val KEY_RULES = "app_rules_json"
        private const val KEY_USAGE_STATE = "app_usage_state_json"
        private const val KEY_HISTORY = "restriction_history_json"
        private const val KEY_USAGE_DAY = "last_recorded_day"

        private const val TICK_INTERVAL_MS = 1000L // Poll every 1 second
        private const val GRACE_PERIOD_MS = 15_000L // 15 seconds to switch back without resetting continuous timer

        private var instance: AppMonitorService? = null

        fun isRunning(): Boolean = instance != null

        fun start(context: Context) {
            try {
                val intent = Intent(context, AppMonitorService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } catch (e: Exception) {
                Log.e(TAG, "Failed to start AppMonitorService", e)
            }
        }

        fun stop(context: Context) {
            try {
                val intent = Intent(context, AppMonitorService::class.java)
                context.stopService(intent)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to stop AppMonitorService", e)
            }
        }

        fun getInstance(): AppMonitorService? = instance
    }

    // App Rule definition
    data class Rule(
        val packageName: String,
        val appName: String,
        val isMonitored: Boolean = true,
        val continuousLimitMinutes: Int = 0, // 0 = disabled
        val cumulativeLimitMinutes: Int = 0, // 0 = disabled
        val cooldownMinutes: Int = 15,       // cooldown period in minutes
        val lockUntilMidnight: Boolean = false
    )

    // Dynamic runtime state
    data class RuntimeUsage(
        var continuousSeconds: Long = 0,
        var cumulativeSecondsToday: Long = 0,
        var lastSeenForegroundMs: Long = 0,
        var isRestricted: Boolean = false,
        var restrictionReason: String = "",
        var restrictedUntilEpochMs: Long = 0,
        var emergencyExtensionUntilEpochMs: Long = 0
    )

    // History log entry
    data class RestrictionLog(
        val id: String,
        val packageName: String,
        val appName: String,
        val reason: String,
        val timestamp: Long,
        val sessionMins: Long,
        val totalMins: Long
    )

    private val rulesMap = HashMap<String, Rule>()
    private val usageMap = HashMap<String, RuntimeUsage>()
    private val historyList = ArrayList<RestrictionLog>()

    private var currentForegroundPackage: String? = null
    private var tickCount: Long = 0L

    private val handler = Handler(Looper.getMainLooper())
    private lateinit var usageStatsManager: UsageStatsManager
    private lateinit var powerManager: android.os.PowerManager
    private lateinit var prefs: SharedPreferences

    // BroadcastReceiver for screen on/off
    private val screenReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            when (intent?.action) {
                Intent.ACTION_SCREEN_OFF -> {
                    currentForegroundPackage = null
                    AppLockOverlay.hide()
                    saveUsageState()
                }
            }
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
        prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        usageStatsManager = getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
        powerManager = getSystemService(Context.POWER_SERVICE) as android.os.PowerManager

        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildForegroundNotification())

        // Register screen receivers
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_SCREEN_OFF)
            addAction(Intent.ACTION_SCREEN_ON)
            addAction(Intent.ACTION_USER_PRESENT)
        }
        registerReceiver(screenReceiver, filter)

        loadRules()
        loadHistory()
        loadUsageState()
        checkMidnightReset()

        // Start 1-second monitoring loop
        handler.post(monitorRunnable)
        Log.i(TAG, "AppMonitorService started successfully")
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        return START_STICKY
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "LifeQuest Distraction Monitor",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Monitors per-app screen time and enforces digital discipline limits"
                setShowBadge(false)
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(channel)
        }
    }

    private fun buildForegroundNotification(): Notification {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName) ?: Intent().apply {
            setClassName(this@AppMonitorService, "com.lifequest.app.MainActivity")
        }
        val pendingIntent = PendingIntent.getActivity(
            this, 0, launchIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("LifeQuest Intentionality Shield")
            .setContentText("Digital discipline & per-app screen time active")
            .setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()
    }

    // Main 1-second monitoring loop
    private val monitorRunnable = object : Runnable {
        override fun run() {
            try {
                if (powerManager.isInteractive && UsageTracker.hasUsagePermission(this@AppMonitorService)) {
                    tickUsage()
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error during monitor tick", e)
            }
            handler.postDelayed(this, TICK_INTERVAL_MS)
        }
    }

    private fun tickUsage() {
        checkMidnightReset()
        tickCount++

        val now = System.currentTimeMillis()

        // Synchronize daily cumulative seconds with OS UsageStatsManager periodically and check daily limits
        if (tickCount % 3 == 0L) {
            for ((pkg, rule) in rulesMap) {
                val sysSecs = UsageTracker.getPackageUsageSecondsToday(this, pkg)
                val usage = usageMap.getOrPut(pkg) { RuntimeUsage() }
                if (sysSecs > usage.cumulativeSecondsToday) {
                    usage.cumulativeSecondsToday = sysSecs
                }
                if (rule.isMonitored && rule.cumulativeLimitMinutes > 0) {
                    val cumulativeMins = usage.cumulativeSecondsToday / 60
                    if (cumulativeMins >= rule.cumulativeLimitMinutes && !usage.isRestricted) {
                        // Do not re-restrict while active emergency extension is in effect
                        if (now >= usage.emergencyExtensionUntilEpochMs) {
                            val reason = "Daily cumulative limit exhausted (${rule.cumulativeLimitMinutes} min limit)"
                            triggerAppRestriction(pkg, rule, usage, reason, now)
                        }
                    }
                }
            }
        }

        // 1. Process restriction cooldown expirations
        for ((pkg, usage) in usageMap) {
            if (usage.isRestricted && usage.restrictedUntilEpochMs > 0 && now >= usage.restrictedUntilEpochMs) {
                usage.isRestricted = false
                usage.continuousSeconds = 0
                usage.restrictionReason = ""
                Log.d(TAG, "Restriction cooldown expired for $pkg")
                if (AppLockOverlay.getShowingPackage() == pkg) {
                    AppLockOverlay.hide()
                }
                saveUsageState()
            }
        }

        val fgPkg = detectForegroundPackage(now)

        if (fgPkg == null) {
            return
        }

        // 2. Check if the newly entered app is currently restricted
        val rule = rulesMap[fgPkg]
        val usage = usageMap.getOrPut(fgPkg) { RuntimeUsage() }

        if (usage.isRestricted) {
            // Immediately lock app if overlay is not already showing for this package
            if (AppLockOverlay.getShowingPackage() != fgPkg) {
                AppLockOverlay.show(
                    context = this,
                    packageName = fgPkg,
                    appName = rule?.appName ?: fgPkg,
                    reason = usage.restrictionReason,
                    sessionMins = usage.continuousSeconds / 60,
                    todayMins = usage.cumulativeSecondsToday / 60,
                    restrictedUntilEpochMs = usage.restrictedUntilEpochMs,
                    onEmergencyUnlockGranted = { p -> grantEmergencyExtension(p) }
                )
            }
            currentForegroundPackage = fgPkg
            return
        }

        // If user is currently inside LifeQuest itself, hide lock overlay
        if (fgPkg == packageName) {
            currentForegroundPackage = fgPkg
            if (AppLockOverlay.isShowing()) {
                AppLockOverlay.hide()
            }
            return
        }

        // If user switched to an unrestricted app while an overlay was showing:
        if (AppLockOverlay.isShowing() && AppLockOverlay.getShowingPackage() != fgPkg) {
            AppLockOverlay.hide()
        }

        // 3. Handle app switching for continuous timer tracking
        if (fgPkg != currentForegroundPackage) {
            val prevPkg = currentForegroundPackage
            if (prevPkg != null && prevPkg != packageName) {
                val prevUsage = usageMap[prevPkg]
                if (prevUsage != null) {
                    if (now - prevUsage.lastSeenForegroundMs > GRACE_PERIOD_MS) {
                        prevUsage.continuousSeconds = 0
                    }
                }
            }
            currentForegroundPackage = fgPkg
        }

        usage.lastSeenForegroundMs = now

        // 4. If monitored, accumulate continuous and cumulative seconds
        if (rule != null && rule.isMonitored) {
            usage.continuousSeconds += 1
            usage.cumulativeSecondsToday += 1

            val continuousMins = usage.continuousSeconds / 60
            val cumulativeMins = usage.cumulativeSecondsToday / 60

            // Check continuous session limit
            if (rule.continuousLimitMinutes > 0 && continuousMins >= rule.continuousLimitMinutes) {
                val reason = "Continuous session limit reached (${rule.continuousLimitMinutes} min limit)"
                triggerAppRestriction(fgPkg, rule, usage, reason, now)
                return
            }

            // Check cumulative daily limit
            if (rule.cumulativeLimitMinutes > 0 && cumulativeMins >= rule.cumulativeLimitMinutes) {
                val reason = "Daily cumulative limit exhausted (${rule.cumulativeLimitMinutes} min limit)"
                triggerAppRestriction(fgPkg, rule, usage, reason, now)
                return
            }
        } else {
            usage.continuousSeconds += 1
            usage.cumulativeSecondsToday += 1
        }

        // Periodically persist state
        if (tickCount % 10 == 0L) {
            saveUsageState()
        }
    }

    private fun detectForegroundPackage(now: Long): String? {
        if (!UsageTracker.hasUsagePermission(this)) return null

        // Strategy 1: Accurate event stream resolution across 60 seconds
        try {
            val events = usageStatsManager.queryEvents(now - 60_000, now)
            val event = UsageEvents.Event()
            var detectedPkg: String? = null
            var latestTimestamp = 0L

            while (events.hasNextEvent()) {
                events.getNextEvent(event)
                val type = event.eventType
                if (type == UsageEvents.Event.ACTIVITY_RESUMED ||
                    type == UsageEvents.Event.MOVE_TO_FOREGROUND) {
                    if (event.timeStamp >= latestTimestamp) {
                        detectedPkg = event.packageName
                        latestTimestamp = event.timeStamp
                    }
                }
            }

            if (detectedPkg != null) {
                return detectedPkg
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error querying UsageEvents", e)
        }

        // Strategy 2: If no recent resume events within last 60s, retain current foreground app
        if (currentForegroundPackage != null) {
            return currentForegroundPackage
        }

        // Strategy 3: Initial fallback on cold start
        try {
            val stats = usageStatsManager.queryUsageStats(
                UsageStatsManager.INTERVAL_BEST,
                now - 60_000,
                now
            )
            val top = stats?.maxByOrNull { it.lastTimeUsed }
            if (top != null) {
                return top.packageName
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error in queryUsageStats fallback", e)
        }

        return null
    }

    private fun triggerAppRestriction(
        pkg: String,
        rule: Rule,
        usage: RuntimeUsage,
        reason: String,
        now: Long
    ) {
        val cooldownMs = if (rule.lockUntilMidnight) {
            getMidnightEpochMs()
        } else {
            now + (rule.cooldownMinutes.coerceAtLeast(5) * 60 * 1000L)
        }

        usage.isRestricted = true
        usage.restrictionReason = reason
        usage.restrictedUntilEpochMs = cooldownMs

        // Record to History Log
        val log = RestrictionLog(
            id = "rest-${System.currentTimeMillis()}",
            packageName = pkg,
            appName = rule.appName,
            reason = reason,
            timestamp = now,
            sessionMins = usage.continuousSeconds / 60,
            totalMins = usage.cumulativeSecondsToday / 60
        )
        historyList.add(0, log)
        if (historyList.size > 50) historyList.removeAt(historyList.lastIndex)
        saveHistory()
        saveUsageState()

        Log.w(TAG, "Application $pkg restricted! Reason: $reason. Locked until $cooldownMs")

        // Trigger Fullscreen Minimalist Lock Overlay
        AppLockOverlay.show(
            context = this,
            packageName = pkg,
            appName = rule.appName,
            reason = reason,
            sessionMins = usage.continuousSeconds / 60,
            todayMins = usage.cumulativeSecondsToday / 60,
            restrictedUntilEpochMs = cooldownMs,
            onEmergencyUnlockGranted = { p -> grantEmergencyExtension(p) }
        )
    }

    fun grantEmergencyExtension(packageName: String) {
        val usage = usageMap[packageName] ?: return
        val now = System.currentTimeMillis()
        usage.isRestricted = false
        usage.continuousSeconds = 0 // Reset continuous session
        usage.restrictionReason = ""
        usage.restrictedUntilEpochMs = 0
        usage.emergencyExtensionUntilEpochMs = now + 5 * 60 * 1000L // 5-minute grace period
        saveUsageState()
        Log.i(TAG, "Emergency extension granted for $packageName until ${usage.emergencyExtensionUntilEpochMs}")
    }

    private fun getMidnightEpochMs(): Long {
        val c = Calendar.getInstance().apply {
            add(Calendar.DAY_OF_YEAR, 1)
            set(Calendar.HOUR_OF_DAY, 0)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        return c.timeInMillis
    }

    private fun checkMidnightReset() {
        val todayDay = Calendar.getInstance().get(Calendar.DAY_OF_YEAR)
        val savedDay = prefs.getInt(KEY_USAGE_DAY, -1)

        if (savedDay != todayDay) {
            Log.i(TAG, "Midnight passed. Resetting cumulative counters for all apps.")
            for ((_, usage) in usageMap) {
                usage.cumulativeSecondsToday = 0
                usage.continuousSeconds = 0
                if (usage.restrictedUntilEpochMs <= System.currentTimeMillis()) {
                    usage.isRestricted = false
                    usage.restrictionReason = ""
                }
            }
            prefs.edit().putInt(KEY_USAGE_DAY, todayDay).apply()
            saveUsageState()
        }
    }

    // =========================================================================
    // BRIDGE / PUBLIC APIS FOR SETTINGS & CONTROL CENTER
    // =========================================================================

    fun getRule(packageName: String): Rule? = rulesMap[packageName]

    fun getUsage(packageName: String): RuntimeUsage = usageMap.getOrPut(packageName) { RuntimeUsage() }

    fun triggerRestriction(pkg: String, reason: String) {
        val rule = rulesMap[pkg] ?: Rule(packageName = pkg, appName = pkg, isMonitored = true)
        val usage = usageMap.getOrPut(pkg) { RuntimeUsage() }
        triggerAppRestriction(pkg, rule, usage, reason, System.currentTimeMillis())
    }

    fun saveRule(rule: Rule) {
        rulesMap[rule.packageName] = rule
        saveRulesToPrefs()
        // Ensure usage map has an entry seeded with system stats
        val usage = usageMap.getOrPut(rule.packageName) { RuntimeUsage() }
        val sysSecs = UsageTracker.getPackageUsageSecondsToday(this, rule.packageName)
        if (sysSecs > usage.cumulativeSecondsToday) {
            usage.cumulativeSecondsToday = sysSecs
        }
        saveUsageState()
    }

    fun deleteRule(packageName: String) {
        rulesMap.remove(packageName)
        saveRulesToPrefs()
    }

    fun getRulesJson(): String {
        val array = JSONArray()
        for ((_, r) in rulesMap) {
            val obj = JSONObject().apply {
                put("packageName", r.packageName)
                put("appName", r.appName)
                put("isMonitored", r.isMonitored)
                put("continuousLimitMinutes", r.continuousLimitMinutes)
                put("cumulativeLimitMinutes", r.cumulativeLimitMinutes)
                put("cooldownMinutes", r.cooldownMinutes)
                put("lockUntilMidnight", r.lockUntilMidnight)
            }
            array.put(obj)
        }
        return array.toString()
    }

    fun getUsageStatsJson(): String {
        val array = JSONArray()
        val allPackages = HashSet<String>()
        allPackages.addAll(rulesMap.keys)
        allPackages.addAll(usageMap.keys)

        for (pkg in allPackages) {
            val rule = rulesMap[pkg]
            val usage = usageMap[pkg] ?: RuntimeUsage()
            // Make sure system daily total is accounted for
            val sysSecs = UsageTracker.getPackageUsageSecondsToday(this, pkg)
            val effectiveTodaySecs = maxOf(usage.cumulativeSecondsToday, sysSecs)

            val obj = JSONObject().apply {
                put("packageName", pkg)
                put("appName", rule?.appName ?: pkg)
                put("isMonitored", rule?.isMonitored ?: false)
                put("continuousUsageSeconds", usage.continuousSeconds)
                put("cumulativeUsageSecondsToday", effectiveTodaySecs)
                put("continuousUsageMinutes", usage.continuousSeconds / 60)
                put("cumulativeUsageMinutesToday", effectiveTodaySecs / 60)
                put("isRestricted", usage.isRestricted)
                put("restrictionReason", usage.restrictionReason)
                put("restrictedUntilEpochMs", usage.restrictedUntilEpochMs)
                put("continuousLimitMinutes", rule?.continuousLimitMinutes ?: 0)
                put("cumulativeLimitMinutes", rule?.cumulativeLimitMinutes ?: 0)
                put("cooldownMinutes", rule?.cooldownMinutes ?: 15)
            }
            array.put(obj)
        }
        return array.toString()
    }

    fun getHistoryJson(): String {
        val array = JSONArray()
        for (h in historyList) {
            val obj = JSONObject().apply {
                put("id", h.id)
                put("packageName", h.packageName)
                put("appName", h.appName)
                put("reason", h.reason)
                put("timestamp", h.timestamp)
                put("sessionMins", h.sessionMins)
                put("totalMins", h.totalMins)
            }
            array.put(obj)
        }
        return array.toString()
    }

    private fun saveRulesToPrefs() {
        val json = getRulesJson()
        prefs.edit().putString(KEY_RULES, json).apply()
    }

    private fun loadRules() {
        val raw = prefs.getString(KEY_RULES, null) ?: return
        try {
            val array = JSONArray(raw)
            for (i in 0 until array.length()) {
                val o = array.getJSONObject(i)
                val rule = Rule(
                    packageName = o.getString("packageName"),
                    appName = o.optString("appName", o.getString("packageName")),
                    isMonitored = o.optBoolean("isMonitored", true),
                    continuousLimitMinutes = o.optInt("continuousLimitMinutes", 0),
                    cumulativeLimitMinutes = o.optInt("cumulativeLimitMinutes", 0),
                    cooldownMinutes = o.optInt("cooldownMinutes", 15),
                    lockUntilMidnight = o.optBoolean("lockUntilMidnight", false)
                )
                rulesMap[rule.packageName] = rule
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to parse saved rules", e)
        }
    }

    private fun saveUsageState() {
        try {
            val array = JSONArray()
            for ((pkg, u) in usageMap) {
                val obj = JSONObject().apply {
                    put("packageName", pkg)
                    put("continuousSeconds", u.continuousSeconds)
                    put("cumulativeSecondsToday", u.cumulativeSecondsToday)
                    put("lastSeenForegroundMs", u.lastSeenForegroundMs)
                    put("isRestricted", u.isRestricted)
                    put("restrictionReason", u.restrictionReason)
                    put("restrictedUntilEpochMs", u.restrictedUntilEpochMs)
                    put("emergencyExtensionUntilEpochMs", u.emergencyExtensionUntilEpochMs)
                }
                array.put(obj)
            }
            prefs.edit().putString(KEY_USAGE_STATE, array.toString()).apply()
        } catch (e: Exception) {
            Log.e(TAG, "Failed to save usage state", e)
        }
    }

    private fun loadUsageState() {
        val raw = prefs.getString(KEY_USAGE_STATE, null) ?: return
        try {
            val array = JSONArray(raw)
            for (i in 0 until array.length()) {
                val o = array.getJSONObject(i)
                val pkg = o.getString("packageName")
                val usage = RuntimeUsage(
                    continuousSeconds = o.optLong("continuousSeconds", 0),
                    cumulativeSecondsToday = o.optLong("cumulativeSecondsToday", 0),
                    lastSeenForegroundMs = o.optLong("lastSeenForegroundMs", 0),
                    isRestricted = o.optBoolean("isRestricted", false),
                    restrictionReason = o.optString("restrictionReason", ""),
                    restrictedUntilEpochMs = o.optLong("restrictedUntilEpochMs", 0),
                    emergencyExtensionUntilEpochMs = o.optLong("emergencyExtensionUntilEpochMs", 0)
                )
                usageMap[pkg] = usage
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to load usage state", e)
        }
    }

    private fun saveHistory() {
        val json = getHistoryJson()
        prefs.edit().putString(KEY_HISTORY, json).apply()
    }

    private fun loadHistory() {
        val raw = prefs.getString(KEY_HISTORY, null) ?: return
        try {
            val array = JSONArray(raw)
            historyList.clear()
            for (i in 0 until array.length()) {
                val o = array.getJSONObject(i)
                historyList.add(
                    RestrictionLog(
                        id = o.getString("id"),
                        packageName = o.getString("packageName"),
                        appName = o.getString("appName"),
                        reason = o.getString("reason"),
                        timestamp = o.getLong("timestamp"),
                        sessionMins = o.getLong("sessionMins"),
                        totalMins = o.getLong("totalMins")
                    )
                )
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to parse saved history", e)
        }
    }

    override fun onDestroy() {
        try {
            unregisterReceiver(screenReceiver)
        } catch (e: Exception) {
            // Ignored
        }
        handler.removeCallbacks(monitorRunnable)
        AppLockOverlay.hide()
        saveUsageState()
        instance = null
        super.onDestroy()
    }
}

package com.lifequest.app.service

import android.animation.ValueAnimator
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.CountDownTimer
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Extremely Minimalist, Unattractive Application Restriction Overlay.
 *
 * Implements the user's strict requirement:
 * - Plain typography, monochrome matte black palette.
 * - No gamification, no colorful wallpapers, no celebratory badges.
 * - Explains clearly why the app is blocked, remaining cooldown, and intentional exit.
 */
object AppLockOverlay {

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private var currentPackage: String? = null
    private var countDownTimer: CountDownTimer? = null
    private var breathingTimer: CountDownTimer? = null
    private val mainHandler = Handler(Looper.getMainLooper())

    fun isShowing(): Boolean = overlayView != null

    fun getShowingPackage(): String? = currentPackage

    private fun removeOverlayInternal() {
        countDownTimer?.cancel()
        countDownTimer = null
        breathingTimer?.cancel()
        breathingTimer = null

        if (overlayView != null && windowManager != null) {
            try {
                windowManager?.removeView(overlayView)
                android.util.Log.i("AppLockOverlay", "removeOverlayInternal completed for $currentPackage")
            } catch (e: Exception) {
                android.util.Log.e("AppLockOverlay", "removeOverlayInternal failed", e)
            }
            overlayView = null
            currentPackage = null
        }
    }

    fun hide() {
        android.util.Log.d("AppLockOverlay", "hide() called for currentPackage=$currentPackage, hasOverlayView=${overlayView != null}")
        if (Looper.myLooper() == Looper.getMainLooper()) {
            removeOverlayInternal()
        } else {
            mainHandler.post { removeOverlayInternal() }
        }
    }

    fun show(
        context: Context,
        packageName: String,
        appName: String,
        reason: String,
        sessionMins: Long,
        todayMins: Long,
        restrictedUntilEpochMs: Long,
        onEmergencyUnlockGranted: ((String) -> Unit)? = null
    ) {
        val showAction = Runnable {
            if (overlayView != null && currentPackage == packageName) {
                // Already displaying lock for this app
                return@Runnable
            }

            // Remove previous overlay synchronously
            removeOverlayInternal()

            if (!ImpulseOverlayService.hasOverlayPermission(context)) {
                // If overlay permission not granted, redirect to home launcher
                android.util.Log.w("AppLockOverlay", "show(): missing overlay permission! Redirecting home.")
                navigateToHome(context)
                return@Runnable
            }

            currentPackage = packageName
            windowManager = context.getSystemService(Context.WINDOW_SERVICE) as WindowManager

            val wmParams = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                else
                    @Suppress("DEPRECATION")
                    WindowManager.LayoutParams.TYPE_PHONE,
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                        WindowManager.LayoutParams.FLAG_DIM_BEHIND or
                        WindowManager.LayoutParams.FLAG_FULLSCREEN,
                PixelFormat.TRANSLUCENT
            ).apply {
                dimAmount = 0.98f
                gravity = Gravity.CENTER
            }

            // Pure matte black minimalist container (#09090B)
            val root = object : LinearLayout(context) {
                override fun dispatchKeyEvent(event: android.view.KeyEvent): Boolean {
                    if (event.keyCode == android.view.KeyEvent.KEYCODE_BACK && event.action == android.view.KeyEvent.ACTION_UP) {
                        hide()
                        navigateToHome(context)
                        return true
                    }
                    return super.dispatchKeyEvent(event)
                }
            }.apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                setBackgroundColor(Color.parseColor("#09090B"))
                setPadding(48, 64, 48, 64)
                isFocusableInTouchMode = true
                requestFocus()
            }

            // Minimalist Frame
            val container = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER_HORIZONTAL
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
            }

            // Header Tag: Plain monospace text
            val tag = TextView(context).apply {
                text = "LIFEQUEST • INTENTIONALITY SHIELD"
                setTextColor(Color.parseColor("#71717A"))
                textSize = 10f
                typeface = Typeface.MONOSPACE
                letterSpacing = 0.15f
                gravity = Gravity.CENTER
                setPadding(0, 0, 0, 24)
            }
            container.addView(tag)

            // Title: Bold, plain typography
            val title = TextView(context).apply {
                text = "APPLICATION RESTRICTED"
                setTextColor(Color.parseColor("#F4F4F5"))
                textSize = 20f
                typeface = Typeface.DEFAULT_BOLD
                letterSpacing = 0.08f
                gravity = Gravity.CENTER
                setPadding(0, 0, 0, 8)
            }
            container.addView(title)

            // App Name Target
            val appTitle = TextView(context).apply {
                text = appName.uppercase()
                setTextColor(Color.parseColor("#E4E4E7"))
                textSize = 16f
                typeface = Typeface.MONOSPACE
                gravity = Gravity.CENTER
                setPadding(0, 0, 0, 24)
            }
            container.addView(appTitle)

            // Subtle divider line
            val divider = View(context).apply {
                setBackgroundColor(Color.parseColor("#27272A"))
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    2
                ).apply {
                    setMargins(0, 0, 0, 24)
                }
            }
            container.addView(divider)

            // Clear explanation of why the app was restricted
            val reasonText = TextView(context).apply {
                text = reason
                setTextColor(Color.parseColor("#A1A1AA"))
                textSize = 13f
                gravity = Gravity.CENTER
                lineHeight = (textSize * 1.5).toInt()
                setPadding(0, 0, 0, 16)
            }
            container.addView(reasonText)

            // Usage breakdown summary
            val statsText = TextView(context).apply {
                text = "Current Session: ${sessionMins}m  •  Total Today: ${todayMins}m"
                setTextColor(Color.parseColor("#71717A"))
                textSize = 12f
                typeface = Typeface.MONOSPACE
                gravity = Gravity.CENTER
                setPadding(0, 0, 0, 32)
            }
            container.addView(statsText)

            // Cooldown Timer Display
            val cooldownText = TextView(context).apply {
                textSize = 14f
                typeface = Typeface.MONOSPACE
                setTextColor(Color.parseColor("#D4D4D8"))
                gravity = Gravity.CENTER
                setPadding(0, 0, 0, 40)
            }
            container.addView(cooldownText)

            fun formatRemaining(ms: Long): String {
                if (ms <= 0) return "Cooldown expired"
                val totalSecs = ms / 1000
                val hours = totalSecs / 3600
                val mins = (totalSecs % 3600) / 60
                val secs = totalSecs % 60
                return if (hours > 0) {
                    String.format("Restricted for %02d:%02d:%02d", hours, mins, secs)
                } else {
                    String.format("Restricted for %02d:%02d", mins, secs)
                }
            }

            val remainingMs = restrictedUntilEpochMs - System.currentTimeMillis()
            if (remainingMs > 0) {
                cooldownText.text = formatRemaining(remainingMs)
                countDownTimer?.cancel()
                countDownTimer = object : CountDownTimer(remainingMs, 1000) {
                    override fun onTick(millisUntilFinished: Long) {
                        cooldownText.text = formatRemaining(millisUntilFinished)
                    }

                    override fun onFinish() {
                        cooldownText.text = "Cooldown completed. Restriction lifted."
                        mainHandler.postDelayed({ hide() }, 1500)
                    }
                }.start()
            } else {
                cooldownText.text = "Restriction active until midnight reset."
            }

            // PRIMARY BUTTON: Return to Minimalist Home Screen
            val homeBtn = Button(context).apply {
                text = "RETURN TO HOME SCREEN"
                setTextColor(Color.parseColor("#09090B"))
                textSize = 13f
                typeface = Typeface.DEFAULT_BOLD
                val bg = GradientDrawable().apply {
                    setColor(Color.parseColor("#FAFAFA"))
                    cornerRadius = 16f
                }
                background = bg
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    130
                ).apply {
                    setMargins(0, 0, 0, 16)
                }
                setOnClickListener {
                    hide()
                    navigateToHome(context)
                }
            }
            container.addView(homeBtn)

            // SECONDARY ACTION: Mindful 60s Breathing Pause (Friction to prevent instant bypass)
            val breathingBtn = Button(context).apply {
                text = "EMERGENCY UNLOCK (REQUIRES 60s REFLECTION)"
                setTextColor(Color.parseColor("#71717A"))
                textSize = 11f
                typeface = Typeface.MONOSPACE
                val bg = GradientDrawable().apply {
                    setColor(Color.parseColor("#18181B"))
                    setStroke(2, Color.parseColor("#27272A"))
                    cornerRadius = 16f
                }
                background = bg
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    120
                )
                setOnClickListener {
                    isEnabled = false
                    startMindfulReflection(
                        context = context,
                        button = this,
                        cooldownView = cooldownText,
                        packageName = packageName,
                        onSuccess = {
                            hide()
                            onEmergencyUnlockGranted?.invoke(packageName)
                        }
                    )
                }
            }
            container.addView(breathingBtn)

            root.addView(container)
            overlayView = root

            try {
                windowManager?.addView(root, wmParams)
                android.util.Log.i("AppLockOverlay", "windowManager.addView succeeded for $packageName")
            } catch (e: Exception) {
                android.util.Log.e("AppLockOverlay", "windowManager.addView failed for $packageName", e)
            }
        }

        if (Looper.myLooper() == Looper.getMainLooper()) {
            showAction.run()
        } else {
            mainHandler.post(showAction)
        }
    }

    private fun startMindfulReflection(
        context: Context,
        button: Button,
        cooldownView: TextView,
        packageName: String,
        onSuccess: () -> Unit
    ) {
        val phases = listOf("INHALE (4s)", "HOLD (4s)", "EXHALE (4s)", "PAUSE (4s)")
        var phaseIdx = 0

        breathingTimer?.cancel()
        breathingTimer = object : CountDownTimer(60_000, 1000) {
            var counter = 0
            override fun onTick(millisUntilFinished: Long) {
                val secs = millisUntilFinished / 1000
                counter++
                if (counter >= 4) {
                    counter = 0
                    phaseIdx = (phaseIdx + 1) % phases.size
                }
                button.text = "BREATHE & REFLECT (${secs}s) • ${phases[phaseIdx]}"
                cooldownView.text = "Mindful reflection in progress... ${secs}s"
            }

            override fun onFinish() {
                button.text = "5-MINUTE EMERGENCY EXTENSION GRANTED"
                button.setTextColor(Color.WHITE)
                mainHandler.postDelayed({
                    onSuccess()
                }, 1000)
            }
        }.start()
    }

    private fun navigateToHome(context: Context) {
        try {
            val homeIntent = Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_HOME)
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED
            }
            context.startActivity(homeIntent)
        } catch (e: Exception) {
            val mainIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
            if (mainIntent != null) {
                mainIntent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
                context.startActivity(mainIntent)
            }
        }
    }
}


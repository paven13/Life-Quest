package com.lifequest.app.service

import android.animation.ValueAnimator
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.CountDownTimer
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import androidx.core.app.NotificationCompat

class ImpulseOverlayService : Service() {

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private var countDownTimer: CountDownTimer? = null

    companion object {
        const val CHANNEL_ID = "lifequest_interceptor_channel"
        const val NOTIFICATION_ID = 1001

        fun hasOverlayPermission(context: Context): Boolean {
            return Settings.canDrawOverlays(context)
        }

        fun openOverlaySettings(context: Context) {
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:${context.packageName}")
            ).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            context.startActivity(intent)
        }

        fun startOverlay(context: Context, seconds: Int = 120) {
            if (!hasOverlayPermission(context)) {
                openOverlaySettings(context)
                return
            }
            val intent = Intent(context, ImpulseOverlayService::class.java).apply {
                putExtra("duration_seconds", seconds)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun stopOverlay(context: Context) {
            val intent = Intent(context, ImpulseOverlayService::class.java)
            context.stopService(intent)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
        startForeground(NOTIFICATION_ID, buildForegroundNotification())
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val durationSeconds = intent?.getIntExtra("duration_seconds", 120) ?: 120
        showFloatingOverlay(durationSeconds)
        return START_NOT_STICKY
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "LifeQuest Impulse Interceptor",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Shows floating pause and breathing screen during distraction spikes"
            }
            val manager = getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(channel)
        }
    }

    private fun buildForegroundNotification(): Notification {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName) ?: Intent().apply {
            setClassName(this@ImpulseOverlayService, "com.lifequest.app.MainActivity")
        }
        val pendingIntent = PendingIntent.getActivity(
            this, 0, launchIntent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("🛡️ LifeQuest Interceptor Active")
            .setContentText("Focus sprint protection & 2-min box breathing")
            .setSmallIcon(android.R.drawable.ic_dialog_alert)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .build()
    }

    private fun showFloatingOverlay(durationSeconds: Int) {
        if (overlayView != null) return // already active

        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager

        val wmParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            else
                @Suppress("DEPRECATION")
                WindowManager.LayoutParams.TYPE_PHONE,
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                    WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                    WindowManager.LayoutParams.FLAG_DIM_BEHIND,
            PixelFormat.TRANSLUCENT
        ).apply {
            dimAmount = 0.82f
            gravity = Gravity.CENTER
        }

        // Root container with dark backdrop
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor("#F009090B")) // 94% pitch black titanium
            setPadding(40, 60, 40, 60)
        }

        // Inner Card Container
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            val cardBg = GradientDrawable().apply {
                setColor(Color.parseColor("#121215")) // titanium surface
                setStroke(2, Color.parseColor("#27272A")) // hairline zinc border
                cornerRadius = 32f
            }
            background = cardBg
            setPadding(50, 50, 50, 50)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(20, 20, 20, 20)
            }
        }

        // Badge: IMPULSE INTERCEPTOR
        val badge = TextView(this).apply {
            text = "LIFEQUEST • IMPULSE INTERCEPTOR"
            setTextColor(Color.parseColor("#A1A1AA"))
            textSize = 11f
            typeface = Typeface.MONOSPACE
            gravity = Gravity.CENTER
        }
        card.addView(badge)

        // Main Title
        val title = TextView(this).apply {
            text = "PAUSE & BREATHE"
            setTextColor(Color.WHITE)
            textSize = 22f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setPadding(0, 16, 0, 8)
        }
        card.addView(title)

        // Subtitle / Prompt
        val subtitle = TextView(this).apply {
            text = "Is opening Instagram worth losing today's Hunter streak?"
            setTextColor(Color.parseColor("#71717A"))
            textSize = 13f
            gravity = Gravity.CENTER
            setPadding(0, 0, 0, 30)
        }
        card.addView(subtitle)

        // Box Breathing Visual Circle / Box
        val breathingCircle = TextView(this).apply {
            text = "INHALE\n4s"
            setTextColor(Color.parseColor("#10B981")) // Emerald
            textSize = 18f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            val circleBg = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#09090B"))
                setStroke(2, Color.parseColor("#10B981"))
            }
            background = circleBg
            layoutParams = LinearLayout.LayoutParams(260, 260).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                setMargins(0, 10, 0, 20)
            }
        }
        card.addView(breathingCircle)

        // Remaining Timer Label
        val timerLabel = TextView(this).apply {
            text = "Remaining: ${durationSeconds}s"
            setTextColor(Color.parseColor("#F59E0B"))
            textSize = 14f
            typeface = Typeface.MONOSPACE
            gravity = Gravity.CENTER
            setPadding(0, 10, 0, 24)
        }
        card.addView(timerLabel)

        // Button 1: Return to Quest
        val resumeBtn = Button(this).apply {
            text = "RETURN TO QUEST (CLOSE IG)"
            setTextColor(Color.parseColor("#09090B"))
            textSize = 13f
            typeface = Typeface.DEFAULT_BOLD
            val btnBg = GradientDrawable().apply {
                setColor(Color.WHITE)
                cornerRadius = 20f
            }
            background = btnBg
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                130
            ).apply {
                setMargins(0, 10, 0, 16)
            }
            setOnClickListener {
                stopOverlayAndOpenApp()
            }
        }
        card.addView(resumeBtn)

        // Button 2: Conscious Choice 5 Min
        val consciousBtn = Button(this).apply {
            text = "I Consciously Choose 5m IG"
            setTextColor(Color.parseColor("#A1A1AA"))
            textSize = 12f
            val btnBg = GradientDrawable().apply {
                setColor(Color.parseColor("#18181B"))
                setStroke(2, Color.parseColor("#27272A"))
                cornerRadius = 20f
            }
            background = btnBg
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                120
            )
            setOnClickListener {
                dismissOverlay()
            }
        }
        card.addView(consciousBtn)

        root.addView(card)
        overlayView = root

        windowManager?.addView(root, wmParams)

        // Start 2-Minute Box Breathing Cycle Animation & Countdown
        startBreathingCycle(breathingCircle, timerLabel, durationSeconds)
    }

    private fun startBreathingCycle(circle: TextView, timerText: TextView, totalSeconds: Int) {
        val phases = listOf("INHALE\n4s", "HOLD\n4s", "EXHALE\n4s", "HOLD\n4s")
        var currentPhaseIndex = 0

        countDownTimer = object : CountDownTimer((totalSeconds * 1000).toLong(), 1000) {
            var phaseCounter = 0

            override fun onTick(millisUntilFinished: Long) {
                val secRemaining = millisUntilFinished / 1000
                timerText.text = "Remaining: ${secRemaining}s"

                phaseCounter++
                if (phaseCounter >= 4) {
                    phaseCounter = 0
                    currentPhaseIndex = (currentPhaseIndex + 1) % phases.size
                    circle.text = phases[currentPhaseIndex]

                    val color = when (currentPhaseIndex) {
                        0 -> Color.parseColor("#10B981") // Emerald (Inhale)
                        1 -> Color.parseColor("#F59E0B") // Amber (Hold)
                        2 -> Color.parseColor("#FAFAFA") // White (Exhale)
                        else -> Color.parseColor("#71717A") // Zinc (Pause)
                    }
                    (circle.background as? GradientDrawable)?.setStroke(4, color)
                    circle.setTextColor(color)
                }
            }

            override fun onFinish() {
                timerText.text = "Protocol Completed! Level Up Mindset!"
            }
        }.start()
    }

    private fun stopOverlayAndOpenApp() {
        dismissOverlay()
        val appIntent = packageManager.getLaunchIntentForPackage(packageName) ?: Intent().apply {
            setClassName(this@ImpulseOverlayService, "com.lifequest.app.MainActivity")
        }
        appIntent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        startActivity(appIntent)
    }

    private fun dismissOverlay() {
        countDownTimer?.cancel()
        countDownTimer = null
        if (overlayView != null && windowManager != null) {
            try {
                windowManager?.removeView(overlayView)
            } catch (e: Exception) {
                e.printStackTrace()
            }
            overlayView = null
        }
        stopSelf()
    }

    override fun onDestroy() {
        dismissOverlay()
        super.onDestroy()
    }
}

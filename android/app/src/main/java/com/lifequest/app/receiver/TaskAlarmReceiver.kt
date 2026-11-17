package com.lifequest.app.receiver

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import com.lifequest.app.MainActivity
import com.lifequest.app.R
import com.lifequest.app.service.TaskAlarmScheduler

class TaskAlarmReceiver : BroadcastReceiver() {

    companion object {
        const val CHANNEL_ID_DEADLINES = "lifequest_deadlines_channel"
        const val ACTION_EXTEND_TASK = "com.lifequest.app.ACTION_EXTEND_TASK"
        const val EXTRA_EXTEND_MINS = "extra_extend_mins"

        fun createNotificationChannels(context: Context) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return

                val deadlineChannel = NotificationChannel(
                    CHANNEL_ID_DEADLINES,
                    "Quest Deadlines & Urgent Alerts",
                    NotificationManager.IMPORTANCE_HIGH
                ).apply {
                    description = "High-priority alarms when active task timers expire"
                    enableLights(true)
                    lightColor = Color.RED
                    enableVibration(true)
                    vibrationPattern = longArrayOf(0, 400, 200, 400, 200, 600)
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                }

                notificationManager.createNotificationChannel(deadlineChannel)
            }
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action

        if (action == ACTION_EXTEND_TASK) {
            val taskId = intent.getStringExtra(TaskAlarmScheduler.EXTRA_TASK_ID) ?: return
            val taskTitle = intent.getStringExtra(TaskAlarmScheduler.EXTRA_TASK_TITLE) ?: "Quest"
            val extendMins = intent.getIntExtra(EXTRA_EXTEND_MINS, 15)

            // Dismiss the existing notification
            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            notificationManager?.cancel(taskId.hashCode())

            // Reschedule alarm forward
            val newDeadlineMs = System.currentTimeMillis() + extendMins * 60 * 1000L
            TaskAlarmScheduler.scheduleAlarm(context, taskId, taskTitle, newDeadlineMs)
            return
        }

        if (action == TaskAlarmScheduler.ACTION_TASK_DEADLINE) {
            val taskId = intent.getStringExtra(TaskAlarmScheduler.EXTRA_TASK_ID) ?: "quest_unknown"
            val taskTitle = intent.getStringExtra(TaskAlarmScheduler.EXTRA_TASK_TITLE) ?: "Active Quest"

            createNotificationChannels(context)

            val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return

            // Open app Intent
            val launchIntent = (context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent(context, MainActivity::class.java)).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("action", "task_deadline_breach")
                putExtra("taskId", taskId)
            }
            val contentPendingIntent = PendingIntent.getActivity(
                context,
                taskId.hashCode(),
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            // Extend 15m Action Intent
            val extendIntent = Intent(context, TaskAlarmReceiver::class.java).apply {
                this.action = ACTION_EXTEND_TASK
                putExtra(TaskAlarmScheduler.EXTRA_TASK_ID, taskId)
                putExtra(TaskAlarmScheduler.EXTRA_TASK_TITLE, taskTitle)
                putExtra(EXTRA_EXTEND_MINS, 15)
            }
            val extendPendingIntent = PendingIntent.getBroadcast(
                context,
                taskId.hashCode() + 1,
                extendIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            // Sound URI
            val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)

            val notification = NotificationCompat.Builder(context, CHANNEL_ID_DEADLINES)
                .setSmallIcon(R.drawable.ic_launcher_foreground)
                .setContentTitle("⚔️ Quest Deadline Breached!")
                .setContentText("\"$taskTitle\" timer has expired. Reclaim your focus.")
                .setStyle(NotificationCompat.BigTextStyle().bigText("Your allocated time for \"$taskTitle\" has ended. Complete this quest now or extend your sprint to protect your streak!"))
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setAutoCancel(true)
                .setSound(soundUri)
                .setVibrate(longArrayOf(0, 400, 200, 400, 200, 600))
                .setColor(Color.parseColor("#EF4444"))
                .setContentIntent(contentPendingIntent)
                .addAction(
                    android.R.drawable.ic_media_play,
                    "+15m Extend",
                    extendPendingIntent
                )
                .addAction(
                    android.R.drawable.checkbox_on_background,
                    "Open Quest",
                    contentPendingIntent
                )
                .build()

            notificationManager.notify(taskId.hashCode(), notification)
        }
    }
}

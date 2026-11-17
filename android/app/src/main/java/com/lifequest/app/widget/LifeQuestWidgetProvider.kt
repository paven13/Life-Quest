package com.lifequest.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.lifequest.app.R

class LifeQuestWidgetProvider : AppWidgetProvider() {

    companion object {
        private const val PREFS_NAME = "lifequest_widget_prefs"
        private const val KEY_LEVEL = "key_level"
        private const val KEY_STREAK = "key_streak"
        private const val KEY_COINS = "key_coins"
        private const val KEY_QUEST = "key_quest"

        fun updateWidgetData(
            context: Context,
            level: Int,
            streak: Int,
            coins: Int,
            nextQuest: String
        ) {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit()
                .putInt(KEY_LEVEL, level)
                .putInt(KEY_STREAK, streak)
                .putInt(KEY_COINS, coins)
                .putString(KEY_QUEST, nextQuest)
                .apply()

            val appWidgetManager = AppWidgetManager.getInstance(context)
            val componentName = ComponentName(context, LifeQuestWidgetProvider::class.java)
            val appWidgetIds = appWidgetManager.getAppWidgetIds(componentName)

            for (widgetId in appWidgetIds) {
                renderWidget(context, appWidgetManager, widgetId, level, streak, coins, nextQuest)
            }
        }

        private fun renderWidget(
            context: Context,
            appWidgetManager: AppWidgetManager,
            appWidgetId: Int,
            level: Int,
            streak: Int,
            coins: Int,
            nextQuest: String
        ) {
            val views = RemoteViews(context.packageName, R.layout.widget_lifequest)

            val rankTitle = if (level == 0) "NOVICE INITIATE" else "DISCIPLINED HUNTER"
            views.setTextViewText(R.id.widget_level, "LVL $level • $rankTitle")
            views.setTextViewText(R.id.widget_streak, "🔥 $streak-DAY STREAK")
            views.setTextViewText(R.id.widget_coins, "$coins G")
            views.setTextViewText(R.id.widget_quest, nextQuest)

            // Click pending intent to launch main app
            val intent = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: Intent().apply {
                setClassName(context, "com.lifequest.app.MainActivity")
            }
            intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            val pendingIntent = PendingIntent.getActivity(
                context,
                0,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)

            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val level = prefs.getInt(KEY_LEVEL, 0)
        val streak = prefs.getInt(KEY_STREAK, 0)
        val coins = prefs.getInt(KEY_COINS, 0)
        val quest = prefs.getString(KEY_QUEST, "No active quests. Add one in LifeQuest!") ?: "No active quests"

        for (appWidgetId in appWidgetIds) {
            renderWidget(context, appWidgetManager, appWidgetId, level, streak, coins, quest)
        }
    }
}

// Utility layer for communicating with Android native host (LifeQuestBridge)

export interface NativePermissions {
  usage: boolean;
  overlay: boolean;
  dnd: boolean;
  notifications: boolean;
}

export function isAndroidApp(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.LifeQuestBridge && window.LifeQuestBridge.isNativeAndroid());
}

export function getDeviceInfo(): string {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) return 'Web Browser';
  try {
    return window.LifeQuestBridge.getDeviceInfo();
  } catch {
    return 'Android Device';
  }
}

export function getNativePermissions(): NativePermissions {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) {
    return { usage: false, overlay: false, dnd: false, notifications: false };
  }
  try {
    return {
      usage: window.LifeQuestBridge.hasUsagePermission?.() ?? false,
      overlay: window.LifeQuestBridge.hasOverlayPermission?.() ?? false,
      dnd: window.LifeQuestBridge.hasDndPermission?.() ?? false,
      notifications: window.LifeQuestBridge.hasNotificationPermission?.() ?? false,
    };
  } catch {
    return { usage: false, overlay: false, dnd: false, notifications: false };
  }
}

export function requestNativePermission(type: 'usage' | 'overlay' | 'dnd' | 'notifications'): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) return;
  try {
    if (type === 'usage') window.LifeQuestBridge.requestUsagePermission?.();
    if (type === 'overlay') window.LifeQuestBridge.requestOverlayPermission?.();
    if (type === 'dnd') window.LifeQuestBridge.requestDndPermission?.();
    if (type === 'notifications') window.LifeQuestBridge.requestNotificationPermission?.();
  } catch (err) {
    console.error('Failed to request native permission:', err);
  }
}

export function getNativeInstagramUsage(): number | null {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) return null;
  try {
    const mins = window.LifeQuestBridge.getInstagramUsageMinutesToday();
    return typeof mins === 'number' ? mins : 0;
  } catch (err) {
    console.error('Failed to read Instagram usage:', err);
    return null;
  }
}

export function triggerNativeBreathingOverlay(seconds: number = 120): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) return;
  try {
    window.LifeQuestBridge.triggerBreathingOverlay(seconds);
  } catch (err) {
    console.error('Failed to trigger breathing overlay:', err);
  }
}

export function stopNativeBreathingOverlay(): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) return;
  try {
    window.LifeQuestBridge.stopBreathingOverlay();
  } catch (err) {
    console.error('Failed to stop breathing overlay:', err);
  }
}

export function setNativeDnd(enabled: boolean): boolean {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) return false;
  try {
    return window.LifeQuestBridge.setDndMode(enabled);
  } catch (err) {
    console.error('Failed to set DND mode:', err);
    return false;
  }
}

export function syncNativeWidget(level: number, streak: number, coins: number, nextQuest: string): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) return;
  try {
    window.LifeQuestBridge.updateWidgetData(level, streak, coins, nextQuest);
  } catch (err) {
    console.error('Failed to sync widget:', err);
  }
}

export function showNativeToast(message: string): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge) return;
  try {
    window.LifeQuestBridge.showToast(message);
  } catch (err) {
    console.error('Failed to show toast:', err);
  }
}

export function scheduleNativeTaskAlarm(taskId: string, title: string, deadlineIsoOrMs: string | number): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.scheduleTaskDeadlineAlarm) return;
  try {
    const epochMs = typeof deadlineIsoOrMs === 'number'
      ? deadlineIsoOrMs
      : new Date(deadlineIsoOrMs).getTime();
    if (!isNaN(epochMs) && epochMs > Date.now()) {
      window.LifeQuestBridge.scheduleTaskDeadlineAlarm(taskId, title, epochMs);
    }
  } catch (err) {
    console.error('Failed to schedule native task alarm:', err);
  }
}

export function cancelNativeTaskAlarm(taskId: string): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.cancelTaskDeadlineAlarm) return;
  try {
    window.LifeQuestBridge.cancelTaskDeadlineAlarm(taskId);
  } catch (err) {
    console.error('Failed to cancel native task alarm:', err);
  }
}

export function hasNativeNotificationPermission(): boolean {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.hasNotificationPermission) return false;
  try {
    return window.LifeQuestBridge.hasNotificationPermission();
  } catch {
    return false;
  }
}

export function requestNativeNotificationPermission(): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.requestNotificationPermission) return;
  try {
    window.LifeQuestBridge.requestNotificationPermission();
  } catch (err) {
    console.error('Failed to request native notification permission:', err);
  }
}

// =========================================================================
// INSTALLED APPS & SYSTEM SETTINGS UTILITIES
// =========================================================================

import { InstalledApp, MonitoredAppRule, AppUsageRecord, RestrictionLogEntry } from '../types';

export function getNativeInstalledApps(): InstalledApp[] {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.getInstalledApps) {
    return [];
  }
  try {
    const raw = window.LifeQuestBridge.getInstalledApps();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to get installed apps:', err);
    return [];
  }
}

export function openNativeAndroidSettings(): void {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.openAndroidSettings) return;
  try {
    window.LifeQuestBridge.openAndroidSettings();
  } catch (err) {
    console.error('Failed to open android settings:', err);
  }
}

// =========================================================================
// PER-APP SCREEN TIME MONITORING & CONTROL CENTER BRIDGES
// =========================================================================

export function isNativeMonitoringRunning(): boolean {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.isMonitoringServiceRunning) return false;
  try {
    return window.LifeQuestBridge.isMonitoringServiceRunning();
  } catch {
    return false;
  }
}

export function startNativeMonitoring(): boolean {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.startMonitoringService) return false;
  try {
    return window.LifeQuestBridge.startMonitoringService();
  } catch {
    return false;
  }
}

export function stopNativeMonitoring(): boolean {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.stopMonitoringService) return false;
  try {
    return window.LifeQuestBridge.stopMonitoringService();
  } catch {
    return false;
  }
}

export function getNativeAppRules(): MonitoredAppRule[] {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.getAppRules) {
    // Return sample local rules for web browser preview
    return [
      { packageName: 'com.instagram.android', appName: 'Instagram', isMonitored: true, continuousLimitMinutes: 15, cumulativeLimitMinutes: 30, cooldownMinutes: 15 },
      { packageName: 'com.google.android.youtube', appName: 'YouTube', isMonitored: true, continuousLimitMinutes: 20, cumulativeLimitMinutes: 45, cooldownMinutes: 20 },
      { packageName: 'com.android.chrome', appName: 'Chrome', isMonitored: true, continuousLimitMinutes: 30, cumulativeLimitMinutes: 60, cooldownMinutes: 15 },
    ];
  }
  try {
    const raw = window.LifeQuestBridge.getAppRules();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to get app rules:', err);
    return [];
  }
}

export function saveNativeAppRule(rule: MonitoredAppRule): boolean {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.saveAppRule) return false;
  try {
    return window.LifeQuestBridge.saveAppRule(JSON.stringify(rule));
  } catch (err) {
    console.error('Failed to save app rule:', err);
    return false;
  }
}

export function deleteNativeAppRule(packageName: string): boolean {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.deleteAppRule) return false;
  try {
    return window.LifeQuestBridge.deleteAppRule(packageName);
  } catch (err) {
    console.error('Failed to delete app rule:', err);
    return false;
  }
}

export function getNativeAppUsageStats(): AppUsageRecord[] {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.getAppUsageStats) {
    return [
      { packageName: 'com.instagram.android', appName: 'Instagram', isMonitored: true, continuousUsageMinutes: 12, cumulativeUsageMinutesToday: 24, isRestricted: false, continuousLimitMinutes: 15, cumulativeLimitMinutes: 30, cooldownMinutes: 15 },
      { packageName: 'com.google.android.youtube', appName: 'YouTube', isMonitored: true, continuousUsageMinutes: 5, cumulativeUsageMinutesToday: 18, isRestricted: false, continuousLimitMinutes: 20, cumulativeLimitMinutes: 45, cooldownMinutes: 20 },
      { packageName: 'com.android.chrome', appName: 'Chrome', isMonitored: true, continuousUsageMinutes: 8, cumulativeUsageMinutesToday: 35, isRestricted: false, continuousLimitMinutes: 30, cumulativeLimitMinutes: 60, cooldownMinutes: 15 },
    ];
  }
  try {
    const raw = window.LifeQuestBridge.getAppUsageStats();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to get app usage stats:', err);
    return [];
  }
}

export function getNativeRestrictionHistory(): RestrictionLogEntry[] {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.getRestrictionHistory) {
    return [];
  }
  try {
    const raw = window.LifeQuestBridge.getRestrictionHistory();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to get restriction history:', err);
    return [];
  }
}

export function unlockNativeAppEmergency(packageName: string): boolean {
  if (typeof window === 'undefined' || !window.LifeQuestBridge?.unlockAppEmergency) return false;
  try {
    return window.LifeQuestBridge.unlockAppEmergency(packageName);
  } catch (err) {
    console.error('Failed to unlock app:', err);
    return false;
  }
}




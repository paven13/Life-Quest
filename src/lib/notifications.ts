// LifeQuest RPG - Notification Service & Audio Alarms
import { Task } from '@/types';

export type NotificationPermissionStatus = 'granted' | 'denied' | 'default' | 'unsupported';

/**
 * Check if the browser environment supports Notifications
 */
export function checkNotificationSupport(): boolean {
  if (typeof window === 'undefined') return false;
  return 'Notification' in window;
}

/**
 * Get current browser notification permission status
 */
export function getNotificationPermission(): NotificationPermissionStatus {
  if (!checkNotificationSupport()) return 'unsupported';
  return Notification.permission as NotificationPermissionStatus;
}

/**
 * Request notification permission from the user.
 * Must only be called after explicit user interaction (e.g. clicking a button in Settings).
 */
export async function requestNotificationPermission(): Promise<NotificationPermissionStatus> {
  if (!checkNotificationSupport()) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    return result as NotificationPermissionStatus;
  } catch (err) {
    console.error('[Notifications] Permission request error:', err);
    return getNotificationPermission();
  }
}

/**
 * Register Service Worker for background notification lifecycle and click routing
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return reg;
  } catch (err) {
    console.warn('[Notifications] Service worker registration warning:', err);
    return null;
  }
}

/**
 * Procedural Web Audio alarm tone for task deadlines
 */
export function playDeadlineAlarm() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    // 3-note alert sequence: 587Hz (D5), 740Hz (F#5), 880Hz (A5)
    const notes = [
      { freq: 587.33, start: 0, dur: 0.12 },
      { freq: 739.99, start: 0.14, dur: 0.12 },
      { freq: 880.00, start: 0.28, dur: 0.25 },
    ];

    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0, now + start);
      gain.gain.linearRampToValueAtTime(0.2, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + start);
      osc.stop(now + start + dur + 0.05);
    });
  } catch (e) {
    // Audio context may require user gesture on some browsers
  }
}

/**
 * Send a deadline alert notification for an incomplete quest
 */
export async function sendDeadlineNotification(task: Task, playSound = true) {
  if (typeof window === 'undefined') return false;

  if (playSound) {
    playDeadlineAlarm();
  }

  if (getNotificationPermission() !== 'granted') {
    return false;
  }

  const title = `Quest Deadline Reached: ${task.title}`;
  const options = {
    body: `Estimated ${task.estimatedMinutes}m duration has elapsed. Complete this quest or extend your timer to protect your streak!`,
    icon: '/window.svg',
    badge: '/window.svg',
    tag: `quest-deadline-${task.id}`, // Prevents duplicate notifications for the same task
    requireInteraction: true,
    data: {
      url: '/',
      taskId: task.id,
    },
  };

  try {
    // Attempt to display via Service Worker registration first for better OS integration
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, options);
        return true;
      }
    }

    // Direct Notification fallback
    new Notification(title, options);
    return true;
  } catch (err) {
    console.error('[Notifications] Failed to display notification:', err);
    return false;
  }
}

/**
 * Send a test notification to verify audio and visual delivery
 */
export async function sendTestNotification(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  playDeadlineAlarm();

  if (getNotificationPermission() !== 'granted') {
    return false;
  }

  const title = 'LifeQuest: Test Alarm Active';
  const options = {
    body: 'Notification system operational. You will be alerted when active quests reach their deadline.',
    icon: '/window.svg',
    tag: 'lifequest-test',
    requireInteraction: false,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, options);
        return true;
      }
    }

    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

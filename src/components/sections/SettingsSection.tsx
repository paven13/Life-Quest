'use client';

import React, { useState, useEffect } from 'react';
import { AppSettings, UserProfile } from '../../types';
import { 
  Settings, 
  Volume2, 
  VolumeX, 
  Bell, 
  Moon, 
  Download, 
  Upload, 
  Trash2, 
  Cloud, 
  CheckCircle2, 
  AlertTriangle,
  User,
  Shield,
  Clock,
  Database,
  Smartphone,
  Info,
  Flame
} from 'lucide-react';
import { 
  getNotificationPermission, 
  requestNotificationPermission, 
  sendTestNotification, 
  NotificationPermissionStatus 
} from '@/lib/notifications';
import { 
  getBackendBaseUrl, 
  setBackendBaseUrl, 
  checkBackendHealth, 
  BackendHealth 
} from '@/lib/apiClient';
import {
  openNativeAndroidSettings,
} from '@/lib/nativeBridge';

interface SettingsSectionProps {
  profile: UserProfile;
  settings: AppSettings;
  dbStatus?: BackendHealth;
  onUpdateProfile: (name: string) => void;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onExportData: () => void;
  onImportData: (jsonStr: string) => void;
  onResetData: () => void;
  onTestDeadlineAlert?: () => void;
  onSyncToRemote?: () => Promise<boolean>;
  onRefreshDbHealth?: () => Promise<void>;
  onOpenControlCenter?: () => void;
}

export function SettingsSection({
  profile,
  settings,
  dbStatus,
  onUpdateProfile,
  onUpdateSettings,
  onExportData,
  onImportData,
  onResetData,
  onTestDeadlineAlert,
  onSyncToRemote,
  onRefreshDbHealth,
  onOpenControlCenter,
}: SettingsSectionProps) {
  const [characterName, setCharacterName] = useState(profile.characterName);
  const [wakeUp, setWakeUp] = useState(settings.wakeUpTime);
  const [bedTime, setBedTime] = useState(settings.bedTime);
  const [quietStart, setQuietStart] = useState(settings.quietHoursStart);
  const [quietEnd, setQuietEnd] = useState(settings.quietHoursEnd);
  const [igBudget, setIgBudget] = useState(settings.instagramBudgetMinutes);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEffectsEnabled);
  const [inAppReminders, setInAppReminders] = useState(settings.enableInAppReminders);
  const [notificationsEnabled, setNotificationsEnabled] = useState(settings.notificationsEnabled ?? false);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermissionStatus>('default');
  const [testNotificationFeedback, setTestNotificationFeedback] = useState<string | null>(null);

  // Backend Sync & URL State
  const [backendUrl, setBackendUrlState] = useState('');
  const [testingConnection, setTestingConnection] = useState(false);
  const [syncingData, setSyncingData] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setPermissionStatus(getNotificationPermission());
    setBackendUrlState(getBackendBaseUrl());
  }, []);

  const handleSaveBackendUrl = (val: string) => {
    setBackendUrlState(val);
    setBackendBaseUrl(val);
  };

  const handleTestBackend = async () => {
    setTestingConnection(true);
    setTestResult(null);
    try {
      const res = await checkBackendHealth(backendUrl);
      if (res.connected) {
        setTestResult({ ok: true, msg: `Connected successfully to MongoDB Atlas (${res.dbName || 'lifequest'})` });
        if (onRefreshDbHealth) await onRefreshDbHealth();
      } else {
        setTestResult({ ok: false, msg: res.message || 'Unable to reach backend endpoint' });
      }
    } catch (e: any) {
      setTestResult({ ok: false, msg: e.message || 'Connection failed' });
    } finally {
      setTestingConnection(false);
    }
  };

  const handleManualSync = async () => {
    if (!onSyncToRemote) return;
    setSyncingData(true);
    try {
      const ok = await onSyncToRemote();
      if (ok) {
        setTestResult({ ok: true, msg: 'All quests, habits, XP, and profile synced to MongoDB Atlas!' });
        if (onRefreshDbHealth) await onRefreshDbHealth();
      } else {
        setTestResult({ ok: false, msg: 'Sync failed: could not push state to MongoDB Atlas' });
      }
    } catch (e: any) {
      setTestResult({ ok: false, msg: e.message || 'Sync error' });
    } finally {
      setSyncingData(false);
    }
  };

  const [confirmReset, setConfirmReset] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleToggleNotifications = async (checked: boolean) => {
    if (checked) {
      const currentPerm = getNotificationPermission();
      if (currentPerm !== 'granted') {
        const result = await requestNotificationPermission();
        setPermissionStatus(result);
        if (result === 'granted') {
          setNotificationsEnabled(true);
          onUpdateSettings({ notificationsEnabled: true });
        } else {
          setNotificationsEnabled(false);
          onUpdateSettings({ notificationsEnabled: false });
          alert('Notification permission was not granted by your browser. Please allow notifications in your browser site settings.');
        }
      } else {
        setNotificationsEnabled(true);
        onUpdateSettings({ notificationsEnabled: true });
      }
    } else {
      setNotificationsEnabled(false);
      onUpdateSettings({ notificationsEnabled: false });
    }
  };

  const handleRequestPermission = async () => {
    const result = await requestNotificationPermission();
    setPermissionStatus(result);
    if (result === 'granted') {
      setNotificationsEnabled(true);
      onUpdateSettings({ notificationsEnabled: true });
    }
  };

  const handleTestNotification = async () => {
    setTestNotificationFeedback('Triggering test alert & sound...');
    const ok = await sendTestNotification();
    if (ok) {
      setTestNotificationFeedback('Alert dispatched! Procedural audio and system notification sent.');
    } else {
      setTestNotificationFeedback('Audio tone sounded. For visual popups, grant browser permission.');
    }
    setTimeout(() => setTestNotificationFeedback(null), 4000);
  };

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(characterName.trim() || 'Commander');
    onUpdateSettings({
      wakeUpTime: wakeUp,
      bedTime,
      quietHoursStart: quietStart,
      quietHoursEnd: quietEnd,
      instagramBudgetMinutes: Number(igBudget) || 30,
      soundEffectsEnabled: soundEnabled,
      enableInAppReminders: inAppReminders,
      notificationsEnabled,
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        onImportData(content);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      
      {/* HEADER */}
      <div className="pb-4 border-b border-zinc-800">
        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
          System Preferences & Backups
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Fine-tune routine boundaries, quiet hours, sound synthesis, and manage complete data backups.
        </p>
      </div>

      {savedSuccess && (
        <div className="p-3.5 rounded-xl bg-zinc-900 border border-emerald-500/50 flex items-center gap-2 text-xs text-emerald-400">
          <CheckCircle2 className="w-4 h-4" />
          <span>Configuration saved successfully.</span>
        </div>
      )}

      {/* APP CONTROL & SCREEN-TIME SHIELD CARD */}
      <div className="rpg-panel rounded-2xl p-6 border border-zinc-800 space-y-4 bg-zinc-900/40">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
              App Control & Screen-Time Shield
            </h3>
          </div>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          Configure per-app screen time limits, continuous session caps, and automatic restriction cooldowns for distracting apps.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {onOpenControlCenter && (
            <button
              type="button"
              onClick={onOpenControlCenter}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-all shadow-sm active:scale-95"
            >
              <Shield className="w-4 h-4 text-black" />
              <span>Open App Control Center</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openNativeAndroidSettings()}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 text-xs font-medium transition-colors"
          >
            <Settings className="w-4 h-4 text-zinc-400" />
            <span>System Settings</span>
          </button>
        </div>
      </div>

      {/* FORM: GENERAL & ROUTINE SETTINGS */}
      <form onSubmit={handleSaveGeneral} className="rpg-panel rounded-2xl p-6 border border-zinc-800/80 space-y-5 bg-zinc-900/40">
        <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-zinc-800">
          <User className="w-4 h-4 text-zinc-400" /> Character & Time Preferences
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Character Call-Sign / Name
            </label>
            <input
              type="text"
              value={characterName}
              onChange={(e) => setCharacterName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Daily Instagram Allowance (Minutes)
            </label>
            <input
              type="number"
              min="5"
              max="240"
              step="5"
              value={igBudget}
              onChange={(e) => setIgBudget(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Target Wake-Up Time
            </label>
            <input
              type="time"
              value={wakeUp}
              onChange={(e) => setWakeUp(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Target Bedtime (Sleep Protection)
            </label>
            <input
              type="time"
              value={bedTime}
              onChange={(e) => setBedTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Quiet Hours Start
            </label>
            <input
              type="time"
              value={quietStart}
              onChange={(e) => setQuietStart(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Quiet Hours End
            </label>
            <input
              type="time"
              value={quietEnd}
              onChange={(e) => setQuietEnd(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>
        </div>

        {/* TOGGLES */}
        <div className="pt-3 border-t border-zinc-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {soundEnabled ? <Volume2 className="w-4 h-4 text-white" /> : <VolumeX className="w-4 h-4 text-zinc-500" />}
              <div>
                <span className="text-xs font-medium text-white block">Web Audio Procedural Sound Effects</span>
                <span className="text-[11px] text-zinc-400">Play subtle chimes upon level-up, coins, and timer alerts.</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="w-4 h-4 rounded accent-white"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-amber-400" />
              <div>
                <span className="text-xs font-medium text-white block">In-App Overdue Alert Banners</span>
                <span className="text-[11px] text-zinc-400">Show persistent banner when tasks are overdue outside quiet hours.</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={inAppReminders}
              onChange={(e) => setInAppReminders(e.target.checked)}
              className="w-4 h-4 rounded accent-white"
            />
          </div>
        </div>

        <div className="flex justify-end pt-3">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-xs shadow-sm transition-all"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* DEDICATED SMART TASK TIMERS & NOTIFICATIONS CARD */}
      <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80 space-y-4 bg-zinc-900/40">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-400" /> Smart Task Timers & Deadline Notifications
          </h3>
          <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-mono border flex items-center gap-1.5 ${
            permissionStatus === 'granted'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : permissionStatus === 'denied'
              ? 'bg-red-500/10 text-red-400 border-red-500/30'
              : 'bg-zinc-800 text-zinc-400 border-zinc-700'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              permissionStatus === 'granted' ? 'bg-emerald-400' : permissionStatus === 'denied' ? 'bg-red-400' : 'bg-zinc-500'
            }`} />
            {permissionStatus === 'granted' ? 'Permission Granted' : permissionStatus === 'denied' ? 'Permission Denied' : 'Permission Default'}
          </span>
        </div>

        {testNotificationFeedback && (
          <div className="p-3 rounded-xl bg-zinc-900 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{testNotificationFeedback}</span>
          </div>
        )}

        {/* Enable Notification Toggle */}
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900/70 border border-zinc-800">
          <div>
            <span className="text-xs font-semibold text-white block">
              Enable Deadline Reach Notifications
            </span>
            <span className="text-[11px] text-zinc-400 block mt-0.5">
              Fires alert sound and system banner when an active quest countdown reaches zero and remains incomplete.
            </span>
          </div>
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => handleToggleNotifications(e.target.checked)}
            className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {permissionStatus !== 'granted' && (
            <button
              type="button"
              onClick={handleRequestPermission}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Bell className="w-3.5 h-3.5" /> Request Browser Permission
            </button>
          )}

          <button
            type="button"
            onClick={handleTestNotification}
            className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-medium transition-colors border border-zinc-700 flex items-center gap-1.5"
          >
            <Volume2 className="w-3.5 h-3.5 text-zinc-400" /> Send Test System Banner
          </button>

          {onTestDeadlineAlert && (
            <button
              type="button"
              onClick={onTestDeadlineAlert}
              className="px-3.5 py-2 rounded-xl bg-red-950/70 hover:bg-red-900/80 text-red-200 border border-red-700/80 text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm active:scale-95"
            >
              <Flame className="w-3.5 h-3.5 text-red-400" /> Test Strong Alert Pop-up Modal
            </button>
          )}
        </div>

        {/* Technical Architecture Notice: Open vs Closed */}
        <div className="p-3.5 rounded-xl bg-zinc-950/70 border border-zinc-800/80 text-[11px] text-zinc-400 space-y-2">
          <div className="flex items-center gap-2 text-zinc-200 font-medium">
            <Info className="w-3.5 h-3.5 text-zinc-400" />
            <span>Delivery Reliability Across States</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <span className="text-zinc-300 font-semibold block">Application Open / In Background:</span>
              <p className="leading-relaxed">
                Web Notifications and Procedural Audio alarms execute immediately via our registered Service Worker and browser Notification API whenever a quest hits 0:00.
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-zinc-300 font-semibold block">Browser Completely Closed:</span>
              <p className="leading-relaxed">
                Standard web browsers terminate JavaScript timers when closed. For closed-state notifications, native Android companion alarms (via Android WorkManager in <code className="text-zinc-300">/android</code>) provide 100% offline delivery.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* MONGODB CLOUD SYNCHRONIZATION & BACKEND SETTINGS */}
      <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80 space-y-4 bg-zinc-900/40">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" /> Database & Cloud Persistence
          </h3>
          {dbStatus?.connected ? (
            <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px] font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              MongoDB Atlas Connected
            </span>
          ) : dbStatus?.configured ? (
            <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-400 font-mono text-[11px] font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              Connection Pending
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-md bg-zinc-800 border border-zinc-700 text-zinc-300 font-mono text-[11px] font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
              Local Vault Mode
            </span>
          )}
        </div>

        {testResult && (
          <div className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            testResult.ok
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}>
            {testResult.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            )}
            <span>{testResult.msg}</span>
          </div>
        )}

        <div className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800 space-y-3">
          <div>
            <label className="text-xs font-semibold text-zinc-200 block mb-1">
              Backend API Endpoint (Mobile & Multi-Device Sync)
            </label>
            <p className="text-[11px] text-zinc-400 mb-2 leading-relaxed">
              When running on your physical Android phone, specify your computer&apos;s Wi-Fi network address (e.g. <code className="text-zinc-300 font-mono">http://10.64.20.21:3000</code>) or a cloud deployment URL. Leave blank for default local relative routing.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="http://10.64.20.21:3000"
                value={backendUrl}
                onChange={(e) => handleSaveBackendUrl(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 font-mono"
              />
              <button
                type="button"
                onClick={handleTestBackend}
                disabled={testingConnection}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 text-xs font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {testingConnection ? 'Pinging...' : 'Test Ping'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-800/80">
            <div className="text-[11px] text-zinc-400">
              {dbStatus?.connected ? (
                <span>Database: <strong className="text-zinc-200">{dbStatus.dbName || 'lifequest'}</strong> (MongoDB Atlas Cluster)</span>
              ) : (
                <span>Offline Resilient: All data is safely stored in local browser vault.</span>
              )}
            </div>
            {onSyncToRemote && (
              <button
                type="button"
                onClick={handleManualSync}
                disabled={syncingData}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors shadow-sm disabled:opacity-50"
              >
                <Cloud className="w-3.5 h-3.5" />
                {syncingData ? 'Pushing Data...' : 'Sync All Data to MongoDB'}
              </button>
            )}
          </div>
        </div>

        <p className="text-[11px] text-zinc-400 leading-relaxed">
          <strong>Offline-First Guarantee:</strong> You can complete quests, gain XP, and track habits without internet. Whenever you reconnect to your PC or MongoDB Atlas, state seamlessly persists to the cloud.
        </p>
      </div>

      {/* DATA BACKUP & RESTORE */}
      <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80 space-y-4 bg-zinc-900/40">
        <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-zinc-800">
          <Download className="w-4 h-4 text-zinc-400" /> Data Portability & Safety
        </h3>

        <p className="text-xs text-zinc-400">
          Export your complete character progress, quests, schedules, habits, and ledger to an open JSON format at any time.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onExportData}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-white hover:text-black text-zinc-200 border border-zinc-700 font-medium text-xs transition-all shadow-sm"
          >
            <Download className="w-4 h-4" /> Export LifeQuest JSON Backup
          </button>

          <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-medium text-xs cursor-pointer border border-zinc-800 transition-colors">
            <Upload className="w-4 h-4" /> Restore From JSON
            <input
              type="file"
              accept=".json"
              onChange={handleFileImport}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* DANGER ZONE: RESET DATA */}
      <div className="rpg-panel-danger rounded-2xl p-6 border border-red-900/40 space-y-3 bg-red-950/10">
        <h3 className="text-xs font-semibold text-red-400 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-red-900/30">
          <Trash2 className="w-4 h-4" /> Emergency Factory Reset
        </h3>

        <p className="text-xs text-zinc-400">
          Clears local storage and restores the default template routine. This cannot be undone unless you have downloaded a JSON backup.
        </p>

        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="px-4 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/50 border border-red-800/60 text-red-300 font-medium text-xs transition-colors"
          >
            Reset All Application Data
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onResetData();
                setConfirmReset(false);
              }}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shadow-sm"
            >
              Confirm Complete Reset
            </button>
            <button
              onClick={() => setConfirmReset(false)}
              className="px-3.5 py-2 rounded-xl bg-zinc-800 text-xs text-zinc-300"
            >
              Cancel
            </button>
          </div>
        )}
      </div>

    </div>
  );
}

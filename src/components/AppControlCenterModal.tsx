'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { InstalledApp, MonitoredAppRule, AppUsageRecord, RestrictionLogEntry } from '../types';
import {
  getNativeInstalledApps,
  getNativeAppRules,
  saveNativeAppRule,
  deleteNativeAppRule,
  getNativeAppUsageStats,
  getNativeRestrictionHistory,
  unlockNativeAppEmergency,
  isNativeMonitoringRunning,
  startNativeMonitoring,
  getNativePermissions,
  requestNativePermission,
  isAndroidApp,
} from '../lib/nativeBridge';
import { 
  ShieldAlert, 
  Settings, 
  X, 
  Search, 
  Clock, 
  AlertTriangle, 
  Check, 
  Trash2, 
  RotateCcw, 
  Unlock,
  History,
  Smartphone,
  Info
} from 'lucide-react';

interface AppControlCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatUsageTime(mins: number, secs?: number): string {
  const totalSeconds = secs !== undefined && secs > 0 ? secs : mins * 60;
  if (totalSeconds >= 60) {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return s > 0 ? `${m}m ${s}s` : `${m} min`;
  }
  return totalSeconds > 0 ? `${totalSeconds}s` : '0 min';
}

export function AppControlCenterModal({ isOpen, onClose }: AppControlCenterModalProps) {
  const [activeTab, setActiveTab] = useState<'monitored' | 'all' | 'history'>('monitored');
  const [searchQuery, setSearchQuery] = useState('');
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [rules, setRules] = useState<MonitoredAppRule[]>([]);
  const [usageStats, setUsageStats] = useState<AppUsageRecord[]>([]);
  const [history, setHistory] = useState<RestrictionLogEntry[]>([]);
  const [serviceRunning, setServiceRunning] = useState(false);
  const [permissions, setPermissions] = useState<{ usage: boolean; overlay: boolean }>({ usage: true, overlay: true });
  const [editingApp, setEditingApp] = useState<MonitoredAppRule | null>(null);

  const refreshData = () => {
    if (isAndroidApp()) {
      setApps(getNativeInstalledApps());
      setRules(getNativeAppRules());
      setUsageStats(getNativeAppUsageStats());
      setHistory(getNativeRestrictionHistory());
      setServiceRunning(isNativeMonitoringRunning());
      const p = getNativePermissions();
      setPermissions({ usage: p.usage, overlay: p.overlay });
    } else {
      // Mock for browser
      setApps([
        { packageName: 'com.instagram.android', label: 'Instagram' },
        { packageName: 'com.google.android.youtube', label: 'YouTube' },
        { packageName: 'com.android.chrome', label: 'Chrome' },
        { packageName: 'com.whatsapp', label: 'WhatsApp' },
        { packageName: 'com.spotify.music', label: 'Spotify' },
      ]);
      setRules([
        { packageName: 'com.instagram.android', appName: 'Instagram', isMonitored: true, continuousLimitMinutes: 15, cumulativeLimitMinutes: 30, cooldownMinutes: 15 },
        { packageName: 'com.google.android.youtube', appName: 'YouTube', isMonitored: true, continuousLimitMinutes: 20, cumulativeLimitMinutes: 45, cooldownMinutes: 20 },
      ]);
      setUsageStats([
        { packageName: 'com.instagram.android', appName: 'Instagram', isMonitored: true, continuousUsageMinutes: 12, cumulativeUsageMinutesToday: 28, isRestricted: false, continuousLimitMinutes: 15, cumulativeLimitMinutes: 30, cooldownMinutes: 15 },
        { packageName: 'com.google.android.youtube', appName: 'YouTube', isMonitored: true, continuousUsageMinutes: 20, cumulativeUsageMinutesToday: 42, isRestricted: true, restrictionReason: 'Continuous limit reached', restrictedUntilEpochMs: Date.now() + 10 * 60000, continuousLimitMinutes: 20, cumulativeLimitMinutes: 45, cooldownMinutes: 20 },
      ]);
      setHistory([
        { id: '1', packageName: 'com.google.android.youtube', appName: 'YouTube', reason: 'Continuous session limit reached (20 min limit)', timestamp: Date.now() - 3600000, sessionMins: 20, totalMins: 42 },
      ]);
      setServiceRunning(true);
    }
  };

  useEffect(() => {
    if (isOpen) {
      refreshData();
      const interval = setInterval(refreshData, 2000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  const usageMap = useMemo(() => {
    const map = new Map<string, AppUsageRecord>();
    for (const u of usageStats) {
      map.set(u.packageName, u);
    }
    return map;
  }, [usageStats]);

  const rulesMap = useMemo(() => {
    const map = new Map<string, MonitoredAppRule>();
    for (const r of rules) {
      map.set(r.packageName, r);
    }
    return map;
  }, [rules]);

  // Filtered lists
  const filteredMonitoredRules = useMemo(() => {
    if (!searchQuery.trim()) return rules;
    const q = searchQuery.toLowerCase().trim();
    return rules.filter(
      (r) => r.appName.toLowerCase().includes(q) || r.packageName.toLowerCase().includes(q)
    );
  }, [rules, searchQuery]);

  const filteredAllApps = useMemo(() => {
    if (!searchQuery.trim()) return apps;
    const q = searchQuery.toLowerCase().trim();
    return apps.filter(
      (a) => a.label.toLowerCase().includes(q) || a.packageName.toLowerCase().includes(q)
    );
  }, [apps, searchQuery]);

  // Save rule changes
  const handleSaveRule = (rule: MonitoredAppRule) => {
    saveNativeAppRule(rule);
    setEditingApp(null);
    refreshData();
  };

  // Toggle monitored status
  const handleToggleMonitored = (rule: MonitoredAppRule) => {
    const updated = { ...rule, isMonitored: !rule.isMonitored };
    saveNativeAppRule(updated);
    refreshData();
  };

  // Delete rule
  const handleDeleteRule = (pkg: string) => {
    deleteNativeAppRule(pkg);
    refreshData();
  };

  // Add new app to monitor
  const handleAddApp = (app: InstalledApp) => {
    const newRule: MonitoredAppRule = {
      packageName: app.packageName,
      appName: app.label,
      isMonitored: true,
      continuousLimitMinutes: 15,
      cumulativeLimitMinutes: 30,
      cooldownMinutes: 15,
    };
    saveNativeAppRule(newRule);
    setEditingApp(newRule);
    setActiveTab('monitored');
    refreshData();
  };

  // Emergency unlock
  const handleEmergencyUnlock = (pkg: string) => {
    unlockNativeAppEmergency(pkg);
    refreshData();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md font-mono">
      <div className="bg-[#0b0b0e] border border-zinc-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* HEADER */}
        <div className="flex items-center justify-between p-5 border-b border-zinc-800 bg-[#0e0e12]">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-zinc-300" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-100 uppercase tracking-wider">
                App Control Center
              </h2>
              <p className="text-[11px] text-zinc-400">
                Configure continuous & cumulative screen time limits
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* SERVICE HEALTH & PERMISSIONS BANNER */}
        <div className="bg-zinc-950 px-5 py-2.5 border-b border-zinc-900 flex flex-wrap items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-2 text-zinc-400">
            <span className={`w-2 h-2 rounded-full ${serviceRunning && permissions.usage ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span>
              {serviceRunning && permissions.usage
                ? 'Monitoring Active'
                : !permissions.usage
                ? 'Usage Access Required'
                : 'Service Inactive (Tap Start)'}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            {!serviceRunning && (
              <button
                onClick={() => {
                  startNativeMonitoring();
                  setTimeout(refreshData, 1000);
                }}
                className="text-[11px] text-zinc-300 hover:text-white underline"
              >
                Start Shield
              </button>
            )}
            {!permissions.usage && (
              <button
                onClick={() => {
                  requestNativePermission('usage');
                  setTimeout(refreshData, 1500);
                }}
                className="text-[11px] text-red-400 hover:text-red-300 underline font-medium"
              >
                Enable Usage Access
              </button>
            )}
            {!permissions.overlay && (
              <button
                onClick={() => {
                  requestNativePermission('overlay');
                  setTimeout(refreshData, 1500);
                }}
                className="text-[11px] text-amber-400 hover:text-amber-300 underline font-medium"
              >
                Enable Overlay
              </button>
            )}
          </div>
        </div>

        {/* PERMISSION WARNING ALERTS */}
        {(!permissions.usage || !permissions.overlay) && (
          <div className="bg-zinc-950/90 px-4 py-2 border-b border-zinc-800 space-y-1.5 text-xs">
            {!permissions.usage && (
              <div className="flex items-center justify-between text-red-300 bg-red-950/30 p-2 rounded border border-red-900/40">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                  <span className="text-[11px]">Usage Access is required to detect app foreground & session time.</span>
                </div>
                <button
                  onClick={() => requestNativePermission('usage')}
                  className="px-2 py-0.5 bg-red-900/60 hover:bg-red-800 text-white rounded text-[10px] font-medium ml-2"
                >
                  Grant
                </button>
              </div>
            )}
            {!permissions.overlay && (
              <div className="flex items-center justify-between text-amber-300 bg-amber-950/30 p-2 rounded border border-amber-900/40">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="text-[11px]">Display Over Apps permission is required for automatic screen lock.</span>
                </div>
                <button
                  onClick={() => requestNativePermission('overlay')}
                  className="px-2 py-0.5 bg-amber-900/60 hover:bg-amber-800 text-white rounded text-[10px] font-medium ml-2"
                >
                  Grant
                </button>
              </div>
            )}
          </div>
        )}

        {/* TABS & SEARCH */}
        <div className="p-4 border-b border-zinc-800/80 space-y-3">
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setActiveTab('monitored')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeTab === 'monitored'
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              Monitored Apps ({rules.length})
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeTab === 'all'
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              All Installed Apps ({apps.length})
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeTab === 'history'
                  ? 'bg-zinc-800 text-white font-medium'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              Restriction Log ({history.length})
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter applications..."
              className="w-full bg-zinc-900/60 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-zinc-600"
            />
          </div>
        </div>

        {/* CONTENT AREA */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          
          {/* TAB 1: MONITORED APPLICATIONS */}
          {activeTab === 'monitored' && (
            <div className="space-y-3">
              {filteredMonitoredRules.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-xs space-y-2">
                  <p>No applications are currently monitored.</p>
                  <button
                    onClick={() => setActiveTab('all')}
                    className="text-zinc-300 underline uppercase tracking-wider text-[11px]"
                  >
                    Select apps from Installed list
                  </button>
                </div>
              ) : (
                filteredMonitoredRules.map((rule) => {
                  const stat = usageMap.get(rule.packageName);
                  const isRestricted = stat?.isRestricted ?? false;
                  const isEditing = editingApp?.packageName === rule.packageName;

                  return (
                    <div
                      key={rule.packageName}
                      className={`p-4 rounded-xl border transition-all ${
                        isRestricted
                          ? 'border-zinc-700 bg-zinc-900/60'
                          : rule.isMonitored
                          ? 'border-zinc-800 bg-zinc-900/30'
                          : 'border-zinc-900 bg-zinc-950 text-zinc-500'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-medium text-zinc-200">
                              {rule.appName}
                            </h3>
                            {isRestricted ? (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-semibold uppercase">
                                Restricted
                              </span>
                            ) : rule.isMonitored ? (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-900 text-zinc-400">
                                Monitored
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-900 text-zinc-600">
                                Paused
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">
                            {rule.packageName}
                          </div>
                        </div>

                        {/* Top Action Buttons */}
                        <div className="flex items-center gap-2">
                          {isRestricted && (
                            <button
                              onClick={() => handleEmergencyUnlock(rule.packageName)}
                              title="Emergency Lift Restriction"
                              className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[11px] rounded flex items-center gap-1"
                            >
                              <Unlock className="w-3 h-3" />
                              <span>Unlock</span>
                            </button>
                          )}
                          <button
                            onClick={() => setEditingApp(isEditing ? null : rule)}
                            className="px-2.5 py-1 border border-zinc-700 hover:border-zinc-500 text-zinc-300 text-[11px] rounded"
                          >
                            {isEditing ? 'Close' : 'Configure'}
                          </button>
                          <button
                            onClick={() => handleDeleteRule(rule.packageName)}
                            className="p-1 text-zinc-500 hover:text-zinc-300"
                            title="Remove from monitoring"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* LIVE STATS ROW */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-3 border-t border-zinc-800/60 text-xs">
                        <div>
                          <span className="text-[10px] text-zinc-500 uppercase">Continuous Limit</span>
                          <div className="font-semibold text-zinc-300">
                            {rule.continuousLimitMinutes > 0 ? `${rule.continuousLimitMinutes} min` : 'Off'}
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-500 uppercase">Daily Limit</span>
                          <div className="font-semibold text-zinc-300">
                            {rule.cumulativeLimitMinutes > 0 ? `${rule.cumulativeLimitMinutes} min` : 'Off'}
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-500 uppercase">Current Session</span>
                          <div className="text-zinc-300 font-mono text-xs">
                            {stat ? formatUsageTime(stat.continuousUsageMinutes, stat.continuousUsageSeconds) : '0 min'}
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-500 uppercase">Today Total</span>
                          <div className="text-zinc-300 font-mono text-xs">
                            {stat ? formatUsageTime(stat.cumulativeUsageMinutesToday, stat.cumulativeUsageSecondsToday) : '0 min'}
                          </div>
                        </div>
                      </div>

                      {/* INLINE RULE CONFIGURATOR */}
                      {isEditing && (
                        <div className="mt-4 pt-4 border-t border-zinc-800 space-y-3 bg-zinc-950 p-3.5 rounded-lg">
                          <div className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                            Edit Limits for {rule.appName}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {/* Continuous Limit */}
                            <div>
                              <label className="block text-[10px] text-zinc-400 uppercase mb-1">
                                Continuous Session Limit
                              </label>
                              <select
                                value={editingApp?.continuousLimitMinutes ?? rule.continuousLimitMinutes}
                                onChange={(e) =>
                                  setEditingApp((prev) => prev && { ...prev, continuousLimitMinutes: Number(e.target.value) })
                                }
                                className="w-full bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 rounded p-2 focus:outline-none"
                              >
                                <option value={0}>Disabled / Unlimited</option>
                                <option value={5}>5 minutes</option>
                                <option value={10}>10 minutes</option>
                                <option value={15}>15 minutes</option>
                                <option value={20}>20 minutes</option>
                                <option value={30}>30 minutes</option>
                                <option value={45}>45 minutes</option>
                                <option value={60}>60 minutes</option>
                              </select>
                            </div>

                            {/* Cumulative Limit */}
                            <div>
                              <label className="block text-[10px] text-zinc-400 uppercase mb-1">
                                Cumulative Daily Limit
                              </label>
                              <select
                                value={editingApp?.cumulativeLimitMinutes ?? rule.cumulativeLimitMinutes}
                                onChange={(e) =>
                                  setEditingApp((prev) => prev && { ...prev, cumulativeLimitMinutes: Number(e.target.value) })
                                }
                                className="w-full bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 rounded p-2 focus:outline-none"
                              >
                                <option value={0}>Disabled / Unlimited</option>
                                <option value={15}>15 minutes</option>
                                <option value={30}>30 minutes</option>
                                <option value={45}>45 minutes</option>
                                <option value={60}>60 minutes</option>
                                <option value={90}>90 minutes</option>
                                <option value={120}>120 minutes</option>
                                <option value={180}>180 minutes</option>
                              </select>
                            </div>

                            {/* Cooldown Period */}
                            <div>
                              <label className="block text-[10px] text-zinc-400 uppercase mb-1">
                                Restriction Cooldown
                              </label>
                              <select
                                value={editingApp?.cooldownMinutes ?? rule.cooldownMinutes}
                                onChange={(e) =>
                                  setEditingApp((prev) => prev && { ...prev, cooldownMinutes: Number(e.target.value) })
                                }
                                className="w-full bg-zinc-900 border border-zinc-700 text-xs text-zinc-200 rounded p-2 focus:outline-none"
                              >
                                <option value={10}>10 minutes</option>
                                <option value={15}>15 minutes</option>
                                <option value={20}>20 minutes</option>
                                <option value={30}>30 minutes</option>
                                <option value={60}>60 minutes</option>
                              </select>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2">
                            <button
                              type="button"
                              onClick={() => handleToggleMonitored(rule)}
                              className="text-xs text-zinc-400 hover:text-zinc-200 underline"
                            >
                              {rule.isMonitored ? 'Pause Monitoring' : 'Resume Monitoring'}
                            </button>
                            <button
                              type="button"
                              onClick={() => editingApp && handleSaveRule(editingApp)}
                              className="px-4 py-1.5 bg-white text-black font-semibold text-xs rounded hover:bg-zinc-200"
                            >
                              Save Settings
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: ALL INSTALLED APPLICATIONS */}
          {activeTab === 'all' && (
            <div className="space-y-1 divide-y divide-zinc-900">
              {filteredAllApps.map((app) => {
                const isMonitored = rulesMap.has(app.packageName);

                return (
                  <div
                    key={app.packageName}
                    className="py-2.5 px-3 flex items-center justify-between hover:bg-zinc-900/40 rounded transition-colors text-xs"
                  >
                    <div>
                      <div className="text-zinc-200 font-medium">{app.label}</div>
                      <div className="text-[10px] text-zinc-500">{app.packageName}</div>
                    </div>

                    <div>
                      {isMonitored ? (
                        <span className="text-[10px] text-zinc-500 uppercase">
                          Already Monitored
                        </span>
                      ) : (
                        <button
                          onClick={() => handleAddApp(app)}
                          className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs rounded font-medium transition-colors"
                        >
                          + Add Monitor
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 3: RESTRICTION HISTORY LOG */}
          {activeTab === 'history' && (
            <div className="space-y-2">
              {history.length === 0 ? (
                <div className="text-center py-12 text-zinc-500 text-xs">
                  No restrictions have been triggered yet.
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg border border-zinc-800/80 bg-zinc-950 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-zinc-300">{item.appName}</span>
                      <span className="text-[10px] text-zinc-500">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="text-zinc-400">{item.reason}</div>
                    <div className="text-[10px] text-zinc-500 font-mono">
                      Session: {item.sessionMins}m • Total Today: {item.totalMins}m
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}


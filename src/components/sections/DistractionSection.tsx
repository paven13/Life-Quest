'use client';

import React, { useState, useEffect } from 'react';
import { UrgeLog, UrgeTrigger } from '../../types';
import { 
  ShieldAlert, 
  Clock, 
  PieChart, 
  AlertCircle, 
  Smartphone, 
  CheckCircle2, 
  Wind, 
  Zap, 
  HelpCircle,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import {
  isAndroidApp,
  getDeviceInfo,
  getNativePermissions,
  requestNativePermission,
  getNativeInstagramUsage,
  triggerNativeBreathingOverlay
} from '../../lib/nativeBridge';

interface DistractionSectionProps {
  instagramUsageMinutes: number;
  instagramBudgetMinutes: number;
  urges: UrgeLog[];
  onOpenUrgeModal: () => void;
  onQuickLogInstagram: (mins: number) => void;
  onUpdateBudget: (newBudget: number) => void;
  onOpenControlCenter?: () => void;
}

export function DistractionSection({
  instagramUsageMinutes,
  instagramBudgetMinutes,
  urges,
  onOpenUrgeModal,
  onQuickLogInstagram,
  onUpdateBudget,
  onOpenControlCenter,
}: DistractionSectionProps) {
  const [customLogMins, setCustomLogMins] = useState<number>(15);
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState<number>(instagramBudgetMinutes);

  const budgetLeft = Math.max(0, instagramBudgetMinutes - instagramUsageMinutes);
  const percentUsed = Math.min(100, Math.round((instagramUsageMinutes / Math.max(1, instagramBudgetMinutes)) * 100));

  // Trigger counts breakdown
  const triggerCounts: Record<string, number> = {};
  urges.forEach((u) => {
    triggerCounts[u.trigger] = (triggerCounts[u.trigger] || 0) + 1;
  });

  const [isNative, setIsNative] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState('');
  const [nativePerms, setNativePerms] = useState({ usage: false, overlay: false, dnd: false });
  const [nativeUsage, setNativeUsage] = useState<number | null>(null);

  useEffect(() => {
    const android = isAndroidApp();
    setIsNative(android);
    if (android) {
      setDeviceInfo(getDeviceInfo());
      const perms = getNativePermissions();
      setNativePerms(perms);
      const usage = getNativeInstagramUsage();
      setNativeUsage(usage);
    }
  }, []);

  const handleSyncNativeUsage = () => {
    const usage = getNativeInstagramUsage();
    if (usage !== null) {
      setNativeUsage(usage);
      const diff = usage - instagramUsageMinutes;
      if (diff > 0) {
        onQuickLogInstagram(diff);
      }
    }
    const perms = getNativePermissions();
    setNativePerms(perms);
  };

  const handleSaveBudget = () => {
    onUpdateBudget(Number(budgetInput) || 30);
    setIsEditingBudget(false);
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Distraction & Urge Control
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Dopamine regulation • Intentional consumption • Impulse interceptor.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenControlCenter && (
            <button
              onClick={onOpenControlCenter}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-850 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/80 font-medium text-xs transition-all shadow-sm"
            >
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <span>App Control Center</span>
            </button>
          )}

          <button
            onClick={onOpenUrgeModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-950/30 hover:bg-amber-950/50 text-amber-300 border border-amber-800/60 font-medium text-xs transition-all shadow-sm"
          >
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>I Want To Scroll Now</span>
          </button>
        </div>
      </div>

      {/* NATIVE ANDROID COMPANION OR WEB PROTOCOL - Minimalist Titanium Card */}
      {isNative ? (
        <div className="p-6 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700/80 flex items-center justify-center text-white">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white">
                    Native Android Companion
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-zinc-800 text-zinc-300 border border-zinc-700">
                    APK Connected
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {deviceInfo || 'Android Device'}
                </p>
              </div>
            </div>

            <button
              onClick={handleSyncNativeUsage}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-200 text-xs font-medium transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5 text-zinc-400" />
              Sync Screen Time
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {/* Native Screen Time Counter */}
            <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800">
              <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                Instagram Tracking (UsageStatsManager)
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold font-mono text-white">
                  {nativeUsage !== null ? `${nativeUsage}m` : '0m'}
                </span>
                <span className="text-xs text-zinc-400">
                  measured today
                </span>
              </div>
              {!nativePerms.usage && (
                <button
                  onClick={() => requestNativePermission('usage')}
                  className="mt-2 text-[11px] text-amber-400 hover:underline font-medium flex items-center gap-1"
                >
                  <AlertCircle className="w-3 h-3" /> Grant Usage Access Permission
                </button>
              )}
            </div>

            {/* Native Floating Impulse Interceptor */}
            <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  Impulse Interceptor
                </span>
                <p className="text-xs text-zinc-300 mt-1">
                  2-Minute Box Breathing overlay over Instagram
                </p>
              </div>
              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => triggerNativeBreathingOverlay(120)}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs transition-all flex items-center gap-1.5 shadow-sm"
                >
                  <Wind className="w-3.5 h-3.5" /> Test Overlay
                </button>
                {!nativePerms.overlay && (
                  <button
                    onClick={() => requestNativePermission('overlay')}
                    className="text-[11px] text-zinc-400 hover:text-white underline ml-1"
                  >
                    Allow Draw Over Apps
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-zinc-400 shrink-0 mt-0.5" />
          <div className="text-xs text-zinc-300 space-y-1">
            <p className="font-semibold text-white">
              Manual Logging Protocol & Android Digital Wellbeing
            </p>
            <p className="text-zinc-400 leading-relaxed">
              Standard web browsers cannot read private Android application usage. LifeQuest relies on conscious manual reporting to build self-honesty. For hardware-level hard limits, configure an <strong>Android Digital Wellbeing App Timer</strong> set to <strong>{instagramBudgetMinutes} minutes</strong> alongside this command center.
            </p>
          </div>
        </div>
      )}

      {/* BUDGET OVERVIEW CARD */}
      <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 font-semibold">
              Today's Instagram Allowance
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className={`text-3xl font-bold font-mono ${budgetLeft === 0 ? 'text-red-400' : 'text-white'}`}>
                {budgetLeft}
              </span>
              <span className="text-xs text-zinc-400 font-mono">
                / {instagramBudgetMinutes} minutes remaining
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isEditingBudget ? (
              <button
                onClick={() => {
                  setBudgetInput(instagramBudgetMinutes);
                  setIsEditingBudget(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium border border-zinc-700"
              >
                Adjust Allowance
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min="5"
                  max="180"
                  step="5"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
                <button
                  onClick={handleSaveBudget}
                  className="px-3 py-1 rounded-lg bg-white text-black text-xs font-semibold"
                >
                  Save
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
          <div 
            className={`h-full rounded-full transition-all duration-500 ${
              percentUsed > 85 ? 'bg-red-400' : 'bg-amber-400'
            }`}
            style={{ width: `${percentUsed}%` }}
          />
        </div>

        {/* Quick Log Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="text-xs text-zinc-400 font-medium">Log Scroll Time:</span>
          
          <div className="flex flex-wrap items-center gap-2">
            {[5, 10, 15, 20].map((mins) => (
              <button
                key={mins}
                onClick={() => onQuickLogInstagram(mins)}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 font-mono font-medium border border-zinc-700/60 transition-colors"
              >
                +{mins} mins
              </button>
            ))}

            <div className="flex items-center gap-1.5 pl-2">
              <input
                type="number"
                min="1"
                max="120"
                value={customLogMins}
                onChange={(e) => setCustomLogMins(Number(e.target.value))}
                className="w-14 px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
              <button
                onClick={() => onQuickLogInstagram(customLogMins)}
                className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200 border border-zinc-700 font-medium"
              >
                Log
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* URGE TRIGGER ANALYTICS & LOG */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trigger Breakdown */}
        <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
            Urge Root Triggers
          </h3>

          <div className="space-y-3">
            {Object.keys(triggerCounts).length === 0 ? (
              <p className="text-xs text-zinc-500 py-3">No urges recorded yet.</p>
            ) : (
              Object.entries(triggerCounts).map(([trigger, count]) => {
                const pct = Math.round((count / urges.length) * 100);
                return (
                  <div key={trigger} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-300 font-medium">{trigger}</span>
                      <span className="text-zinc-400 font-mono">{count} ({pct}%)</span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                      <div className="h-full bg-zinc-200 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Urge History Feed */}
        <div className="lg:col-span-2 rpg-panel rounded-2xl p-6 border border-zinc-800/80">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-4 pb-2 border-b border-zinc-800">
            Recent Impulse Interventions ({urges.length})
          </h3>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {urges.slice(0, 8).map((u) => (
              <div 
                key={u.id}
                className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white">{u.trigger}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                      {u.choice}
                    </span>
                  </div>

                  {u.reflectionNotes && (
                    <p className="text-zinc-400 text-[11px] italic">
                      "{u.reflectionNotes}"
                    </p>
                  )}
                </div>

                <span className="text-[10px] text-zinc-500 font-mono whitespace-nowrap">
                  {new Date(u.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {urges.length === 0 && (
              <p className="text-xs text-zinc-500 text-center py-8">
                When you feel the urge to scroll, tap "I Want To Scroll Now".
              </p>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}

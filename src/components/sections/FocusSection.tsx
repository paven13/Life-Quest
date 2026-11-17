'use client';

import React, { useState, useEffect } from 'react';
import { Task, FocusSession, FocusSessionType } from '../../types';
import { playTimerDoneSound, playQuestCompleteSound } from '../../lib/audio';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  CheckCircle2, 
  Coffee, 
  AlertCircle, 
  Clock, 
  Zap, 
  ShieldCheck, 
  Sparkles,
  LifeBuoy,
  BellOff
} from 'lucide-react';
import { 
  isAndroidApp, 
  getNativePermissions, 
  requestNativePermission, 
  setNativeDnd 
} from '../../lib/nativeBridge';

interface FocusSectionProps {
  tasks: Task[];
  activeTask?: Task;
  onSelectTask: (task?: Task) => void;
  onFinishSession: (session: {
    taskId?: string;
    taskTitle: string;
    sessionType: FocusSessionType;
    durationMinutes: number;
    plannedMinutes: number;
    status: 'Completed' | 'Interrupted';
    interruptionsCount: number;
    xpAwarded: number;
  }) => void;
  soundEnabled: boolean;
}

export function FocusSection({
  tasks,
  activeTask,
  onSelectTask,
  onFinishSession,
  soundEnabled,
}: FocusSectionProps) {
  const [selectedTask, setSelectedTask] = useState<Task | undefined>(activeTask);
  const [sessionType, setSessionType] = useState<FocusSessionType>('Pomodoro (25m)');
  const [plannedMinutes, setPlannedMinutes] = useState<number>(25);
  
  const [secondsRemaining, setSecondsRemaining] = useState<number>(25 * 60);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [isBreak, setIsBreak] = useState<boolean>(false);
  const [interruptions, setInterruptions] = useState<number>(0);
  const [badDayMode, setBadDayMode] = useState<boolean>(false);

  // Android Native DND Silencing
  const [isNative, setIsNative] = useState(false);
  const [hasDnd, setHasDnd] = useState(false);

  useEffect(() => {
    const android = isAndroidApp();
    setIsNative(android);
    if (android) {
      const perms = getNativePermissions();
      setHasDnd(perms.dnd);
    }
  }, []);

  // Sync DND mode with active focus session
  useEffect(() => {
    if (isNative && hasDnd) {
      if (isActive && !isBreak) {
        setNativeDnd(true);
      } else {
        setNativeDnd(false);
      }
    }
    return () => {
      if (isNative && hasDnd) {
        setNativeDnd(false);
      }
    };
  }, [isActive, isBreak, isNative, hasDnd]);

  // Sync activeTask if prop changes
  useEffect(() => {
    if (activeTask) {
      setSelectedTask(activeTask);
    }
  }, [activeTask]);

  // Set session duration based on presets
  const handleSelectPreset = (type: FocusSessionType, mins: number) => {
    if (isActive) return;
    setSessionType(type);
    setPlannedMinutes(mins);
    setSecondsRemaining(mins * 60);
    setIsBreak(false);
  };

  // Timer countdown hook
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isActive && secondsRemaining > 0) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => prev - 1);
      }, 1000);
    } else if (isActive && secondsRemaining === 0) {
      // Session finished!
      setIsActive(false);
      playTimerDoneSound(soundEnabled);

      if (!isBreak) {
        // Award XP: 1 XP per minute planned + 10 XP bonus
        const xp = plannedMinutes + 10;
        onFinishSession({
          taskId: selectedTask?.id,
          taskTitle: selectedTask?.title || 'Undirected Deep Focus',
          sessionType,
          durationMinutes: plannedMinutes,
          plannedMinutes,
          status: 'Completed',
          interruptionsCount: interruptions,
          xpAwarded: xp,
        });

        // Prompt 5 min short break
        setIsBreak(true);
        setSecondsRemaining(5 * 60);
      } else {
        setIsBreak(false);
        setSecondsRemaining(plannedMinutes * 60);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, secondsRemaining, isBreak, plannedMinutes, selectedTask, sessionType, interruptions, soundEnabled, onFinishSession]);

  const toggleTimer = () => {
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setIsBreak(false);
    setSecondsRemaining(plannedMinutes * 60);
    setInterruptions(0);
  };

  const handleLogInterruption = () => {
    setInterruptions((prev) => prev + 1);
  };

  // Formatted display values
  const totalSeconds = isBreak ? 5 * 60 : plannedMinutes * 60;
  const progressPercent = Math.min(100, Math.round(((totalSeconds - secondsRemaining) / totalSeconds) * 100));
  const mins = Math.floor(secondsRemaining / 60);
  const secs = secondsRemaining % 60;
  const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      
      {/* SECTION HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Focus & Sprints
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Overcome procrastination via micro-sprints and notification silencing.
          </p>
        </div>

        {/* Bad-Day Emergency Protocol Toggle */}
        <button
          onClick={() => setBadDayMode(!badDayMode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
            badDayMode
              ? 'bg-zinc-800 text-white border-zinc-600 font-semibold shadow-sm'
              : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
          }`}
        >
          <LifeBuoy className="w-3.5 h-3.5 text-zinc-300" />
          <span>Low-Energy Protocol</span>
        </button>
      </div>

      {/* BAD-DAY LOW-ENERGY EMERGENCY RECOVERY BOX */}
      {badDayMode && (
        <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-zinc-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Low-Energy / High-Resistance Emergency Protocol
            </h3>
          </div>
          <p className="text-xs text-zinc-400 leading-relaxed">
            When you're exhausted or overwhelmed, large goals cause paralysis. Pick <strong>one microscopic step</strong> for just 5 minutes:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <button
              onClick={() => handleSelectPreset('Starter (5m)', 5)}
              className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-left text-xs hover:border-zinc-700 text-zinc-300 transition-colors"
            >
              <strong className="block text-white mb-0.5">Option 1:</strong> Read just 1 page or slide
            </button>
            <button
              onClick={() => handleSelectPreset('Starter (5m)', 5)}
              className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-left text-xs hover:border-zinc-700 text-zinc-300 transition-colors"
            >
              <strong className="block text-white mb-0.5">Option 2:</strong> Solve 1 easy LeetCode problem
            </button>
            <button
              onClick={() => handleSelectPreset('Starter (5m)', 5)}
              className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-left text-xs hover:border-zinc-700 text-zinc-300 transition-colors"
            >
              <strong className="block text-white mb-0.5">Option 3:</strong> Write 5 lines of code
            </button>
          </div>
        </div>
      )}

      {/* MAIN TIMER CARD - Minimalist Apple/Vercel Style */}
      <div className="rpg-panel-highlight rounded-3xl p-8 sm:p-12 border border-zinc-700/80 text-center max-w-xl mx-auto space-y-8 shadow-md">
        
        {/* Task Selection Header */}
        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-semibold px-2.5 py-1 rounded-full bg-zinc-800 border border-zinc-700">
            {isBreak ? 'REST / RECHARGE BREAK' : 'TARGET OBJECTIVE'}
          </span>

          <div className="mt-3">
            {isBreak ? (
              <h3 className="text-base font-semibold text-emerald-400 flex items-center justify-center gap-2">
                <Coffee className="w-4 h-4" /> Take a 5-Minute Breath & Water Break
              </h3>
            ) : (
              <select
                value={selectedTask?.id || ''}
                onChange={(e) => {
                  const t = tasks.find((item) => item.id === e.target.value);
                  setSelectedTask(t);
                  onSelectTask(t);
                }}
                disabled={isActive}
                className="max-w-md mx-auto w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs font-semibold text-white text-center focus:outline-none focus:border-zinc-500 transition-colors"
              >
                <option value="">-- No Specific Quest (Free Deep Focus) --</option>
                {tasks.filter((t) => t.status !== 'Completed').map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.category}] {t.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Circular Display - Clean Monochrome with Emerald Fill */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 mx-auto flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="44%"
              className="stroke-zinc-800/80 fill-none"
              strokeWidth="6"
            />
            <circle
              cx="50%"
              cy="50%"
              r="44%"
              className={`fill-none transition-all duration-1000 ${
                isBreak ? 'stroke-emerald-400' : 'stroke-white'
              }`}
              strokeWidth="6"
              strokeDasharray="276"
              strokeDashoffset={276 - (276 * progressPercent) / 100}
              strokeLinecap="round"
            />
          </svg>

          {/* Time text */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-6xl sm:text-7xl font-extralight font-mono tracking-tighter text-white">
              {timeFormatted}
            </span>
            <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mt-2 font-medium">
              {isActive ? 'In Progress' : 'Ready'}
            </span>
            {interruptions > 0 && (
              <span className="text-[11px] font-mono text-amber-400 mt-1">
                {interruptions} interruption{interruptions > 1 ? 's' : ''}
              </span>
            )}

            {isNative && hasDnd && isActive && !isBreak && (
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 mt-3 rounded-full text-[10px] font-mono font-medium bg-zinc-800 text-zinc-300 border border-zinc-700">
                <BellOff className="w-3 h-3 text-emerald-400" /> DND Silenced
              </span>
            )}

            {isNative && !hasDnd && (
              <button
                onClick={() => requestNativePermission('dnd')}
                className="mt-3 text-[10px] text-zinc-400 hover:text-white underline font-mono"
              >
                Enable Android DND Auto-Mute
              </button>
            )}
          </div>
        </div>

        {/* Presets Selector (Disabled while timer is ticking) */}
        {!isActive && !isBreak && (
          <div className="flex flex-wrap justify-center gap-2">
            {[
              { type: 'Starter (5m)' as FocusSessionType, mins: 5, label: '5m Starter' },
              { type: 'Pomodoro (25m)' as FocusSessionType, mins: 25, label: '25m Pomodoro' },
              { type: 'Deep Quest (50m)' as FocusSessionType, mins: 50, label: '50m Deep Quest' },
            ].map((p) => (
              <button
                key={p.type}
                onClick={() => handleSelectPreset(p.type, p.mins)}
                className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                  plannedMinutes === p.mins
                    ? 'bg-white text-black font-semibold shadow-sm'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        {/* Primary Timer Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={toggleTimer}
            className={`flex items-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-xs tracking-wide transition-all shadow-sm active:scale-95 ${
              isActive
                ? 'bg-zinc-800 hover:bg-zinc-700 text-amber-300 border border-zinc-700'
                : 'bg-white text-black hover:bg-zinc-200'
            }`}
          >
            {isActive ? <Pause className="w-4 h-4 fill-amber-300" /> : <Play className="w-4 h-4 fill-black" />}
            {isActive ? 'PAUSE SPRINT' : 'COMMENCE SPRINT'}
          </button>

          <button
            onClick={resetTimer}
            className="p-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 transition-colors"
            title="Reset session timer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {isActive && (
            <button
              onClick={handleLogInterruption}
              className="px-3 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white text-xs font-medium"
              title="Log an external interruption"
            >
              +1 Interruption
            </button>
          )}
        </div>

      </div>

    </div>
  );
}

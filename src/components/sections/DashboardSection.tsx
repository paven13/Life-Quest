'use client';

import React, { useState, useEffect } from 'react';
import { 
  Task, 
  TimeBlock, 
  WorkoutLog, 
  Habit, 
  UserProfile, 
  ActiveSection,
  AppSettings
} from '../../types';
import { 
  Play, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Dumbbell, 
  ShieldAlert, 
  Check, 
  ArrowRight, 
  Sparkles, 
  Zap, 
  Plus, 
  Timer,
  Compass,
  Sun,
  Moon,
  Settings
} from 'lucide-react';

interface DashboardSectionProps {
  profile: UserProfile;
  tasks: Task[];
  schedule: TimeBlock[];
  workouts: WorkoutLog[];
  habits: Habit[];
  instagramUsageMinutes: number;
  instagramBudgetMinutes: number;
  todayDateStr: string;
  settings?: AppSettings;
  onNavigate: (section: ActiveSection) => void;
  onStartFocus: (task?: Task) => void;
  onToggleTask: (taskId: string) => void;
  onToggleHabit: (habitId: string) => void;
  onCompleteWorkout: (workoutId: string) => void;
  onOpenUrgeModal: () => void;
  onQuickLogInstagram: (mins: number) => void;
}

export function DashboardSection({
  tasks,
  schedule,
  workouts,
  habits,
  instagramUsageMinutes,
  instagramBudgetMinutes,
  todayDateStr,
  settings,
  onNavigate,
  onStartFocus,
  onToggleTask,
  onToggleHabit,
  onCompleteWorkout,
  onOpenUrgeModal,
  onQuickLogInstagram,
}: DashboardSectionProps) {
  // Live real-time tick to update countdowns every second
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Filter active quests
  const activeTasks = tasks.filter((t) => t.status !== 'Completed');
  
  // Sort by priority & deadline
  const sortedQuests = [...activeTasks].sort((a, b) => {
    if (a.status === 'Overdue' && b.status !== 'Overdue') return -1;
    if (b.status === 'Overdue' && a.status !== 'Overdue') return 1;
    if (a.priority === 'Urgent' && b.priority !== 'Urgent') return -1;
    if (b.priority === 'Urgent' && a.priority !== 'Urgent') return 1;
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });

  const topPriorityQuest = sortedQuests[0];

  // Calculate live countdown for top quest
  const topQuestTimer = (() => {
    if (!topPriorityQuest) return null;
    const diffMs = new Date(topPriorityQuest.deadline).getTime() - currentTime;
    if (diffMs <= 0) {
      const absSec = Math.floor(Math.abs(diffMs) / 1000);
      const m = Math.floor(absSec / 60);
      const s = absSec % 60;
      return {
        isOverdue: true,
        text: `Overdue by ${m}m ${s}s`,
        badgeClass: 'bg-red-950 text-red-400 border-red-800 animate-pulse font-semibold',
      };
    }
    const totalSec = Math.floor(diffMs / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const text = h > 0 ? `${h}h ${String(m).padStart(2, '0')}m remaining` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} remaining`;
    return {
      isOverdue: false,
      text,
      badgeClass: diffMs < 5 * 60 * 1000 ? 'bg-amber-950/60 text-amber-300 border-amber-700/80 font-mono' : 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60 font-mono font-semibold',
    };
  })();

  // Today's workout
  const dayOfWeek = new Date().getDay();
  const todayWorkout = (workouts && workouts.length > 0)
    ? (workouts.find((w) => w.dayOfWeek === dayOfWeek) || workouts[0])
    : null;

  // Instagram usage ratio
  const igBudgetLeft = Math.max(0, instagramBudgetMinutes - instagramUsageMinutes);
  const igPercentUsed = Math.min(100, Math.round((instagramUsageMinutes / Math.max(1, instagramBudgetMinutes)) * 100));

  // Circadian Life Cycle calculation
  const currentCyclePhase = (() => {
    const now = new Date(currentTime);
    const currentMins = now.getHours() * 60 + now.getMinutes();

    const parseTimeStr = (t?: string) => {
      if (!t) return 0;
      const [h, m] = t.split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };

    const wakeMins = parseTimeStr(settings?.wakeUpTime || '07:15');
    const bedMins = parseTimeStr(settings?.bedTime || '23:30');
    const quietMins = parseTimeStr(settings?.quietHoursStart || '22:00');

    if (currentMins >= wakeMins && currentMins < wakeMins + 180) {
      return {
        name: 'Morning Ignition & Routine',
        description: 'Prime body & mind before distractions start',
        nextPhaseText: 'High Focus Block at 10:00 AM',
      };
    } else if (currentMins >= wakeMins + 180 && currentMins < 17 * 60) {
      return {
        name: 'High-Output Execution Block',
        description: 'Peak cognitive focus for tactical quests & DSA',
        nextPhaseText: 'Physical Training at 5:00 PM',
      };
    } else if (currentMins >= 17 * 60 && currentMins < 20 * 60) {
      return {
        name: 'Physical Training & Reset',
        description: 'Conquer gym & cardio protocol',
        nextPhaseText: 'Wind-Down & Review at 8:00 PM',
      };
    } else if (currentMins >= 20 * 60 && currentMins < quietMins) {
      return {
        name: 'Evening Wind-Down & Review',
        description: 'Reflect on conquered quests and prep tomorrow',
        nextPhaseText: `Quiet Hours at ${settings?.quietHoursStart || '10:00 PM'}`,
      };
    } else if (currentMins >= quietMins && currentMins < bedMins) {
      return {
        name: 'Quiet Hours (Screens Off Protocol)',
        description: 'Blue light cut off, deep sleep ramp-up',
        nextPhaseText: `Sleep target at ${settings?.bedTime || '11:30 PM'}`,
      };
    } else {
      return {
        name: 'Rest & Cellular Regeneration',
        description: 'Cellular recovery & memory consolidation',
        nextPhaseText: `Wake target at ${settings?.wakeUpTime || '07:15 AM'}`,
      };
    }
  })();

  return (
    <div className="space-y-6">

      {/* SECTION: 24-HOUR LIFE CYCLE COMMAND WIDGET */}
      <div className="rpg-panel rounded-2xl p-5 border border-zinc-800/90 bg-gradient-to-r from-zinc-900/40 via-[#121215] to-zinc-900/40 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700/80 flex items-center justify-center shrink-0 shadow-sm">
              <Compass className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                  Circadian Cycle
                </span>
                <span className="text-zinc-600">•</span>
                <span className="text-xs font-bold text-white tracking-tight">
                  {currentCyclePhase.name}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                {currentCyclePhase.description} • Next: <strong className="text-zinc-200">{currentCyclePhase.nextPhaseText}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={() => onNavigate('settings')}
              title="Configure wake/sleep times and preferences"
              className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 24h Visual Cycle Anchors */}
        <div className="mt-4 pt-3 border-t border-zinc-800/70 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-zinc-400">
          <div className="flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Wake: <strong className="text-zinc-200">{settings?.wakeUpTime || '07:15'}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Deep Work: <strong className="text-zinc-200">2-4h Block</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Quiet: <strong className="text-zinc-200">{settings?.quietHoursStart || '22:00'}</strong></span>
          </div>
          <div className="flex items-center gap-1.5">
            <Moon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>Sleep: <strong className="text-zinc-200">{settings?.bedTime || '23:30'}</strong></span>
          </div>
        </div>
      </div>
      
      {/* SECTION 1: HERO PRIMARY MISSION CARD (START NOW) - Clean Minimalist Vercel Style */}
      {topPriorityQuest ? (
        <div className="rpg-panel-highlight rounded-2xl p-6 sm:p-7 border border-zinc-700/80 shadow-md">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700 flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-zinc-400" /> Primary Directive
                </span>
                {topQuestTimer && (
                  <span className={`text-[11px] px-2.5 py-0.5 rounded-md border flex items-center gap-1.5 ${topQuestTimer.badgeClass}`}>
                    <Timer className="w-3 h-3" />
                    {topQuestTimer.text}
                  </span>
                )}
                <span className="text-xs text-zinc-400 font-mono">
                  [{topPriorityQuest.category}]
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {topPriorityQuest.title}
              </h2>

              {topPriorityQuest.description && (
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {topPriorityQuest.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-zinc-400">
                <span className="flex items-center gap-1.5 text-zinc-300">
                  <Clock className="w-3.5 h-3.5 text-zinc-400" />
                  Est. {topPriorityQuest.estimatedMinutes} mins
                </span>
                <span className="text-zinc-600">•</span>
                <span className="text-emerald-400 font-mono font-medium">
                  +{topPriorityQuest.xpReward} XP / +{topPriorityQuest.coinReward} Gold
                </span>
                {topPriorityQuest.subtasks.length > 0 && (
                  <>
                    <span className="text-zinc-600">•</span>
                    <span className="text-zinc-400">
                      Subtasks: {topPriorityQuest.subtasks.filter((s) => s.completed).length}/{topPriorityQuest.subtasks.length}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Start Now 1-Click Launch Button - Solid White Apple/Vercel Button */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={() => onStartFocus(topPriorityQuest)}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white text-black font-semibold text-xs tracking-wide hover:bg-zinc-200 shadow-sm transition-all active:scale-95 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-black" />
                START FOCUS SPRINT
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rpg-panel rounded-2xl p-8 text-center border border-zinc-800 space-y-3">
          <CheckCircle2 className="w-8 h-8 text-zinc-500 mx-auto opacity-50" />
          <div>
            <h3 className="text-base font-semibold text-white">No Active Quests</h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-md mx-auto leading-relaxed">
              Your mission log is ready. Add your first quest to begin tracking focus, earning XP, and advancing through ranks.
            </p>
          </div>
          <button
            onClick={() => onNavigate('tasks')}
            className="px-4 py-2 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add First Quest
          </button>
        </div>
      )}

      {/* SECTION 2: GRID OF CORE COMMAND PANELS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* PANEL A: TODAY'S ACTIVE QUESTS (2 COLS on desktop) */}
        <div className="lg:col-span-2 rpg-panel rounded-2xl p-6 border border-zinc-800/80">
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Active Tactical Quests ({activeTasks.length})
              </h3>
            </div>
            <button
              onClick={() => onNavigate('tasks')}
              className="text-xs text-zinc-400 hover:text-white font-medium flex items-center gap-1 transition-colors"
            >
              All Quests <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {sortedQuests.slice(0, 4).map((task) => (
              <div
                key={task.id}
                className={`p-4 rounded-xl border transition-all ${
                  task.status === 'Overdue'
                    ? 'bg-red-950/20 border-red-900/40 hover:border-red-700/60'
                    : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700'
                } flex items-start justify-between gap-4 group`}
              >
                <div className="flex items-start gap-3 flex-1">
                  <button
                    onClick={() => onToggleTask(task.id)}
                    className="mt-0.5 w-5 h-5 rounded-md border border-zinc-600 hover:border-emerald-400 flex items-center justify-center transition-colors group/btn"
                    title="Mark quest completed"
                  >
                    <Check className="w-3.5 h-3.5 text-transparent group-hover/btn:text-emerald-400" />
                  </button>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-white group-hover:text-zinc-200 transition-colors">
                        {task.title}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/60">
                        {task.category}
                      </span>
                      {task.priority === 'Urgent' && (
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-red-950 text-red-400 border border-red-900">
                          Urgent
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-zinc-500" />
                        Due {new Date(task.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="text-emerald-400 font-mono">
                        +{task.xpReward} XP
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onStartFocus(task)}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-white hover:text-black text-zinc-300 text-xs font-medium transition-all flex items-center gap-1.5 shadow-sm"
                  title="Start focus timer on this quest"
                >
                  <Play className="w-3 h-3" /> Focus
                </button>
              </div>
            ))}

            {sortedQuests.length === 0 && (
              <p className="text-xs text-zinc-500 text-center py-6">
                No active quests. Click Capture above to log a new mission.
              </p>
            )}
          </div>
        </div>

        {/* PANEL B: SIDEBAR WIDGETS (FITNESS, INSTAGRAM, HABITS) */}
        <div className="space-y-6">
          
          {/* FITNESS SCHEDULE CARD */}
          <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Dumbbell className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Daily Physical Routine
                </h3>
              </div>
              <button
                onClick={() => onNavigate('fitness')}
                className="text-xs text-zinc-400 hover:text-white font-medium"
              >
                Plan
              </button>
            </div>

            {todayWorkout ? (
              <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">
                      {todayWorkout.plannedType === 'Rest' ? 'Recovery Rest Day' : `${todayWorkout.plannedType} Protocol`}
                    </span>
                    {todayWorkout.status === 'Completed' && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-400 border border-emerald-900">
                        Done
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {todayWorkout.notes || 'Weekly physical conditioning'}
                  </p>
                </div>

                {todayWorkout.status !== 'Completed' ? (
                  <button
                    onClick={() => onCompleteWorkout(todayWorkout.id)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-emerald-500 hover:text-black text-zinc-200 text-xs font-medium border border-zinc-700 transition-all whitespace-nowrap"
                  >
                    Log Done
                  </button>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-950 border border-emerald-600 flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between gap-3 text-xs text-zinc-400">
                <span>No workout protocol scheduled for today</span>
                <button
                  onClick={() => onNavigate('fitness')}
                  className="text-xs text-emerald-400 hover:underline"
                >
                  Configure
                </button>
              </div>
            )}
          </div>

          {/* INSTAGRAM BUDGET CARD */}
          <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Instagram Budget
                </h3>
              </div>
              <button
                onClick={onOpenUrgeModal}
                className="text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                Urge?
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Remaining Today:</span>
                <span className="font-mono font-medium text-white">
                  <strong className={igBudgetLeft <= 5 ? 'text-red-400' : 'text-amber-300'}>
                    {igBudgetLeft}
                  </strong> / {instagramBudgetMinutes} mins
                </span>
              </div>

              <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    igPercentUsed > 80 ? 'bg-red-400' : 'bg-amber-400'
                  }`}
                  style={{ width: `${igPercentUsed}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-zinc-500">Quick Log:</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => onQuickLogInstagram(5)}
                    className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-300 font-mono transition-colors border border-zinc-700/60"
                  >
                    +5m
                  </button>
                  <button
                    onClick={() => onQuickLogInstagram(10)}
                    className="px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] text-zinc-300 font-mono transition-colors border border-zinc-700/60"
                  >
                    +10m
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* TODAY'S HABITS CHECKLIST */}
          <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-zinc-300" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Daily Habit Check
                </h3>
              </div>
              <button
                onClick={() => onNavigate('habits')}
                className="text-xs text-zinc-400 hover:text-white font-medium"
              >
                Streaks
              </button>
            </div>

            <div className="space-y-2">
              {habits.slice(0, 4).map((h) => {
                const isCompleted = !!h.completionHistory[todayDateStr];
                return (
                  <button
                    key={h.id}
                    onClick={() => onToggleHabit(h.id)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl bg-zinc-900/50 border border-zinc-800/80 hover:border-zinc-700 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                        isCompleted ? 'bg-emerald-500 border-emerald-400 text-black' : 'border-zinc-600 group-hover:border-zinc-400'
                      }`}>
                        {isCompleted && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                      <span className={`text-xs ${isCompleted ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                        {h.title}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono text-zinc-400">
                      {h.currentStreak}d
                    </span>
                  </button>
                );
              })}

              {habits.length === 0 && (
                <p className="text-xs text-zinc-500 py-3 text-center">
                  No habits yet. Click Streaks to add your first daily habit.
                </p>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* SECTION 3: PROGRESSION & TASK HISTORY REVIEW CARD */}
      <div 
        onClick={() => onNavigate('progress')}
        className="rpg-panel rounded-2xl p-5 border border-zinc-800/80 bg-zinc-900/30 hover:border-zinc-700 cursor-pointer transition-all flex items-center justify-between group"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-zinc-800/90 border border-zinc-700/80 flex items-center justify-center group-hover:border-emerald-500/50 transition-colors shadow-sm shrink-0">
            <Sparkles className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-white group-hover:text-emerald-300 transition-colors flex items-center gap-2">
              Progression Analytics & Retrospectives
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 font-mono">
                {tasks.filter((t) => t.status === 'Completed').length} Quests Conquered
              </span>
            </h4>
            <p className="text-xs text-zinc-400 mt-0.5">
              Review completed quest history, XP progression, weekly retrospectives, and deep work logs.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-zinc-400 group-hover:text-white font-medium shrink-0 ml-3">
          <span className="hidden sm:inline">View Review</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </div>
      </div>

    </div>
  );
}

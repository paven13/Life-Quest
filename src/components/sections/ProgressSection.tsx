'use client';

import React, { useState } from 'react';
import { Task, FocusSession, Habit, WorkoutLog, WeeklyReview, UrgeLog } from '../../types';
import { 
  BarChart3, 
  CheckCircle2, 
  Clock, 
  Dumbbell, 
  ShieldAlert, 
  Sparkles, 
  Award,
  Check
} from 'lucide-react';

interface ProgressSectionProps {
  tasks: Task[];
  focusSessions: FocusSession[];
  habits: Habit[];
  workouts: WorkoutLog[];
  urges: UrgeLog[];
  weeklyReviews: WeeklyReview[];
  onSaveWeeklyReview: (review: {
    wentWell: string;
    recurringObstacle: string;
    adjustmentNextWeek: string;
    topGoals: [string, string, string];
  }) => void;
}

export function ProgressSection({
  tasks,
  focusSessions,
  habits,
  workouts,
  urges,
  weeklyReviews,
  onSaveWeeklyReview,
}: ProgressSectionProps) {
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [wentWell, setWentWell] = useState('');
  const [recurringObstacle, setRecurringObstacle] = useState('');
  const [adjustmentNextWeek, setAdjustmentNextWeek] = useState('');
  const [goal1, setGoal1] = useState('');
  const [goal2, setGoal2] = useState('');
  const [goal3, setGoal3] = useState('');

  // Analytics computation
  const completedTasks = tasks.filter((t) => t.status === 'Completed');
  const overdueCount = tasks.filter((t) => t.status === 'Overdue').length;
  
  const totalFocusMins = focusSessions.reduce((acc, curr) => acc + curr.durationMinutes, 0);
  const completedWorkouts = workouts.filter((w) => w.status === 'Completed').length;

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wentWell.trim() || !recurringObstacle.trim()) return;

    onSaveWeeklyReview({
      wentWell: wentWell.trim(),
      recurringObstacle: recurringObstacle.trim(),
      adjustmentNextWeek: adjustmentNextWeek.trim() || 'Focus on 1 micro-task at a time',
      topGoals: [goal1.trim() || 'Academic assignments', goal2.trim() || 'Placement DSA practice', goal3.trim() || 'Consistent gym/running routine'],
    });

    setWentWell('');
    setRecurringObstacle('');
    setAdjustmentNextWeek('');
    setGoal1('');
    setGoal2('');
    setGoal3('');
    setIsReviewOpen(false);
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Progress Analytics & Review
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Real data from your actual actions • Objective feedback • Sustainable growth.
          </p>
        </div>

        <button
          onClick={() => setIsReviewOpen(!isReviewOpen)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-xs shadow-sm transition-all active:scale-95"
        >
          <Sparkles className="w-4 h-4 fill-black" />
          Conduct Weekly Review
        </button>
      </div>

      {/* CORE STAT METRICS TILES - Clean Minimalist Titanium */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Tasks Completed */}
        <div className="rpg-panel rounded-2xl p-5 border border-zinc-800/80 bg-zinc-900/40">
          <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Quests Completed</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {completedTasks.length}
          </div>
          <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
            {overdueCount} currently overdue
          </span>
        </div>

        {/* Metric 2: Total Focus Time */}
        <div className="rpg-panel rounded-2xl p-5 border border-zinc-800/80 bg-zinc-900/40">
          <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
            <Clock className="w-4 h-4 text-zinc-300" />
            <span>Total Focus Time</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {Math.floor(totalFocusMins / 60)}h {totalFocusMins % 60}m
          </div>
          <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
            {focusSessions.length} total sprints logged
          </span>
        </div>

        {/* Metric 3: Workout Split Adherence */}
        <div className="rpg-panel rounded-2xl p-5 border border-zinc-800/80 bg-zinc-900/40">
          <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
            <Dumbbell className="w-4 h-4 text-zinc-300" />
            <span>Workouts Completed</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {completedWorkouts} / 7
          </div>
          <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
            Running & Gym split
          </span>
        </div>

        {/* Metric 4: Urge Interventions */}
        <div className="rpg-panel rounded-2xl p-5 border border-zinc-800/80 bg-zinc-900/40">
          <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Urges Intercepted</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">
            {urges.length}
          </div>
          <span className="text-[10px] text-zinc-500 font-mono mt-1 block">
            Breathing & pauses applied
          </span>
        </div>
      </div>

      {/* WEEKLY REVIEW MODAL / FORM */}
      {isReviewOpen && (
        <form onSubmit={handleReviewSubmit} className="rpg-panel-highlight rounded-2xl p-6 border border-zinc-700 space-y-4 shadow-md">
          <div className="flex items-center gap-2 pb-3 border-b border-zinc-800">
            <Award className="w-5 h-5 text-zinc-300" />
            <h3 className="text-sm font-semibold text-white">
              End-of-Week Retrospective Wizard
            </h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1">
                1. What went exceptionally well this week?
              </label>
              <textarea
                required
                rows={2}
                placeholder="e.g. Consistently ran on Mon/Wed, finished DBMS assignment 2 days early..."
                value={wentWell}
                onChange={(e) => setWentWell(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1">
                2. What was the primary recurring obstacle or distraction?
              </label>
              <textarea
                required
                rows={2}
                placeholder="e.g. Scrolling Instagram reels right after getting home from college..."
                value={recurringObstacle}
                onChange={(e) => setRecurringObstacle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400 mb-1">
                3. What single tactical adjustment will you make next week?
              </label>
              <input
                type="text"
                placeholder="e.g. Put phone inside wardrobe when arriving home."
                value={adjustmentNextWeek}
                onChange={(e) => setAdjustmentNextWeek(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="space-y-2 pt-1">
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-400">
                4. Top 3 Priorities for Next Week
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Priority 1 (e.g. Finish DSA Trees)"
                  value={goal1}
                  onChange={(e) => setGoal1(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
                />
                <input
                  type="text"
                  placeholder="Priority 2 (e.g. Submit OS Lab)"
                  value={goal2}
                  onChange={(e) => setGoal2(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
                />
                <input
                  type="text"
                  placeholder="Priority 3 (e.g. 3 Gym workouts)"
                  value={goal3}
                  onChange={(e) => setGoal3(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => setIsReviewOpen(false)}
              className="px-3.5 py-1.5 rounded-lg bg-zinc-800 text-xs text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-white text-black font-semibold text-xs hover:bg-zinc-200"
            >
              Save Weekly Review
            </button>
          </div>
        </form>
      )}

      {/* COMPLETED QUESTS ARCHIVE & HISTORY */}
      <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80 space-y-4 bg-zinc-900/40">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
              Completed Quests Archive ({completedTasks.length})
            </h3>
          </div>
          <span className="text-[11px] font-mono text-zinc-500">
            Total XP: +{completedTasks.reduce((sum, t) => sum + (t.xpReward || 0), 0)} XP
          </span>
        </div>

        <div className="space-y-2.5">
          {completedTasks.map((t) => (
            <div
              key={t.id}
              className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-between gap-4 text-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-5 h-5 rounded-full bg-emerald-950 border border-emerald-600 flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <span className="font-medium text-white truncate block">
                    {t.title}
                  </span>
                  <div className="flex items-center gap-2 text-[10px] text-zinc-500 font-mono mt-0.5">
                    <span className="px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400">
                      {t.category}
                    </span>
                    {t.completedAt && (
                      <span>
                        Completed on {new Date(t.completedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })} at {new Date(t.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 font-mono shrink-0">
                <span className="text-emerald-400 text-xs font-medium">
                  +{t.xpReward} XP
                </span>
                <span className="text-amber-400 text-xs font-medium">
                  +{t.coinReward} 🪙
                </span>
              </div>
            </div>
          ))}

          {completedTasks.length === 0 && (
            <p className="text-xs text-zinc-500 py-4 text-center">
              No completed quests yet. Check off active quests to build your achievement history!
            </p>
          )}
        </div>
      </div>

      {/* HISTORICAL WEEKLY REVIEWS LIST */}
      <div className="rpg-panel rounded-2xl p-6 border border-zinc-800/80 space-y-4 bg-zinc-900/40">
        <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider pb-3 border-b border-zinc-800">
          Saved Retrospectives ({weeklyReviews.length})
        </h3>

        <div className="space-y-3">
          {weeklyReviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between text-zinc-400 font-mono">
                <span className="font-semibold text-white">Week of {rev.weekEndingDate}</span>
                <span>Focus: {rev.totalFocusMinutes}m • Quests: {rev.completedTasksCount}</span>
              </div>

              <div className="space-y-1">
                <p className="text-zinc-300">
                  <strong className="text-emerald-400 font-medium">Went Well:</strong> {rev.wentWell}
                </p>
                <p className="text-zinc-300">
                  <strong className="text-amber-300 font-medium">Obstacle:</strong> {rev.recurringObstacle}
                </p>
                <p className="text-zinc-300">
                  <strong className="text-zinc-200 font-medium">Tactical Tweak:</strong> {rev.adjustmentNextWeek}
                </p>
              </div>

              {rev.topGoals && rev.topGoals.length > 0 && (
                <div className="pt-2 border-t border-zinc-800/80 flex flex-wrap gap-1.5">
                  <span className="text-[10px] text-zinc-500 mr-1">Targets:</span>
                  {rev.topGoals.map((g, idx) => (
                    <span key={idx} className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                      {g}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}

          {weeklyReviews.length === 0 && (
            <p className="text-xs text-zinc-500 py-4 text-center">
              Complete your first week to log your first retrospective.
            </p>
          )}
        </div>
      </div>

    </div>
  );
}

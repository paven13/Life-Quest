'use client';

import React, { useState } from 'react';
import { WorkoutLog, WorkoutType } from '../../types';
import { 
  Dumbbell, 
  Footprints, 
  Moon, 
  Check, 
  Clock, 
  Calendar, 
  Award, 
  Flame, 
  RotateCcw,
  Sparkles,
  Info
} from 'lucide-react';

interface FitnessSectionProps {
  workouts: WorkoutLog[];
  onCompleteWorkout: (workoutId: string, notes?: string, duration?: number) => void;
  onSkipWorkout: (workoutId: string) => void;
}

export function FitnessSection({
  workouts,
  onCompleteWorkout,
  onSkipWorkout,
}: FitnessSectionProps) {
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(45);
  const [notes, setNotes] = useState<string>('');

  const daysLabels = ['Sunday (Rest)', 'Monday (Run)', 'Tuesday (Gym)', 'Wednesday (Run)', 'Thursday (Gym)', 'Friday (Run)', 'Saturday (Gym)'];

  const todayDayOfWeek = new Date().getDay();

  // Completed workouts count
  const completedCount = workouts.filter((w) => w.status === 'Completed').length;
  const consistencyPercent = Math.round((completedCount / 7) * 100);

  const handleOpenCompleteModal = (w: WorkoutLog) => {
    setSelectedWorkoutId(w.id);
    setDuration(w.plannedType === 'Rest' ? 0 : 45);
    setNotes(w.notes || '');
  };

  const handleSubmitComplete = () => {
    if (!selectedWorkoutId) return;
    onCompleteWorkout(selectedWorkoutId, notes.trim() || undefined, duration);
    setSelectedWorkoutId(null);
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Fitness Protocol: Running & Gym Split
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Mon/Wed/Fri Running • Tue/Thu/Sat Gym • Sunday Rest & Muscular Recovery
          </p>
        </div>

        {/* Consistency Stat */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200">
          <Award className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-mono font-medium">
            Weekly Consistency: {completedCount}/7 ({consistencyPercent}%)
          </span>
        </div>
      </div>

      {/* WEEKLY CALENDAR GRID (7 DAYS) - Clean Minimalist Titanium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
        {workouts.map((workout) => {
          const isToday = workout.dayOfWeek === todayDayOfWeek;
          const isCompleted = workout.status === 'Completed';
          const isRest = workout.plannedType === 'Rest';

          return (
            <div
              key={workout.id}
              className={`rpg-panel rounded-2xl p-4 border transition-all flex flex-col justify-between ${
                isToday
                  ? 'border-zinc-500 bg-zinc-850 shadow-sm ring-1 ring-zinc-500/50'
                  : isCompleted
                  ? 'border-zinc-800 bg-zinc-900/60'
                  : 'border-zinc-800/80 bg-zinc-900/40'
              }`}
            >
              <div>
                {/* Day Header */}
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className={`font-mono text-[11px] font-semibold ${isToday ? 'text-white' : 'text-zinc-400'}`}>
                    {daysLabels[workout.dayOfWeek].split(' ')[0]}
                  </span>
                  {isToday && (
                    <span className="text-[9px] font-mono font-semibold uppercase px-1.5 py-0.2 rounded bg-white text-black">
                      Today
                    </span>
                  )}
                </div>

                {/* Workout Type Icon & Title */}
                <div className="flex items-center gap-2.5 mb-2.5">
                  {workout.plannedType === 'Running' && (
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700/80 flex items-center justify-center">
                      <Footprints className="w-4 h-4 text-zinc-300" />
                    </div>
                  )}
                  {workout.plannedType === 'Gym' && (
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700/80 flex items-center justify-center">
                      <Dumbbell className="w-4 h-4 text-zinc-300" />
                    </div>
                  )}
                  {workout.plannedType === 'Rest' && (
                    <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700/80 flex items-center justify-center">
                      <Moon className="w-4 h-4 text-zinc-400" />
                    </div>
                  )}

                  <div>
                    <h3 className="text-xs font-semibold text-white">
                      {workout.plannedType}
                    </h3>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      {workout.date.slice(5)}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-zinc-400 line-clamp-2 min-h-[32px] leading-relaxed">
                  {workout.notes}
                </p>
              </div>

              {/* Status / Action Footer */}
              <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                {isCompleted ? (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium font-mono">
                    <Check className="w-3.5 h-3.5" />
                    <span>Done (+{isRest ? 30 : 60} XP)</span>
                  </div>
                ) : (
                  <button
                    onClick={() => handleOpenCompleteModal(workout)}
                    className="w-full py-1.5 rounded-lg bg-zinc-800 hover:bg-white hover:text-black text-zinc-200 text-xs font-medium border border-zinc-700 transition-all shadow-sm"
                  >
                    {isRest ? 'Honor Rest' : 'Log Done'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* REST DAY PHILOSOPHY & ADAPTATION NOTE */}
      <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-start gap-3">
        <Info className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
        <div className="text-xs text-zinc-300 space-y-1">
          <p className="font-semibold text-white">Recovery & Anti-Burnout Principle</p>
          <p className="text-zinc-400 leading-relaxed">
            Muscles grow and central nervous systems recover during sleep and designated rest days. Sunday rest is an active discipline, not slacking. A missed or rescheduled workout never penalizes your habits or academic streaks.
          </p>
        </div>
      </div>

      {/* LOG WORKOUT MODAL */}
      {selectedWorkoutId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="rpg-panel rounded-2xl p-6 border border-zinc-700 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-sm font-semibold text-white">
              Log Workout Completion
            </h3>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Duration (Minutes)</label>
              <input
                type="number"
                min="0"
                max="240"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Personal Notes / Performance (e.g. 5km pace, Chest & Triceps PRs)</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ran 5.2 km at 5:40/km pace or Bench 60kg 4x8..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setSelectedWorkoutId(null)}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 text-xs text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitComplete}
                className="px-4 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-zinc-200"
              >
                Claim Rewards (+60 XP, +25 Gold)
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

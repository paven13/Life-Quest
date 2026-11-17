'use client';

import React, { useState } from 'react';
import { Habit, TaskCategory } from '../../types';
import { 
  Flame, 
  Plus, 
  Check, 
  Clock, 
  Award, 
  Trash2, 
  Sparkles,
  Zap,
  Info
} from 'lucide-react';

interface HabitsSectionProps {
  habits: Habit[];
  todayDateStr: string;
  onToggleHabit: (habitId: string) => void;
  onAddHabit: (habit: {
    title: string;
    category: TaskCategory;
    targetFrequencyDays: number[];
    reminderTime?: string;
    xpPerCheck: number;
  }) => void;
  onDeleteHabit: (habitId: string) => void;
}

export function HabitsSection({
  habits,
  todayDateStr,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
}: HabitsSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('Coding');
  const [newReminder, setNewReminder] = useState('20:00');
  const [newDays, setNewDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);

  const daysShort = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  // Past 7 days dates for weekly dots
  const past7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  const handleToggleDay = (dayIndex: number) => {
    if (newDays.includes(dayIndex)) {
      setNewDays(newDays.filter((d) => d !== dayIndex));
    } else {
      setNewDays([...newDays, dayIndex]);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onAddHabit({
      title: newTitle.trim(),
      category: newCategory,
      targetFrequencyDays: newDays.length > 0 ? newDays : [0, 1, 2, 3, 4, 5, 6],
      reminderTime: newReminder || undefined,
      xpPerCheck: 20,
    });

    setNewTitle('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            Habit Matrix & Streaks
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Compound micro-consistency across Coding, Study, Fitness, and Rest boundaries.
          </p>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-xs shadow-sm transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> Add New Habit
        </button>
      </div>

      {/* ADD HABIT FORM */}
      {isAdding && (
        <form onSubmit={handleAddSubmit} className="rpg-panel rounded-2xl p-6 border border-zinc-700 space-y-4 shadow-sm">
          <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
            Construct New Daily Habit
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Habit Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Read 10 pages or 1 LeetCode Problem"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="Placements">Placements</option>
                <option value="Coding">Coding</option>
                <option value="Academics">Academics</option>
                <option value="Fitness">Fitness</option>
                <option value="Personal">Personal / Wellbeing</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-2">Scheduled Days</label>
            <div className="flex gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name, idx) => (
                <button
                  type="button"
                  key={name}
                  onClick={() => handleToggleDay(idx)}
                  className={`w-9 h-8 rounded-lg text-xs font-mono font-medium transition-all ${
                    newDays.includes(idx)
                      ? 'bg-white text-black font-semibold shadow-sm'
                      : 'bg-zinc-900 text-zinc-400 border border-zinc-800'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3.5 py-1.5 rounded-lg bg-zinc-800 text-xs text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-white text-black font-semibold text-xs hover:bg-zinc-200"
            >
              Save Habit
            </button>
          </div>
        </form>
      )}

      {/* HABIT CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {habits.map((habit) => {
          const isDoneToday = !!habit.completionHistory[todayDateStr];

          return (
            <div
              key={habit.id}
              className={`rpg-panel rounded-2xl p-5 border transition-all ${
                isDoneToday 
                  ? 'border-zinc-700 bg-zinc-900/50' 
                  : 'border-zinc-800/80 hover:border-zinc-700 bg-zinc-900/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                      {habit.category}
                    </span>
                    {habit.reminderTime && (
                      <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-zinc-500" /> {habit.reminderTime}
                      </span>
                    )}
                  </div>

                  <h3 className={`text-base font-semibold ${isDoneToday ? 'text-zinc-300' : 'text-white'}`}>
                    {habit.title}
                  </h3>
                </div>

                {/* Today's Toggle Button */}
                <button
                  onClick={() => onToggleHabit(habit.id)}
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all shadow-sm active:scale-95 ${
                    isDoneToday
                      ? 'bg-emerald-500 border-emerald-400 text-black'
                      : 'border-zinc-600 hover:border-emerald-400 text-transparent hover:text-emerald-400'
                  }`}
                  title={isDoneToday ? 'Completed today' : 'Mark completed today'}
                >
                  <Check className={`w-5 h-5 stroke-[2.5] ${isDoneToday ? 'text-black' : ''}`} />
                </button>
              </div>

              {/* Weekly History Dots - Clean GitHub Contribution Style */}
              <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-zinc-500 mr-1">7d:</span>
                  {past7Days.map((dateStr) => {
                    const filled = !!habit.completionHistory[dateStr];
                    const isToday = dateStr === todayDateStr;
                    return (
                      <div
                        key={dateStr}
                        title={`${dateStr}: ${filled ? 'Completed' : 'Missed'}`}
                        className={`w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-mono font-medium ${
                          filled
                            ? 'bg-emerald-500 text-black font-bold'
                            : 'bg-zinc-800/80 text-zinc-500 border border-zinc-700/50'
                        } ${isToday ? 'ring-1 ring-white' : ''}`}
                      >
                        {daysShort[new Date(dateStr).getDay()]}
                      </div>
                    );
                  })}
                </div>

                {/* Streak Badge */}
                <div className="flex items-center gap-1.5 text-xs font-mono font-medium text-emerald-400 bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-lg">
                  <Flame className="w-3.5 h-3.5" />
                  <span>{habit.currentStreak}d (Best: {habit.bestStreak}d)</span>
                </div>
              </div>
            </div>
          );
        })}

        {habits.length === 0 && (
          <div className="col-span-full p-10 text-center rpg-panel rounded-2xl border border-zinc-800 space-y-3">
            <Flame className="w-10 h-10 text-zinc-500 mx-auto opacity-40" />
            <div>
              <p className="text-sm text-zinc-200 font-semibold">No Habits Tracked Yet</p>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                Build your consistency matrix from scratch. Add your first daily habit to begin tracking streaks.
              </p>
            </div>
            <button
              onClick={() => setIsAdding(true)}
              className="px-4 py-2 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Add First Habit
            </button>
          </div>
        )}
      </div>

      {/* GENTLE STREAK RECOVERY PRINCIPLE */}
      <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-start gap-3">
        <Info className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
        <div className="text-xs text-zinc-300 space-y-1">
          <p className="font-semibold text-white">Gentle Streak Recovery Guarantee</p>
          <p className="text-zinc-400 leading-relaxed">
            A missed day never erases your accumulated discipline or XP. LifeQuest does not use shaming notifications or punitive resets. One missed day simply prompts an effortless 1-habit restart the next morning.
          </p>
        </div>
      </div>

    </div>
  );
}

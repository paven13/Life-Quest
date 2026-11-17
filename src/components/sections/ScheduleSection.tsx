'use client';

import React, { useState } from 'react';
import { TimeBlock, ScheduleCategory } from '../../types';
import { 
  CalendarClock, 
  Clock, 
  AlertTriangle, 
  Moon, 
  Heart, 
  Plus, 
  Trash2, 
  Info
} from 'lucide-react';

interface ScheduleSectionProps {
  schedule: TimeBlock[];
  wakeUpTime: string;
  bedTime: string;
  onAddTimeBlock: (block: {
    title: string;
    startTime: string;
    endTime: string;
    category: ScheduleCategory;
    isFixed: boolean;
  }) => void;
  onDeleteTimeBlock: (id: string) => void;
}

export function ScheduleSection({
  schedule,
  wakeUpTime,
  bedTime,
  onAddTimeBlock,
  onDeleteTimeBlock,
}: ScheduleSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStart, setNewStart] = useState('20:30');
  const [newEnd, setNewEnd] = useState('21:30');
  const [newCategory, setNewCategory] = useState<ScheduleCategory>('Study');
  const [newIsFixed, setNewIsFixed] = useState(false);

  // Helper to convert HH:mm to minutes from midnight
  const toMinutes = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  };

  // Sort schedule chronologically
  const sortedSchedule = [...schedule].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

  // Calculate daytime waking commitments (excluding sleep)
  const wakingCommittedMins = sortedSchedule
    .filter((b) => b.category !== 'Sleep')
    .reduce((acc, b) => {
      let diff = toMinutes(b.endTime) - toMinutes(b.startTime);
      if (diff < 0) diff += 24 * 60;
      return acc + diff;
    }, 0);

  // A day is overloaded if waking commitments exceed 16 hours
  const isOverloaded = wakingCommittedMins > 16 * 60;

  // Conflict detection: detect overlapping time blocks
  const conflicts: string[] = [];
  for (let i = 0; i < sortedSchedule.length; i++) {
    for (let j = i + 1; j < sortedSchedule.length; j++) {
      const a = sortedSchedule[i];
      const b = sortedSchedule[j];
      if (a.category === 'Sleep' || b.category === 'Sleep') continue;

      const aStart = toMinutes(a.startTime);
      const aEnd = toMinutes(a.endTime);
      const bStart = toMinutes(b.startTime);
      const bEnd = toMinutes(b.endTime);

      if (Math.max(aStart, bStart) < Math.min(aEnd, bEnd)) {
        conflicts.push(`"${a.title}" (${a.startTime}–${a.endTime}) overlaps with "${b.title}" (${b.startTime}–${b.endTime})`);
      }
    }
  }

  // Check if study/work runs past bedtime
  const bedTimeMins = toMinutes(bedTime);
  const lateNightWorkBlock = sortedSchedule.find((b) => {
    if (b.category === 'Study' || b.category === 'Coding' || b.category === 'Client') {
      const endMins = toMinutes(b.endTime);
      return endMins > bedTimeMins && endMins < 24 * 60;
    }
    return false;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    onAddTimeBlock({
      title: newTitle.trim(),
      startTime: newStart,
      endTime: newEnd,
      category: newCategory,
      isFixed: newIsFixed,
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
            Daily Routine & Time Budget
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Synchronized with your actual college, relationship, workout, and sleep boundaries.
          </p>
        </div>

        <button
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-xs shadow-sm transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> Add Time Block
        </button>
      </div>

      {/* OVERLOAD / CONFLICT / SLEEP PROTECTION WARNING BANNERS */}
      {conflicts.length > 0 && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-800/60 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="text-xs text-red-200 space-y-1">
            <p className="font-semibold text-red-300">Schedule Conflict Detected</p>
            {conflicts.map((c, i) => (
              <p key={i}>• {c}</p>
            ))}
          </div>
        </div>
      )}

      {isOverloaded && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-800/60 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="text-xs text-red-200 space-y-1">
            <p className="font-semibold text-red-300">Overloaded Schedule Warning</p>
            <p className="text-zinc-400">
              Your daytime commitments exceed 16 hours, leaving insufficient time for adequate sleep and transitions. Consider postponing non-urgent flexible study tasks to tomorrow.
            </p>
          </div>
        </div>
      )}

      {lateNightWorkBlock && (
        <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-800/50 flex items-start gap-3">
          <Moon className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200 space-y-1">
            <p className="font-semibold text-amber-300">Sleep Boundary Protection</p>
            <p className="text-zinc-400">
              Block <strong>"{lateNightWorkBlock.title}"</strong> ends past your target bedtime ({bedTime}). Sacrificing sleep destroys next-day cognition. Compress this session to 45 mins.
            </p>
          </div>
        </div>
      )}

      {/* ADD BLOCK FORM */}
      {isAdding && (
        <form onSubmit={handleAddSubmit} className="rpg-panel rounded-2xl p-6 border border-zinc-700 space-y-4 shadow-sm">
          <h3 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
            Create Custom Time Block
          </h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Block Title</label>
              <input
                type="text"
                required
                placeholder="e.g. DSA Revision or Project Work"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Category</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ScheduleCategory)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="Study">Study / Assignment</option>
                <option value="Coding">Coding / Placement</option>
                <option value="College">College</option>
                <option value="Relationship">Relationship</option>
                <option value="Fitness">Fitness</option>
                <option value="Client">Client</option>
                <option value="Meal">Meal / Break</option>
                <option value="Sleep">Sleep</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Start Time</label>
              <input
                type="time"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">End Time</label>
              <input
                type="time"
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-4">
              <input
                type="checkbox"
                id="isFixed"
                checked={newIsFixed}
                onChange={(e) => setNewIsFixed(e.target.checked)}
                className="rounded accent-white"
              />
              <label htmlFor="isFixed" className="text-xs text-zinc-300 font-medium cursor-pointer select-none">
                Protected Fixed (Cannot postpone)
              </label>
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
              Save Block
            </button>
          </div>
        </form>
      )}

      {/* SCHEDULE TIMELINE LIST - Clean Minimalist Titanium Cards */}
      <div className="space-y-3">
        {sortedSchedule.map((block) => {
          const isGirlfriendTime = block.category === 'Relationship';
          const isSleep = block.category === 'Sleep';

          return (
            <div
              key={block.id}
              className="rpg-panel rounded-2xl p-4 sm:p-5 border border-zinc-800/80 hover:border-zinc-700 bg-zinc-900/40 flex items-center justify-between gap-4 transition-all"
            >
              <div className="flex items-center gap-4">
                {/* Time Badge */}
                <div className="w-24 sm:w-28 font-mono text-xs font-medium shrink-0 text-zinc-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-zinc-500" />
                  <span>{block.startTime} - {block.endTime}</span>
                </div>

                {/* Title & Badge */}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                      {isGirlfriendTime && <Heart className="w-3.5 h-3.5 text-zinc-300 fill-zinc-300/30" />}
                      {isSleep && <Moon className="w-3.5 h-3.5 text-zinc-400" />}
                      {block.title}
                    </h3>

                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700/60 uppercase">
                      {block.category}
                    </span>

                    {block.isFixed ? (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-800/50 font-medium">
                        Fixed
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/60">
                        Flexible
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Delete button (only for non-essential blocks) */}
              {block.id.startsWith('custom-') && (
                <button
                  onClick={() => onDeleteTimeBlock(block.id)}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/20 transition-colors"
                  title="Remove time block"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>

    </div>
  );
}

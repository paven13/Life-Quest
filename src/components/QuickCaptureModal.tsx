'use client';

import React, { useState, useMemo } from 'react';
import { TaskCategory, TaskPriority } from '../types';
import { X, Plus, Calendar, Clock, Flag, Folder, Shield, ArrowRight, Sparkles } from 'lucide-react';

interface QuickCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTask: (task: {
    title: string;
    description?: string;
    category: TaskCategory;
    deadline: string;
    priority: TaskPriority;
    estimatedMinutes: number;
    startedAt?: string;
    scheduledStartAt?: string;
  }) => void;
}

export function QuickCaptureModal({
  isOpen,
  onClose,
  onAddTask,
}: QuickCaptureModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Coding');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(30);

  // Optional "Start Later" scheduling
  const [isStartLater, setIsStartLater] = useState(false);
  const [scheduledStartStr, setScheduledStartStr] = useState('');

  // Preset duration buttons
  const durationPresets = [15, 25, 30, 45, 60, 90];

  // Dynamic automatic calculation of deadline
  const calculatedDeadline = useMemo(() => {
    const mins = Math.max(1, Number(estimatedMinutes) || 30);
    let baseTime = Date.now();

    if (isStartLater && scheduledStartStr) {
      const parsedStart = new Date(scheduledStartStr).getTime();
      if (!isNaN(parsedStart)) {
        baseTime = parsedStart;
      }
    }

    return new Date(baseTime + mins * 60 * 1000);
  }, [estimatedMinutes, isStartLater, scheduledStartStr]);

  // Formatted string representation for the read-only preview in user's local timezone
  const formattedDeadlinePreview = useMemo(() => {
    const d = calculatedDeadline;
    const now = new Date();

    const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });

    // Compare calendar dates
    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isTomorrow =
      d.getDate() === tomorrow.getDate() &&
      d.getMonth() === tomorrow.getMonth() &&
      d.getFullYear() === tomorrow.getFullYear();

    if (isToday) {
      return `Today at ${timeStr}`;
    } else if (isTomorrow) {
      return `Tomorrow at ${timeStr}`;
    } else {
      const dateStr = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      return `${dateStr} at ${timeStr}`;
    }
  }, [calculatedDeadline]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const mins = Math.max(1, Number(estimatedMinutes) || 30);
    const deadlineIso = calculatedDeadline.toISOString();
    const nowIso = new Date().toISOString();

    const scheduledStartAt =
      isStartLater && scheduledStartStr
        ? new Date(scheduledStartStr).toISOString()
        : undefined;

    const startedAt = scheduledStartAt ? undefined : nowIso;

    onAddTask({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      deadline: deadlineIso,
      priority,
      estimatedMinutes: mins,
      startedAt,
      scheduledStartAt,
    });

    setTitle('');
    setDescription('');
    setEstimatedMinutes(30);
    setIsStartLater(false);
    setScheduledStartStr('');
    onClose();
  };

  const categories: TaskCategory[] = [
    'Academics',
    'Placements',
    'Coding',
    'Client Work',
    'Fitness',
    'Personal',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg rpg-panel rounded-2xl border border-zinc-700/80 p-6 sm:p-7 shadow-2xl text-zinc-100 bg-[#121215]">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6 pb-3 border-b border-zinc-800">
          <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700/80 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white tracking-tight">
              Capture New Quest
            </h3>
            <p className="text-xs text-zinc-400">
              Enter estimated duration. Deadline calculates automatically.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Quest Title <span className="text-emerald-400">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              placeholder="e.g. Solve LeetCode Trie problem or Write assignment"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Context / Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="Any key URLs, problem IDs, or notes..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 resize-none transition-colors"
            />
          </div>

          {/* Category & Priority Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-1">
                <Folder className="w-3.5 h-3.5 text-zinc-400" /> Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-1">
                <Flag className="w-3.5 h-3.5 text-zinc-400" /> Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
                <option value="Urgent">Urgent Priority</option>
              </select>
            </div>
          </div>

          {/* ESTIMATED DURATION (REQUIRED) + PRESETS */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                <Clock className="w-3.5 h-3.5 text-emerald-400" /> Estimated Duration (Minutes){' '}
                <span className="text-emerald-400">*</span>
              </label>
              <span className="text-[11px] font-mono text-zinc-400">
                {estimatedMinutes >= 60
                  ? `${Math.floor(estimatedMinutes / 60)}h ${estimatedMinutes % 60 ? `${estimatedMinutes % 60}m` : ''}`
                  : `${estimatedMinutes}m`}
              </span>
            </div>

            {/* Quick Preset Buttons */}
            <div className="flex flex-wrap gap-1.5">
              {durationPresets.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setEstimatedMinutes(mins)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all ${
                    estimatedMinutes === mins
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 font-semibold'
                      : 'bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>

            {/* Number Input for custom duration */}
            <input
              type="number"
              required
              min="1"
              max="1440"
              step="5"
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
            />
          </div>

          {/* READ-ONLY AUTOMATICALLY CALCULATED DEADLINE PREVIEW CARD */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-zinc-900 border border-emerald-500/30 flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 block">
                  Calculated Deadline (Local Time)
                </span>
                <span className="text-sm font-semibold text-emerald-300 font-mono">
                  {formattedDeadlinePreview}
                </span>
              </div>
            </div>
            <span className="text-[11px] font-mono text-zinc-400 px-2.5 py-1 rounded-md bg-zinc-800/80 border border-zinc-700/60 hidden sm:inline-block">
              {isStartLater ? 'Scheduled' : 'Starts Now'}
            </span>
          </div>

          {/* OPTIONAL "START LATER" TOGGLE */}
          <div className="pt-1">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800">
              <label htmlFor="startLaterToggle" className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300 select-none">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                <span>Start Later (Schedule for a future time)</span>
              </label>
              <input
                id="startLaterToggle"
                type="checkbox"
                checked={isStartLater}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setIsStartLater(checked);
                  if (checked && !scheduledStartStr) {
                    // Default to 1 hour from now formatted for datetime-local
                    const future = new Date(Date.now() + 60 * 60 * 1000);
                    future.setMinutes(future.getMinutes() - future.getTimezoneOffset());
                    setScheduledStartStr(future.toISOString().slice(0, 16));
                  }
                }}
                className="w-4 h-4 rounded accent-emerald-500 cursor-pointer"
              />
            </div>

            {isStartLater && (
              <div className="mt-2.5 p-3 rounded-xl bg-zinc-900 border border-zinc-700/80 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
                <label className="block text-[11px] font-medium text-zinc-300">
                  Scheduled Start Date & Time
                </label>
                <input
                  type="datetime-local"
                  required={isStartLater}
                  value={scheduledStartStr}
                  onChange={(e) => setScheduledStartStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
                />
                <p className="text-[11px] text-zinc-500">
                  Deadline will be automatically computed as scheduled start + {estimatedMinutes} minutes.
                </p>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-all shadow-sm active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Capture Quest
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

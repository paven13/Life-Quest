'use client';

import React, { useState, useEffect } from 'react';
import { Task, TaskCategory, TaskPriority, TaskStatus } from '../../types';
import { 
  Check, 
  Clock, 
  AlertTriangle, 
  Plus, 
  Play, 
  Pause,
  RotateCcw,
  CheckCircle2, 
  ChevronDown, 
  ChevronUp, 
  Trash2,
  Calendar,
  MoreVertical,
  Timer,
  Sparkles,
  X
} from 'lucide-react';

interface TasksSectionProps {
  tasks: Task[];
  onToggleTask: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onSnoozeTask: (taskId: string, hours: number) => void;
  onStartFocus: (task: Task) => void;
  onOpenQuickCapture: () => void;
  onExtendTask?: (taskId: string, minutes: number) => void;
  onRescheduleTask?: (taskId: string, newStartIso: string, durationMinutes: number) => void;
  onTogglePauseTask?: (taskId: string) => void;
  onNavigateToProgress?: () => void;
}

export function TasksSection({
  tasks,
  onToggleTask,
  onToggleSubtask,
  onDeleteTask,
  onSnoozeTask,
  onStartFocus,
  onOpenQuickCapture,
  onExtendTask,
  onRescheduleTask,
  onTogglePauseTask,
  onNavigateToProgress,
}: TasksSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ACTIVE');
  const [expandedSubtasks, setExpandedSubtasks] = useState<Record<string, boolean>>({});
  const [activeExtendDropdown, setActiveExtendDropdown] = useState<string | null>(null);

  // Reschedule Modal state
  const [reschedulingTask, setReschedulingTask] = useState<Task | null>(null);
  const [rescheduleDuration, setRescheduleDuration] = useState<number>(30);
  const [rescheduleStartType, setRescheduleStartType] = useState<'now' | 'later'>('now');
  const [rescheduleLaterTime, setRescheduleLaterTime] = useState<string>('');

  // Live real-time tick to update countdowns every second
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleSubtaskExpand = (taskId: string) => {
    setExpandedSubtasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const categories: (TaskCategory | 'ALL')[] = [
    'ALL',
    'Academics',
    'Placements',
    'Coding',
    'Client Work',
    'Fitness',
    'Personal',
  ];

  // Helper for computing live timer state
  const getTaskTimerStatus = (task: Task) => {
    if (task.status === 'Completed') {
      const formattedDate = task.completedAt
        ? new Date(task.completedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
        : '';
      return {
        type: 'completed' as const,
        badgeText: formattedDate ? `Completed at ${formattedDate}` : 'Completed',
        badgeClass: 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60',
      };
    }

    if (task.isPaused) {
      const remSec = task.pausedRemainingSeconds || 0;
      const mins = Math.floor(remSec / 60);
      const secs = remSec % 60;
      return {
        type: 'paused' as const,
        badgeText: `Paused (${mins}:${String(secs).padStart(2, '0')})`,
        badgeClass: 'bg-amber-950/40 text-amber-300 border-amber-800/60',
      };
    }

    if (task.scheduledStartAt && new Date(task.scheduledStartAt).getTime() > currentTime) {
      const diffMs = new Date(task.scheduledStartAt).getTime() - currentTime;
      const diffMins = Math.ceil(diffMs / 60000);
      return {
        type: 'scheduled' as const,
        badgeText: diffMins < 60 ? `Starts in ${diffMins}m` : `Starts ${new Date(task.scheduledStartAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`,
        badgeClass: 'bg-blue-950/40 text-blue-300 border-blue-800/60',
      };
    }

    const deadlineMs = new Date(task.deadline).getTime();
    const diffMs = deadlineMs - currentTime;

    if (diffMs <= 0) {
      const absSec = Math.floor(Math.abs(diffMs) / 1000);
      const hours = Math.floor(absSec / 3600);
      const mins = Math.floor((absSec % 3600) / 60);
      const secs = absSec % 60;
      let label = '';
      if (hours > 0) {
        label = `Overdue by ${hours}h ${mins}m`;
      } else if (mins > 0) {
        label = `Overdue by ${mins}m ${secs}s`;
      } else {
        label = `Overdue by ${secs}s`;
      }
      return {
        type: 'overdue' as const,
        badgeText: label,
        badgeClass: 'bg-red-950 text-red-400 border-red-800 animate-pulse font-semibold',
      };
    }

    // Active countdown
    const totalSec = Math.floor(diffMs / 1000);
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    let countdownStr = '';
    if (hours > 0) {
      countdownStr = `${hours}h ${String(mins).padStart(2, '0')}m remaining`;
    } else {
      countdownStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} remaining`;
    }

    const isLowTime = diffMs < 5 * 60 * 1000;
    return {
      type: 'active' as const,
      badgeText: countdownStr,
      badgeClass: isLowTime
        ? 'bg-amber-950/60 text-amber-300 border-amber-700/80 font-mono font-semibold'
        : 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60 font-mono font-semibold',
    };
  };

  // Filtering
  const filteredTasks = tasks.filter((t) => {
    if (selectedCategory !== 'ALL' && t.category !== selectedCategory) return false;
    if (selectedStatus === 'ACTIVE' && t.status === 'Completed') return false;
    if (selectedStatus === 'OVERDUE' && t.status !== 'Overdue') return false;
    if (selectedStatus === 'COMPLETED' && t.status !== 'Completed') return false;
    return true;
  });

  // Intelligent Sorting: Overdue first, then Urgent priority, then closest deadline
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (a.status === 'Completed' && b.status !== 'Completed') return 1;
    if (b.status === 'Completed' && a.status !== 'Completed') return -1;
    if (a.status === 'Overdue' && b.status !== 'Overdue') return -1;
    if (b.status === 'Overdue' && a.status !== 'Overdue') return 1;
    if (a.priority === 'Urgent' && b.priority !== 'Urgent') return -1;
    if (b.priority === 'Urgent' && a.priority !== 'Urgent') return 1;
    return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
  });

  const getPriorityBadgeClass = (priority: TaskPriority) => {
    switch (priority) {
      case 'Urgent': return 'bg-red-950/40 text-red-400 border-red-800/60';
      case 'High': return 'bg-amber-950/30 text-amber-300 border-amber-800/50';
      case 'Medium': return 'bg-zinc-800 text-zinc-300 border-zinc-700';
      case 'Low': return 'bg-zinc-900 text-zinc-400 border-zinc-800';
    }
  };

  const formatDeadlineDate = (iso: string) => {
    const d = new Date(iso);
    const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${dateStr} at ${timeStr}`;
  };

  const handleOpenReschedule = (task: Task) => {
    setReschedulingTask(task);
    setRescheduleDuration(task.estimatedMinutes || 30);
    setRescheduleStartType('now');
    const future = new Date(Date.now() + 60 * 60 * 1000);
    future.setMinutes(future.getMinutes() - future.getTimezoneOffset());
    setRescheduleLaterTime(future.toISOString().slice(0, 16));
  };

  const handleApplyReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reschedulingTask || !onRescheduleTask) return;

    let newStartIso = new Date().toISOString();
    if (rescheduleStartType === 'later' && rescheduleLaterTime) {
      newStartIso = new Date(rescheduleLaterTime).toISOString();
    }

    onRescheduleTask(reschedulingTask.id, newStartIso, Number(rescheduleDuration) || 30);
    setReschedulingTask(null);
  };

  return (
    <div className="space-y-6">
      
      {/* SECTION HEADER & CONTROLS */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            Quest Log & Timers
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700 font-normal">
              {tasks.filter((t) => t.status !== 'Completed').length} Active
            </span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Real-time deadline tracking, countdown timers, and prompt alerts.
          </p>
        </div>

        <button
          onClick={onOpenQuickCapture}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-xs shadow-sm transition-all active:scale-95"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> Add New Quest
        </button>
      </div>

      {/* FILTER BUTTONS */}
      <div className="flex flex-col gap-3">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ACTIVE', label: `Active (${tasks.filter((t) => t.status !== 'Completed').length})` },
              { id: 'COMPLETED', label: `Completed History (${tasks.filter((t) => t.status === 'Completed').length})` },
              { id: 'OVERDUE', label: `Overdue (${tasks.filter((t) => t.status === 'Overdue').length})` },
              { id: 'ALL', label: `All (${tasks.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedStatus(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  selectedStatus === tab.id
                    ? 'bg-zinc-800 text-white border border-zinc-700/80 shadow-sm font-semibold'
                    : 'bg-zinc-900/60 text-zinc-400 border border-zinc-800 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {onNavigateToProgress && (
            <button
              onClick={onNavigateToProgress}
              className="text-xs text-zinc-400 hover:text-emerald-400 flex items-center gap-1 font-mono transition-colors"
            >
              <span>Progression Analytics &rarr;</span>
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
                selectedCategory === cat
                  ? 'bg-zinc-200 text-black font-semibold'
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 border border-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* TASKS LIST */}
      <div className="space-y-3">
        {sortedTasks.map((task) => {
          const isCompleted = task.status === 'Completed';
          const isExpanded = !!expandedSubtasks[task.id];
          const completedSubtasksCount = task.subtasks.filter((s) => s.completed).length;
          const timerStatus = getTaskTimerStatus(task);
          const isOverdue = timerStatus.type === 'overdue';

          return (
            <div
              key={task.id}
              className={`rpg-panel rounded-2xl p-5 border transition-all ${
                isCompleted
                  ? 'opacity-50 border-zinc-800/60 bg-zinc-950/40'
                  : isOverdue
                  ? 'border-red-900/60 bg-red-950/15 ring-1 ring-red-900/30'
                  : 'border-zinc-800/80 hover:border-zinc-700 bg-zinc-900/40'
              }`}
            >
              <div className="flex flex-col lg:flex-row items-start justify-between gap-4">
                {/* Left: Checkbox & Info */}
                <div className="flex items-start gap-3.5 flex-1 w-full">
                  <button
                    onClick={() => onToggleTask(task.id)}
                    className={`mt-1 w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-500 border-emerald-400 text-black'
                        : isOverdue
                        ? 'border-red-500/80 hover:bg-red-500/20'
                        : 'border-zinc-600 hover:border-emerald-400 hover:bg-emerald-500/10'
                    }`}
                    title={isCompleted ? 'Mark incomplete' : 'Complete quest'}
                  >
                    {isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>

                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-sm sm:text-base font-semibold truncate ${
                        isCompleted ? 'line-through text-zinc-500' : 'text-white'
                      }`}>
                        {task.title}
                      </h3>

                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-400 border border-zinc-700/60">
                        {task.category}
                      </span>

                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${getPriorityBadgeClass(task.priority)}`}>
                        {task.priority}
                      </span>

                      {/* LIVE COUNTDOWN / STATUS BADGE */}
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-md border flex items-center gap-1.5 ${timerStatus.badgeClass}`}>
                        <Timer className="w-3 h-3" />
                        {timerStatus.badgeText}
                      </span>
                    </div>

                    {task.description && (
                      <p className="text-xs text-zinc-400 leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    {/* Metadata Footer */}
                    <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-zinc-400 font-mono">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        Deadline: {formatDeadlineDate(task.deadline)}
                      </span>

                      <span>•</span>

                      <span>Est: {task.estimatedMinutes}m</span>

                      {task.totalExtendedMinutes ? (
                        <>
                          <span>•</span>
                          <span className="text-amber-400">+{task.totalExtendedMinutes}m extended</span>
                        </>
                      ) : null}

                      <span>•</span>

                      <span className="text-emerald-400 font-medium">
                        +{task.xpReward} XP / +{task.coinReward} Gold
                      </span>

                      {task.subtasks.length > 0 && (
                        <button
                          onClick={() => toggleSubtaskExpand(task.id)}
                          className="flex items-center gap-1 text-zinc-300 hover:text-white underline ml-1"
                        >
                          Subtasks ({completedSubtasksCount}/{task.subtasks.length})
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex flex-wrap items-center gap-2 self-end lg:self-start w-full lg:w-auto justify-end pt-2 lg:pt-0 border-t border-zinc-800/60 lg:border-t-0">
                  {!isCompleted && (
                    <>
                      {/* Focus Sprint Launcher */}
                      <button
                        onClick={() => onStartFocus(task)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-white hover:text-black border border-zinc-700 text-zinc-200 text-xs font-medium transition-all flex items-center gap-1.5 shadow-sm"
                        title="Launch dedicated focus sprint"
                      >
                        <Play className="w-3 h-3" /> Focus
                      </button>

                      {/* Extend Time Action Pill Menu */}
                      <div className="relative">
                        <button
                          onClick={() => setActiveExtendDropdown(activeExtendDropdown === task.id ? null : task.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 text-xs transition-colors border border-zinc-700 flex items-center gap-1"
                          title="Extend quest deadline"
                        >
                          <Clock className="w-3 h-3 text-emerald-400" /> +Extend
                          <ChevronDown className="w-3 h-3 text-zinc-400" />
                        </button>

                        {activeExtendDropdown === task.id && (
                          <div className="absolute right-0 mt-1 w-36 py-1 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl z-20 animate-in fade-in duration-100">
                            <div className="px-3 py-1 text-[10px] uppercase font-mono tracking-wider text-zinc-500 border-b border-zinc-800">
                              Add More Time
                            </div>
                            {[15, 30, 60].map((mins) => (
                              <button
                                key={mins}
                                onClick={() => {
                                  onExtendTask?.(task.id, mins);
                                  setActiveExtendDropdown(null);
                                }}
                                className="w-full text-left px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors flex items-center justify-between"
                              >
                                <span>+{mins} Minutes</span>
                                <span className="text-[10px] font-mono text-zinc-500">{mins >= 60 ? '1 hr' : ''}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Pause / Resume Button */}
                      {onTogglePauseTask && (
                        <button
                          onClick={() => onTogglePauseTask(task.id)}
                          className={`p-1.5 rounded-lg border text-xs transition-colors ${
                            task.isPaused
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 hover:bg-amber-500/30'
                              : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-700'
                          }`}
                          title={task.isPaused ? 'Resume quest timer' : 'Pause quest timer'}
                        >
                          {task.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        </button>
                      )}

                      {/* Reschedule Button */}
                      <button
                        onClick={() => handleOpenReschedule(task)}
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs transition-colors border border-zinc-700/80 flex items-center gap-1"
                        title="Reschedule start or deadline"
                      >
                        <Calendar className="w-3 h-3 text-zinc-400" /> Reschedule
                      </button>
                    </>
                  )}

                  {/* Delete Button */}
                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-950/20 transition-colors"
                    title="Delete quest"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Subtasks Checklist */}
              {isExpanded && task.subtasks.length > 0 && (
                <div className="mt-3 pt-3 border-t border-zinc-800/80 space-y-2 pl-8">
                  {task.subtasks.map((sub) => (
                    <div
                      key={sub.id}
                      onClick={() => onToggleSubtask(task.id, sub.id)}
                      className="flex items-center gap-2 cursor-pointer text-xs text-zinc-300 hover:text-white group select-none"
                    >
                      <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors ${
                        sub.completed ? 'bg-emerald-500 border-emerald-400 text-black' : 'border-zinc-600 group-hover:border-zinc-400'
                      }`}>
                        {sub.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </div>
                      <span className={sub.completed ? 'line-through text-zinc-500' : ''}>
                        {sub.title}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {sortedTasks.length === 0 && (
          <div className="p-10 text-center rpg-panel rounded-2xl border border-zinc-800 space-y-3">
            <CheckCircle2 className="w-10 h-10 text-zinc-500 mx-auto opacity-40" />
            <div>
              <p className="text-sm text-zinc-200 font-semibold">No Quests in this View</p>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                No quests match the selected category and filter tab.
              </p>
            </div>
            <button
              onClick={onOpenQuickCapture}
              className="px-4 py-2 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> Add Quest
            </button>
          </div>
        )}
      </div>

      {/* RESCHEDULE MODAL */}
      {reschedulingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rpg-panel rounded-2xl border border-zinc-700/80 p-6 shadow-2xl text-zinc-100 bg-[#121215]">
            <button
              onClick={() => setReschedulingTask(null)}
              className="absolute top-5 right-5 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-zinc-800">
              <Calendar className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-base font-semibold text-white">Reschedule Quest</h3>
                <p className="text-xs text-zinc-400 truncate max-w-xs">{reschedulingTask.title}</p>
              </div>
            </div>

            <form onSubmit={handleApplyReschedule} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Start Schedule
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRescheduleStartType('now')}
                    className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                      rescheduleStartType === 'now'
                        ? 'bg-zinc-800 text-white border-zinc-600 font-semibold shadow-sm'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    Start Immediately
                  </button>
                  <button
                    type="button"
                    onClick={() => setRescheduleStartType('later')}
                    className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all ${
                      rescheduleStartType === 'later'
                        ? 'bg-zinc-800 text-white border-zinc-600 font-semibold shadow-sm'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    Schedule for Later
                  </button>
                </div>
              </div>

              {rescheduleStartType === 'later' && (
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Scheduled Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={rescheduleLaterTime}
                    onChange={(e) => setRescheduleLaterTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Estimated Duration (Minutes)
                </label>
                <input
                  type="number"
                  min="1"
                  max="1440"
                  step="5"
                  required
                  value={rescheduleDuration}
                  onChange={(e) => setRescheduleDuration(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white focus:outline-none focus:border-zinc-500"
                />
              </div>

              {/* Calculated new deadline preview */}
              <div className="p-3 rounded-xl bg-zinc-900 border border-emerald-500/30 text-xs space-y-1">
                <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-400 block">
                  New Calculated Deadline
                </span>
                <span className="text-sm font-semibold text-emerald-400 font-mono">
                  {(() => {
                    const base = rescheduleStartType === 'later' && rescheduleLaterTime
                      ? new Date(rescheduleLaterTime).getTime()
                      : Date.now();
                    const d = new Date(base + rescheduleDuration * 60 * 1000);
                    return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}`;
                  })()}
                </span>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setReschedulingTask(null)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-all shadow-sm active:scale-95"
                >
                  Confirm Reschedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { Task } from '../types';
import { playEmergencyAlarmSound } from '../lib/audio';
import { 
  AlertTriangle, 
  Check, 
  Clock, 
  Flame, 
  ShieldAlert, 
  Volume2, 
  VolumeX, 
  X, 
  ArrowRight, 
  Sparkles,
  Zap,
  RotateCcw
} from 'lucide-react';

interface DeadlineAlertModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onComplete: (taskId: string) => void;
  onExtend: (taskId: string, minutes: number) => void;
  onOpenReschedule: (task: Task) => void;
  soundEnabled: boolean;
}

export function DeadlineAlertModal({
  task,
  isOpen,
  onClose,
  onComplete,
  onExtend,
  onOpenReschedule,
  soundEnabled,
}: DeadlineAlertModalProps) {
  const [isAudioMuted, setIsAudioMuted] = useState(false);

  useEffect(() => {
    if (isOpen && soundEnabled && !isAudioMuted) {
      const stopAlarm = playEmergencyAlarmSound(true);
      return () => {
        stopAlarm();
      };
    }
  }, [isOpen, soundEnabled, isAudioMuted]);

  if (!isOpen || !task) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
      
      {/* Background Ambient Red Warning Pulse */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-950/40 via-black/80 to-black pointer-events-none" />

      <div className="relative w-full max-w-lg bg-[#0e090b] rounded-2xl border-2 border-red-500/80 shadow-[0_0_60px_rgba(239,68,68,0.35)] p-6 sm:p-8 text-zinc-100 z-10">
        
        {/* Top Controls: Sound & Close */}
        <div className="flex items-center justify-between pb-4 border-b border-red-950/80 mb-5">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
            </span>
            <span className="text-[11px] font-mono uppercase tracking-widest font-bold text-red-400">
              High-Priority Alert • Deadline Breach
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsAudioMuted(!isAudioMuted)}
              className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
              title={isAudioMuted ? 'Unmute Alarm' : 'Silence Alarm'}
            >
              {isAudioMuted ? <VolumeX className="w-4 h-4 text-zinc-500" /> : <Volume2 className="w-4 h-4 text-red-400" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
              title="Dismiss Alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hero Alert Title & Self-Development Call to Action */}
        <div className="text-center space-y-2 mb-6">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-950/80 border border-red-500/50 flex items-center justify-center shadow-lg shadow-red-950/50">
            <Flame className="w-7 h-7 text-red-400 animate-pulse" />
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight uppercase">
            Quest Deadline Reached
          </h2>
          
          <p className="text-xs sm:text-sm text-zinc-300 max-w-md mx-auto leading-relaxed">
            You made a commitment to yourself. The allocated time has expired, but your discipline doesn't break here.
            <strong className="text-white block mt-1">What is your next move?</strong>
          </p>
        </div>

        {/* Quest Info Card */}
        <div className="p-4 rounded-xl bg-zinc-950/90 border border-red-900/60 shadow-inner mb-6 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950 text-red-300 border border-red-800/80 font-bold uppercase">
              {task.category}
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              Allocated: {task.estimatedMinutes}m
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
            {task.title}
          </h3>

          {task.description && (
            <p className="text-xs text-zinc-400 line-clamp-2">
              {task.description}
            </p>
          )}

          <div className="pt-2 border-t border-zinc-900 flex items-center justify-between text-xs font-mono">
            <span className="text-red-400 font-semibold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Overdue Now
            </span>
            <span className="text-emerald-400 font-medium">
              +{task.xpReward} XP / +{task.coinReward} Gold on Completion
            </span>
          </div>
        </div>

        {/* High-Impact Actions Suite */}
        <div className="space-y-3">
          
          {/* Action 1: Complete Now (Primary Victory Option) */}
          <button
            onClick={() => {
              onComplete(task.id);
              onClose();
            }}
            className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs sm:text-sm tracking-wide transition-all shadow-lg shadow-emerald-950/50 active:scale-98 flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4 stroke-[3]" />
            I FINISHED THIS QUEST (CLAIM REWARD)
          </button>

          {/* Action 2: Extend Time Sprint Buttons */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-400 font-semibold block text-center">
              Need a Final Push? Add Tactical Sprint Time:
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[15, 30, 45].map((mins) => (
                <button
                  key={mins}
                  onClick={() => {
                    onExtend(task.id, mins);
                    onClose();
                  }}
                  className="py-2.5 px-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 hover:text-white text-xs font-mono font-semibold transition-all hover:border-amber-500/60 active:scale-95 flex items-center justify-center gap-1"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  +{mins} Mins
                </button>
              ))}
            </div>
          </div>

          {/* Action 3 & 4: Reschedule or Acknowledge */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-900">
            <button
              onClick={() => {
                onClose();
                onOpenReschedule(task);
              }}
              className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-medium border border-zinc-800 transition-colors flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
              Reschedule
            </button>

            <button
              onClick={onClose}
              className="py-2.5 px-3 rounded-xl bg-red-950/30 hover:bg-red-950/50 text-red-300 text-xs font-medium border border-red-900/40 transition-colors flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
              Acknowledge Overdue
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import { UrgeTrigger, InterventionChoice } from '../types';
import { playCalmBellSound, playCoinSound } from '../lib/audio';
import { ShieldAlert, Wind, Droplets, Zap, CheckCircle2, X } from 'lucide-react';

interface UrgeInterventionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogUrge: (trigger: UrgeTrigger, choice: InterventionChoice, notes?: string, scrolledMinutes?: number) => void;
  soundEnabled: boolean;
}

export function UrgeInterventionModal({
  isOpen,
  onClose,
  onLogUrge,
  soundEnabled,
}: UrgeInterventionModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedTrigger, setSelectedTrigger] = useState<UrgeTrigger | null>(null);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale' | 'Pause'>('Inhale');
  const [breathCount, setBreathCount] = useState(4);
  const [notes, setNotes] = useState('');
  const [scrolledMinutes, setScrolledMinutes] = useState<number>(10);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setSelectedTrigger(null);
      setNotes('');
      setScrolledMinutes(10);
      playCalmBellSound(soundEnabled);
    }
  }, [isOpen, soundEnabled]);

  // Breathing Box Timer (4s Inhale, 4s Hold, 4s Exhale, 4s Pause)
  useEffect(() => {
    if (!isOpen || step !== 2) return;

    const interval = setInterval(() => {
      setBreathCount((prev) => {
        if (prev <= 1) {
          setBreathPhase((current) => {
            if (current === 'Inhale') return 'Hold';
            if (current === 'Hold') return 'Exhale';
            if (current === 'Exhale') return 'Pause';
            return 'Inhale';
          });
          return 4;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isOpen, step]);

  if (!isOpen) return null;

  const triggers: { id: UrgeTrigger; label: string; desc: string }[] = [
    { id: 'Boredom', label: 'Boredom', desc: 'Seeking quick stimulation or dopamine' },
    { id: 'Stress', label: 'Stress / Anxiety', desc: 'Overwhelmed by college deadlines or placements' },
    { id: 'Avoidance', label: 'Task Avoidance', desc: 'The next task feels too hard or ambiguous' },
    { id: 'Habit', label: 'Muscle Memory', desc: 'Unconsciously unlocked phone without thinking' },
    { id: 'Exhaustion', label: 'Fatigue / Drain', desc: 'Low energy after a long day of lectures' },
    { id: 'Other', label: 'Other Reason', desc: 'Different context or environment' },
  ];

  const handleSelectTrigger = (trigger: UrgeTrigger) => {
    setSelectedTrigger(trigger);
    setStep(2);
  };

  const handleChooseAction = (choice: InterventionChoice) => {
    if (!selectedTrigger) return;
    
    if (choice !== 'Conscious Scroll') {
      playCoinSound(soundEnabled);
    }
    
    onLogUrge(
      selectedTrigger, 
      choice, 
      notes.trim() || undefined, 
      choice === 'Conscious Scroll' ? scrolledMinutes : undefined
    );
    setStep(3);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-zinc-950 rounded-2xl border border-zinc-800 p-6 shadow-2xl text-zinc-100">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-zinc-900">
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight">
              Impulse Interceptor
            </h3>
            <p className="text-xs text-zinc-400">
              Pause • Notice • Choose consciously without guilt
            </p>
          </div>
        </div>

        {/* STEP 1: What triggered the urge? */}
        {step === 1 && (
          <div>
            <p className="text-xs text-zinc-400 mb-4 font-medium uppercase tracking-wider">
              What is driving the urge to open Instagram right now?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {triggers.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleSelectTrigger(t.id)}
                  className="flex flex-col text-left p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-850 hover:border-zinc-700 hover:bg-zinc-900 transition-all group"
                >
                  <span className="text-sm font-semibold text-zinc-200 group-hover:text-white">
                    {t.label}
                  </span>
                  <span className="text-xs text-zinc-500 mt-1 line-clamp-1">
                    {t.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: Intervention & Options */}
        {step === 2 && (
          <div className="space-y-5">
            {/* Mindful Breathing Circle */}
            <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-zinc-900/40 border border-zinc-850 text-center">
              <div className="relative w-28 h-28 flex items-center justify-center my-2">
                <div className="absolute inset-0 rounded-full border-2 border-emerald-500/30 animate-breathe" />
                <div className="flex flex-col items-center">
                  <span className="text-[11px] uppercase font-mono tracking-widest text-emerald-400 font-semibold">
                    {breathPhase}
                  </span>
                  <span className="text-3xl font-light text-white font-mono mt-0.5">
                    {breathCount}
                  </span>
                </div>
              </div>
              <p className="text-xs text-zinc-400 max-w-xs mt-1">
                Take deep breaths to break the automated dopaminergic impulse loop.
              </p>
            </div>

            {/* Conscious Choices */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Choose your next action:
              </p>

              <button
                onClick={() => handleChooseAction('2-Min Micro Start')}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-zinc-200 hover:bg-emerald-950/40 hover:border-emerald-500/40 text-xs font-medium transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <Zap className="w-4 h-4 text-emerald-400" />
                  <span>Work on current quest for just 2 minutes</span>
                </div>
                <span className="text-[11px] font-mono bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded text-emerald-400 font-semibold">
                  +25 XP
                </span>
              </button>

              <button
                onClick={() => handleChooseAction('Cold Water Reset')}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 text-zinc-200 hover:bg-zinc-850 hover:border-zinc-700 text-xs font-medium transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <Droplets className="w-4 h-4 text-zinc-400" />
                  <span>Drink a glass of cold water & stretch</span>
                </div>
                <span className="text-[11px] font-mono bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded text-zinc-300 font-semibold">
                  +25 XP
                </span>
              </button>

              <button
                onClick={() => handleChooseAction('2-Min Box Breathing')}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 text-zinc-200 hover:bg-zinc-850 hover:border-zinc-700 text-xs font-medium transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <Wind className="w-4 h-4 text-zinc-400" />
                  <span>Complete full breathing cycle & return</span>
                </div>
                <span className="text-[11px] font-mono bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded text-zinc-300 font-semibold">
                  +25 XP
                </span>
              </button>

              {/* Non-shaming conscious scroll option */}
              <div className="pt-3 border-t border-zinc-900">
                <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                  <span>If scrolling now, set conscious timer:</span>
                  <span className="font-mono text-zinc-200 font-semibold">{scrolledMinutes} mins</span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="5"
                    max="30"
                    step="5"
                    value={scrolledMinutes}
                    onChange={(e) => setScrolledMinutes(Number(e.target.value))}
                    className="flex-1 accent-zinc-400 h-1 bg-zinc-800 rounded-lg cursor-pointer"
                  />
                  <button
                    onClick={() => handleChooseAction('Conscious Scroll')}
                    className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-xs text-zinc-300 font-medium transition-colors"
                  >
                    Log & Scroll Mindfully
                  </button>
                </div>
              </div>
            </div>

            {/* Optional reflection notes */}
            <div>
              <input
                type="text"
                placeholder="Optional brief reflection note..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-zinc-700"
              />
            </div>
          </div>
        )}

        {/* STEP 3: Completion Feedback */}
        {step === 3 && (
          <div className="text-center py-6 space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h4 className="text-base font-bold text-white tracking-tight">
                Choice Logged Without Judgment
              </h4>
              <p className="text-xs text-zinc-400 max-w-sm mx-auto mt-1 leading-relaxed">
                Every time you pause before reacting, you strengthen your executive control circuit. Keep building momentum.
              </p>
            </div>
            <button
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-white text-black font-semibold text-xs tracking-wide hover:bg-zinc-200 transition-colors shadow-sm"
            >
              Resume Command Center
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

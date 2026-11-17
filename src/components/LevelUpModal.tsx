'use client';

import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { playLevelUpSound } from '../lib/audio';
import { Award, Sparkles, Coins, Zap } from 'lucide-react';

interface LevelUpModalProps {
  isOpen: boolean;
  newLevel: number;
  onClose: () => void;
  soundEnabled: boolean;
}

export function LevelUpModal({
  isOpen,
  newLevel,
  onClose,
  soundEnabled,
}: LevelUpModalProps) {
  useEffect(() => {
    if (isOpen) {
      playLevelUpSound(soundEnabled);
      // Trigger celebratory multi-burst confetti with sophisticated titanium palette
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#FFFFFF', '#F59E0B', '#10B981', '#A1A1AA'],
      });

      const timer = setTimeout(() => {
        confetti({
          particleCount: 40,
          angle: 60,
          spread: 50,
          origin: { x: 0 },
          colors: ['#FFFFFF', '#10B981'],
        });
        confetti({
          particleCount: 40,
          angle: 120,
          spread: 50,
          origin: { x: 1 },
          colors: ['#F59E0B', '#D4D4D8'],
        });
      }, 300);

      return () => clearTimeout(timer);
    }
  }, [isOpen, soundEnabled]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
      <div className="relative w-full max-w-md bg-zinc-950 rounded-2xl p-7 text-center border border-zinc-800 shadow-2xl">
        
        {/* Glow Badge */}
        <div className="w-16 h-16 mx-auto rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4 shadow-sm">
          <Award className="w-8 h-8 text-amber-400" />
        </div>

        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 font-semibold px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800">
          Rank Promotion Achieved
        </span>

        <h2 className="text-2xl font-bold text-white mt-3 mb-1 tracking-tight">
          LEVEL {newLevel} UNLOCKED
        </h2>

        <p className="text-xs text-zinc-400 max-w-xs mx-auto mb-6 leading-relaxed">
          Your sustained consistency in the physical world has expanded your digital sovereignty.
        </p>

        {/* Level up bonus card */}
        <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-around mb-6">
          <div className="flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <div className="text-left">
              <span className="text-[10px] text-zinc-500 block font-semibold uppercase tracking-wider">Promotion Bonus</span>
              <span className="text-sm font-bold text-amber-300 font-mono">+50 Coins</span>
            </div>
          </div>

          <div className="h-7 w-px bg-zinc-800" />

          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-emerald-400" />
            <div className="text-left">
              <span className="text-[10px] text-zinc-500 block font-semibold uppercase tracking-wider">Energy Surge</span>
              <span className="text-sm font-bold text-emerald-400 font-mono">100% Full</span>
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-white text-black font-semibold text-xs tracking-wider uppercase hover:bg-zinc-200 transition-colors shadow-sm active:scale-98 flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4 text-black" />
          Claim Rank & Continue
        </button>

      </div>
    </div>
  );
}

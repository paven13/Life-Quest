'use client';

import React from 'react';
import { UserProfile } from '../types';
import { calculateLevelFromTotalXp } from '../lib/storage';
import { Shield, Coins, Flame, Award, Wifi, CloudOff, Database, AlertCircle } from 'lucide-react';

interface CharacterHUDProps {
  profile: UserProfile;
  cloudSyncEnabled: boolean;
  onOpenShop: () => void;
  onOpenProgress?: () => void;
  dbStatus?: { connected: boolean; configured: boolean; message: string };
}

export function CharacterHUD({ profile, cloudSyncEnabled, onOpenShop, onOpenProgress, dbStatus }: CharacterHUDProps) {
  const { level, currentLevelXp, nextLevelXpRequired, progressPercent } = calculateLevelFromTotalXp(profile.totalXp);

  const getRankTitle = (lvl: number) => {
    if (lvl === 0) return 'Novice Initiate';
    if (lvl < 3) return 'Recruit Operative';
    if (lvl < 6) return 'Disciplined Hunter';
    if (lvl < 10) return 'Focus Commander';
    if (lvl < 15) return 'Master of Will';
    return 'Ascended Sovereign';
  };

  return (
    <div className="w-full rpg-panel rounded-2xl p-5 sm:p-6 mb-8 border border-zinc-800/90 shadow-sm">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        
        {/* Character Title & Level Badge */}
        <div className="flex items-center gap-4">
          <div className="relative group">
            <div className="w-12 h-12 rounded-xl bg-zinc-800/90 border border-zinc-700/80 flex items-center justify-center shadow-sm">
              <Shield className="w-6 h-6 text-white" />
              <span className="absolute -bottom-1 -right-1 bg-white text-black font-extrabold text-[10px] px-1.5 py-0.2 rounded-full shadow-sm">
                L{level}
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                {profile.characterName}
              </h2>
              <span className="text-[11px] tracking-wide px-2.5 py-0.5 rounded-full bg-zinc-800/80 border border-zinc-700/80 text-zinc-300 font-medium">
                {getRankTitle(level)}
              </span>
            </div>
            <p className="text-xs text-zinc-400 flex items-center gap-2 mt-1">
              <span>Total XP: <strong className="text-zinc-200 font-medium">{profile.totalXp.toLocaleString()}</strong></span>
              <span className="text-zinc-600">•</span>
              <span className="flex items-center gap-1">
                {dbStatus?.connected ? (
                  <span className="text-emerald-400 flex items-center gap-1 text-[11px]" title={dbStatus.message}>
                    <Database className="w-3 h-3" /> MongoDB Connected
                  </span>
                ) : dbStatus?.configured ? (
                  <span className="text-amber-400 flex items-center gap-1 text-[11px]" title={dbStatus.message}>
                    <AlertCircle className="w-3 h-3" /> MongoDB Offline
                  </span>
                ) : cloudSyncEnabled ? (
                  <span className="text-emerald-400 flex items-center gap-1 text-[11px]">
                    <Wifi className="w-3 h-3" /> Cloud Synced
                  </span>
                ) : (
                  <span className="text-zinc-400 flex items-center gap-1 text-[11px]" title="Running in secure local mode. Add MONGODB_URI in .env.local for database sync.">
                    <CloudOff className="w-3 h-3" /> Local Vault
                  </span>
                )}
              </span>
            </p>
          </div>
        </div>

        {/* Level XP Progress Bar - Clean Precision Titanium */}
        <div 
          onClick={onOpenProgress}
          className={`w-full md:max-w-xs flex-1 ${onOpenProgress ? 'cursor-pointer group' : ''}`}
          title="Click to view detailed Progression Analytics & Quest History"
        >
          <div className="flex justify-between items-center text-xs mb-2">
            <span className="text-zinc-300 flex items-center gap-1.5 font-medium text-[11px] group-hover:text-emerald-400 transition-colors">
              <Award className="w-3.5 h-3.5 text-zinc-400 group-hover:text-emerald-400 transition-colors" /> Level {level} Progression
              <span className="text-[10px] text-zinc-500 group-hover:text-zinc-300 font-mono underline ml-1">Review &rarr;</span>
            </span>
            <span className="text-zinc-400 font-mono text-[11px]">
              <span className="text-white font-semibold">{currentLevelXp}</span> / {nextLevelXpRequired} XP ({progressPercent}%)
            </span>
          </div>
          
          <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800 p-0.5 group-hover:border-zinc-700 transition-colors">
            <div 
              className="h-full bg-gradient-to-r from-zinc-200 to-emerald-400 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Currency & Streaks Badges - Minimalist Titanium Pills */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          {/* Streak Counter */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-200 shadow-sm">
            <Flame className="w-4 h-4 text-emerald-400" />
            <div className="flex flex-col text-left">
              <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-semibold leading-none">Streak</span>
              <span className="text-xs font-semibold leading-tight font-mono text-zinc-200">{profile.currentStreak} Days</span>
            </div>
          </div>

          {/* Coins & Shop Trigger */}
          <button
            onClick={onOpenShop}
            title="Open Reward Shop"
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-zinc-200 hover:border-zinc-700 transition-all duration-150 group shadow-sm"
          >
            <Coins className="w-4 h-4 text-amber-400" />
            <div className="flex flex-col text-left">
              <span className="text-[9px] uppercase tracking-wider text-zinc-500 font-semibold leading-none">Gold</span>
              <span className="text-xs font-semibold leading-tight font-mono text-amber-300">{profile.coins} G</span>
            </div>
            <span className="text-[10px] bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded ml-1 group-hover:bg-white group-hover:text-black font-medium transition-colors">
              Shop
            </span>
          </button>
        </div>

      </div>
    </div>
  );
}

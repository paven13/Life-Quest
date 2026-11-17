'use client';

import React from 'react';
import { ActiveSection, Task } from '../types';
import { 
  LayoutDashboard, 
  CheckSquare, 
  CalendarClock, 
  Dumbbell, 
  ShieldAlert, 
  Flame, 
  Timer, 
  ShoppingBag, 
  BarChart3, 
  Settings, 
  Plus, 
  Shield, 
  AlertTriangle,
  Play
} from 'lucide-react';

interface NavItem {
  id: ActiveSection;
  label: string;
  icon: React.ElementType;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks & Quests', icon: CheckSquare },
  { id: 'fitness', label: 'Running & Gym', icon: Dumbbell },
  { id: 'distraction', label: 'Distraction Control', icon: ShieldAlert },
  { id: 'habits', label: 'Habits & Streaks', icon: Flame },
  { id: 'focus', label: 'Focus System', icon: Timer },
  { id: 'shop', label: 'Reward Shop', icon: ShoppingBag },
  { id: 'progress', label: 'Progress & Review', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

/* =========================================================================
   TOP COMMAND BAR (HEADER) - Apple / Vercel Minimalist Style
   ========================================================================= */
interface NavigationHeaderProps {
  onSelectSection: (section: ActiveSection) => void;
  onOpenQuickCapture: () => void;
  onOpenUrgeIntervention: () => void;
  onStartFocus: () => void;
  onOpenControlCenter?: () => void;
  overdueTasks: Task[];
  dueSoonTasks: Task[];
}

export function NavigationHeader({
  onSelectSection,
  onOpenQuickCapture,
  onOpenUrgeIntervention,
  onStartFocus,
  onOpenControlCenter,
  overdueTasks,
  dueSoonTasks,
}: NavigationHeaderProps) {
  const totalUrgentCount = overdueTasks.length + dueSoonTasks.length;

  return (
    <>
      <header className="sticky top-0 z-30 w-full bg-[#09090b]/90 backdrop-blur-xl border-b border-zinc-800/80 px-3 sm:px-6 py-2.5 sm:py-3 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3 min-w-0">
          
          {/* Logo & Brand */}
          <div 
            onClick={() => onSelectSection('dashboard')}
            className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group select-none shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700/80 flex items-center justify-center group-hover:border-zinc-500 transition-colors shadow-sm shrink-0">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-sm font-semibold tracking-tight text-white whitespace-nowrap">
                LifeQuest
              </span>
              <span className="hidden sm:inline-flex text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
                PRO
              </span>
            </div>
          </div>

          {/* Persistent In-App Reminder / Urgency Indicator */}
          {totalUrgentCount > 0 && (
            <button
              onClick={() => onSelectSection('tasks')}
              className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-red-950/30 border border-red-800/50 text-red-300 hover:bg-red-950/50 transition-all text-xs shrink-0"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              <span>
                <strong>{totalUrgentCount}</strong> {overdueTasks.length > 0 ? 'Overdue Quest' : 'Due Soon'}
              </span>
            </button>
          )}

          {/* Action Header Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Urge Intervention Action */}
            <button
              onClick={onOpenUrgeIntervention}
              title="Urge to open Instagram? Tap to interrupt the impulse."
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-amber-950/25 border border-amber-800/40 text-amber-300 hover:bg-amber-950/40 text-xs font-medium transition-all active:scale-95 shrink-0 whitespace-nowrap"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">Pause Urge</span>
              <span className="sm:hidden text-[11px]">Urge</span>
            </button>

            {/* Start Now Focus launcher */}
            <button
              onClick={onStartFocus}
              title="Launch quick focus sprint"
              className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-emerald-950/25 border border-emerald-800/40 text-emerald-300 hover:bg-emerald-950/40 text-xs font-medium transition-all active:scale-95 shrink-0 whitespace-nowrap"
            >
              <Play className="w-3 h-3 text-emerald-400 fill-emerald-400 shrink-0" />
              <span className="hidden sm:inline">Focus</span>
              <span className="sm:hidden text-[11px]">Sprint</span>
            </button>

            {/* Quick Capture Button - Crisp Apple/Vercel White Solid CTA */}
            <button
              onClick={onOpenQuickCapture}
              title="Quick capture new quest or task"
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-white text-black font-semibold hover:bg-zinc-200 text-xs shadow-sm transition-all active:scale-95 shrink-0 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
              <span className="hidden sm:inline">Capture</span>
            </button>
          </div>

        </div>
      </header>

      {/* Persistent Reminder Banner on Mobile if urgent */}
      {totalUrgentCount > 0 && (
        <div className="lg:hidden bg-red-950/40 border-b border-red-900/50 px-4 py-1.5 text-xs text-red-200 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
            {overdueTasks.length > 0 
              ? `${overdueTasks.length} Overdue tasks require action!` 
              : `${dueSoonTasks.length} tasks due shortly.`}
          </span>
          <button 
            onClick={() => onSelectSection('tasks')}
            className="text-[11px] underline font-semibold text-red-300 hover:text-white"
          >
            View
          </button>
        </div>
      )}
    </>
  );
}

/* =========================================================================
   DESKTOP SIDEBAR NAVIGATION - Clean Titanium Monochrome
   ========================================================================= */
interface NavigationSidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  overdueTasksCount: number;
}

export function NavigationSidebar({
  activeSection,
  onSelectSection,
  overdueTasksCount,
}: NavigationSidebarProps) {
  return (
    <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-zinc-800/80 bg-[#09090b] sticky top-[57px] h-[calc(100vh-57px)] p-4 overflow-y-auto select-none z-10">
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 px-3 mb-2 font-medium">
        Navigation
      </div>

      <nav className="space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const isTasks = item.id === 'tasks';

          return (
            <button
              key={item.id}
              onClick={() => onSelectSection(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-zinc-800 text-white border border-zinc-700/80 shadow-sm font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
                <span>{item.label}</span>
              </div>

              {isTasks && overdueTasksCount > 0 && (
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded-full bg-red-950 text-red-400 border border-red-800/50">
                  {overdueTasksCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sleek Minimalist Principle Note */}
      <div className="mt-auto pt-4 border-t border-zinc-800/80">
        <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80 text-xs text-zinc-400">
          <p className="font-semibold text-zinc-200 mb-1 flex items-center gap-1.5 text-[11px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Core Habit
          </p>
          <p className="text-[11px] leading-relaxed text-zinc-400">
            Action cures anxiety. Overcome the 2-minute friction to start your next quest.
          </p>
        </div>
      </div>
    </aside>
  );
}

/* =========================================================================
   MOBILE BOTTOM BAR NAVIGATION - Clean Monochrome
   ========================================================================= */
interface NavigationMobileBarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  overdueTasksCount: number;
}

export function NavigationMobileBar({
  activeSection,
  onSelectSection,
  overdueTasksCount,
}: NavigationMobileBarProps) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#09090b]/95 backdrop-blur-xl border-t border-zinc-800/80 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex justify-around items-center">
      {[
        { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
        { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: overdueTasksCount },
        { id: 'focus', label: 'Focus', icon: Timer },
        { id: 'habits', label: 'Habits', icon: Flame },
        { id: 'shop', label: 'Shop', icon: ShoppingBag },
      ].map((item) => {
        const Icon = item.icon;
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onSelectSection(item.id as ActiveSection)}
            className={`flex flex-col items-center py-1 px-2.5 rounded-lg relative transition-colors ${
              isActive ? 'text-white font-semibold' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Icon className={`w-4 h-4 mb-0.5 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
            <span className="text-[10px]">{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="absolute top-0 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500 ring-2 ring-black" />
            )}
          </button>
        );
      })}
    </nav>
  );
}

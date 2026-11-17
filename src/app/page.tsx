'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  AppState, 
  loadAppState, 
  saveAppState, 
  getTodayDateString, 
  getInitialDefaultState,
  calculateLevelFromTotalXp,
  exportAppStateAsJson,
  importAppStateFromJson
} from '../lib/storage';
import { 
  ActiveSection,
  Task, 
  TaskStatus,
  TaskCategory, 
  TaskPriority, 
  UrgeTrigger, 
  InterventionChoice, 
  FocusSessionType, 
  ShopItem, 
  ScheduleCategory 
} from '../types';
import { playQuestCompleteSound, playCoinSound } from '../lib/audio';
import {
  syncNativeWidget,
  scheduleNativeTaskAlarm,
  cancelNativeTaskAlarm,
  isAndroidApp,
  getNativePermissions,
  requestNativePermission,
} from '../lib/nativeBridge';

import { 
  NavigationHeader, 
  NavigationSidebar, 
  NavigationMobileBar 
} from '../components/Navigation';
import { CharacterHUD } from '../components/CharacterHUD';
import { QuickCaptureModal } from '../components/QuickCaptureModal';
import { UrgeInterventionModal } from '../components/UrgeInterventionModal';
import { LevelUpModal } from '../components/LevelUpModal';
import { DeadlineAlertModal } from '../components/DeadlineAlertModal';
import { AppControlCenterModal } from '../components/AppControlCenterModal';

import { DashboardSection } from '../components/sections/DashboardSection';
import { TasksSection } from '../components/sections/TasksSection';
import { FitnessSection } from '../components/sections/FitnessSection';
import { DistractionSection } from '../components/sections/DistractionSection';
import { HabitsSection } from '../components/sections/HabitsSection';
import { FocusSection } from '../components/sections/FocusSection';
import { RewardShopSection } from '../components/sections/RewardShopSection';
import { ProgressSection } from '../components/sections/ProgressSection';
import { SettingsSection } from '../components/sections/SettingsSection';
import {
  checkBackendHealth,
  fetchRemoteState,
  syncFullStateToRemote,
  createRemoteTask,
  updateRemoteTask,
  deleteRemoteTask,
  createRemoteHabit,
  toggleRemoteHabit,
  deleteRemoteHabit,
  logRemoteFocusSession,
  purchaseRemoteReward,
  BackendHealth,
} from '../lib/apiClient';
import { registerServiceWorker, sendDeadlineNotification } from '../lib/notifications';

export default function Home() {
  const [state, setState] = useState<AppState | null>(null);
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [dbHealth, setDbHealth] = useState<BackendHealth>({
    connected: false,
    configured: false,
    message: 'Checking database connection...',
  });

  // Modals state
  const [isQuickCaptureOpen, setIsQuickCaptureOpen] = useState(false);
  const [isUrgeModalOpen, setIsUrgeModalOpen] = useState(false);
  const [isControlCenterOpen, setIsControlCenterOpen] = useState(false);
  const [levelUpData, setLevelUpData] = useState<{ isOpen: boolean; level: number }>({ isOpen: false, level: 1 });
  const [deadlineAlertTask, setDeadlineAlertTask] = useState<Task | null>(null);
  const [alertedTaskIds, setAlertedTaskIds] = useState<Record<string, boolean>>({});

  // Focus section active task
  const [activeFocusTask, setActiveFocusTask] = useState<Task | undefined>(undefined);
  const [togglingTaskIds, setTogglingTaskIds] = useState<Record<string, boolean>>({});

  // Android Hardware Back Navigation Integration
  useEffect(() => {
    (window as any).__handleLifeQuestBack = () => {
      if (isControlCenterOpen) {
        setIsControlCenterOpen(false);
        return true;
      }
      if (isQuickCaptureOpen) {
        setIsQuickCaptureOpen(false);
        return true;
      }
      if (isUrgeModalOpen) {
        setIsUrgeModalOpen(false);
        return true;
      }
      if (deadlineAlertTask) {
        setDeadlineAlertTask(null);
        return true;
      }
      if (activeSection !== 'dashboard') {
        setActiveSection('dashboard');
        return true;
      }
      return false;
    };

    return () => {
      delete (window as any).__handleLifeQuestBack;
    };
  }, [isControlCenterOpen, isQuickCaptureOpen, isUrgeModalOpen, deadlineAlertTask, activeSection]);

  // Initialize and load from storage / MongoDB on client mount
  useEffect(() => {
    let isMounted = true;

    async function init() {
      // Check MongoDB backend status
      const health = await checkBackendHealth();
      if (!isMounted) return;
      setDbHealth(health);

      if (health.connected) {
        const remote = await fetchRemoteState();
        if (!isMounted) return;

        if (remote.connected && remote.initialized && remote.state) {
          // Successfully loaded from MongoDB
          const defaultFresh = getInitialDefaultState();
          const cleanState: AppState = {
            ...remote.state,
            workouts: (remote.state.workouts && remote.state.workouts.length > 0)
              ? remote.state.workouts
              : defaultFresh.workouts,
            shopItems: (remote.state.shopItems && remote.state.shopItems.length > 0)
              ? remote.state.shopItems
              : defaultFresh.shopItems,
          };
          saveAppState(cleanState);
          setState(cleanState);
          return;
        } else if (remote.connected && !remote.initialized) {
          // First-time connected to clean database: upload clean initial state
          const initial = loadAppState();
          initial.tasks = initial.tasks.filter((t) => !['task-1', 'task-2', 'task-3'].includes(t.id));
          initial.habits = initial.habits.filter((h) => !['habit-1', 'habit-2', 'habit-3'].includes(h.id));
          await syncFullStateToRemote(initial);
          setState(initial);
          return;
        }
      }

      // Safe local fallback
      const loaded = loadAppState();
      loaded.tasks = loaded.tasks.filter((t) => !['task-1', 'task-2', 'task-3'].includes(t.id));
      loaded.habits = loaded.habits.filter((h) => !['habit-1', 'habit-2', 'habit-3'].includes(h.id));
      saveAppState(loaded);
      setState(loaded);
      registerServiceWorker();
    }

    init();

    return () => {
      isMounted = false;
    };
  }, []);

  // Sync Android Home Screen Widget whenever state updates
  useEffect(() => {
    if (!state) return;
    const nextQuest = state.tasks.find((t) => t.status === 'Upcoming' || t.status === 'In Progress')?.title || 'No active quests';
    syncNativeWidget(
      state.profile.level,
      state.profile.currentStreak,
      state.profile.coins,
      nextQuest
    );
  }, [state?.profile.level, state?.profile.currentStreak, state?.profile.coins, state?.tasks]);

  // Request native Android notifications on startup if needed
  useEffect(() => {
    if (isAndroidApp()) {
      const perms = getNativePermissions();
      if (!perms.notifications) {
        requestNativePermission('notifications');
      }
    }
  }, []);

  // Sync active task deadlines with Android native AlarmManager
  useEffect(() => {
    if (!state?.tasks || !isAndroidApp()) return;
    state.tasks.forEach((task) => {
      if (task.status !== 'Completed' && !task.isPaused && task.deadline) {
        scheduleNativeTaskAlarm(task.id, task.title, task.deadline);
      }
    });
  }, [state?.tasks]);

  // Save state helper
  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      if (!prev) return null;
      const next = updater(prev);
      saveAppState(next);
      return next;
    });
  }, []);

  // Periodic deadline & notification monitoring (every 5 seconds)
  useEffect(() => {
    if (!state) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const notificationsAllowed = state.settings.notificationsEnabled ?? false;

      state.tasks.forEach((task) => {
        // Skip completed tasks
        if (task.status === 'Completed') return;

        // Skip paused tasks
        if (task.isPaused) return;

        // Skip future scheduled tasks that haven't started yet
        if (task.scheduledStartAt && new Date(task.scheduledStartAt).getTime() > now) return;

        const deadlineMs = new Date(task.deadline).getTime();
        const isPastDeadline = deadlineMs <= now;

        if (isPastDeadline) {
          // 1. Mark task Overdue if not already marked
          if (task.status !== 'Overdue') {
            if (dbHealth.connected) {
              updateRemoteTask(task.id, { status: 'Overdue' });
            }
            updateState((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, status: 'Overdue' } : t)),
            }));
          }

          // 2. High-Impact Deadline Pop-up Alert & Audio Notification (Fires once per deadline)
          if (!alertedTaskIds[task.id] && !task.notificationSent) {
            setAlertedTaskIds((prev) => ({ ...prev, [task.id]: true }));
            setDeadlineAlertTask(task);

            if (notificationsAllowed) {
              sendDeadlineNotification(task, state.settings.soundEffectsEnabled);
            }

            // Persist notificationSent = true to MongoDB & local state immediately
            if (dbHealth.connected) {
              updateRemoteTask(task.id, { notificationSent: true });
            }
            updateState((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, notificationSent: true } : t)),
            }));
          }
        }
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [state?.tasks, state?.settings.notificationsEnabled, state?.settings.soundEffectsEnabled, dbHealth.connected, updateState, alertedTaskIds]);

  // Add XP helper with Level-Up detection and anti-exploit
  const grantXp = useCallback((amount: number, reason: string) => {
    updateState((prev) => {
      const prevLevel = prev.profile.level;
      const newTotalXp = prev.profile.totalXp + amount;
      const { level: newLevel, currentLevelXp } = calculateLevelFromTotalXp(newTotalXp);

      // Check if level increased
      if (newLevel > prevLevel) {
        setLevelUpData({ isOpen: true, level: newLevel });
      }

      const newTx = {
        id: `xp-${Date.now()}`,
        amount,
        reason,
        timestamp: new Date().toISOString(),
      };

      return {
        ...prev,
        profile: {
          ...prev.profile,
          level: newLevel,
          totalXp: newTotalXp,
          currentXp: currentLevelXp,
          // Give 50 coin bonus on level up
          coins: newLevel > prevLevel ? prev.profile.coins + 50 : prev.profile.coins,
        },
        xpTransactions: [newTx, ...prev.xpTransactions],
      };
    });
  }, [updateState]);

  // Add Coins helper
  const grantCoins = useCallback((amount: number, description: string) => {
    updateState((prev) => {
      const newTx = {
        id: `coin-${Date.now()}`,
        type: 'EARNED' as const,
        amount,
        description,
        timestamp: new Date().toISOString(),
      };

      return {
        ...prev,
        profile: {
          ...prev.profile,
          coins: prev.profile.coins + amount,
        },
        coinTransactions: [newTx, ...prev.coinTransactions],
      };
    });
  }, [updateState]);

  // Spend Coins helper
  const spendCoins = useCallback((amount: number, description: string) => {
    updateState((prev) => {
      if (prev.profile.coins < amount) return prev; // Cannot afford

      const newTx = {
        id: `coin-${Date.now()}`,
        type: 'SPENT' as const,
        amount,
        description,
        timestamp: new Date().toISOString(),
      };

      return {
        ...prev,
        profile: {
          ...prev.profile,
          coins: prev.profile.coins - amount,
        },
        coinTransactions: [newTx, ...prev.coinTransactions],
      };
    });
  }, [updateState]);

  // TASK HANDLERS
  const handleToggleTask = useCallback(async (taskId: string) => {
    if (togglingTaskIds[taskId]) return; // Debounce / prevent race condition

    let targetTask: Task | undefined;
    setState((curr) => {
      targetTask = curr?.tasks.find((t) => t.id === taskId);
      return curr;
    });

    if (!targetTask) return;

    const isBecomingCompleted = targetTask.status !== 'Completed';
    const updatedStatus: TaskStatus = isBecomingCompleted ? 'Completed' : 'In Progress';
    const nowIso = new Date().toISOString();

    setTogglingTaskIds((prev) => ({ ...prev, [taskId]: true }));

    try {
      let savedTaskFromRemote: Task | null = null;
      let awardedXpFromRemote = 0;
      let awardedCoinsFromRemote = 0;

      // 1. If backend is configured, save to MongoDB FIRST
      if (dbHealth.connected) {
        const res = await updateRemoteTask(taskId, {
          status: updatedStatus,
          rewardClaimed: isBecomingCompleted ? true : targetTask.rewardClaimed,
          completedAt: isBecomingCompleted ? nowIso : undefined,
        });

        if (!res || !res.success) {
          alert(res?.error ? `Failed to update quest status: ${res.error}` : 'Connection error: could not save quest status to database.');
          return;
        }

        if (res.task) {
          savedTaskFromRemote = res.task;
        }
        if (res.rewards) {
          awardedXpFromRemote = res.rewards.xpAwarded || 0;
          awardedCoinsFromRemote = res.rewards.coinsAwarded || 0;
        }
      }

      // 2. Play sound and grant XP/coins on client ONLY if reward was never claimed before!
      const shouldAward = isBecomingCompleted && !targetTask.rewardClaimed;
      if (shouldAward) {
        playQuestCompleteSound(state?.settings.soundEffectsEnabled ?? true);
        const xpAmount = awardedXpFromRemote > 0 ? awardedXpFromRemote : targetTask.xpReward;
        const coinsAmount = awardedCoinsFromRemote > 0 ? awardedCoinsFromRemote : targetTask.coinReward;
        grantXp(xpAmount, `Completed quest: ${targetTask.title}`);
        grantCoins(coinsAmount, `Completed quest: ${targetTask.title}`);
      }

      // 3. Update the UI state ONLY after successful save
      updateState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => {
          if (t.id === taskId) {
            return savedTaskFromRemote || {
              ...t,
              status: updatedStatus,
              rewardClaimed: isBecomingCompleted ? true : t.rewardClaimed,
              completedAt: isBecomingCompleted ? nowIso : undefined,
            };
          }
          return t;
        }),
      }));

      // Update Native Android background alarm
      if (isBecomingCompleted) {
        cancelNativeTaskAlarm(taskId);
      } else {
        scheduleNativeTaskAlarm(taskId, targetTask.title, targetTask.deadline);
      }
    } catch (err) {
      console.error('Failed to toggle task:', err);
      alert('An unexpected error occurred while saving the quest.');
    } finally {
      setTogglingTaskIds((prev) => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    }
  }, [togglingTaskIds, dbHealth.connected, state?.settings.soundEffectsEnabled, grantXp, grantCoins, updateState]);

  const handleToggleSubtask = useCallback(async (taskId: string, subtaskId: string) => {
    let updatedSubtasks: any[] = [];
    setState((curr) => {
      const task = curr?.tasks.find((t) => t.id === taskId);
      if (task) {
        updatedSubtasks = task.subtasks.map((st) =>
          st.id === subtaskId ? { ...st, completed: !st.completed } : st
        );
      }
      return curr;
    });

    if (dbHealth.connected && updatedSubtasks.length > 0) {
      await updateRemoteTask(taskId, { subtasks: updatedSubtasks });
    }

    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, completed: !st.completed } : st
              ),
            }
          : t
      ),
    }));
  }, [dbHealth.connected, updateState]);

  const handleDeleteTask = useCallback(async (taskId: string) => {
    if (dbHealth.connected) {
      const ok = await deleteRemoteTask(taskId);
      if (!ok) {
        alert('Failed to delete quest from database. Please check your connection.');
        return;
      }
    }
    cancelNativeTaskAlarm(taskId);
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }, [dbHealth.connected, updateState]);

  const handleSnoozeTask = useCallback(async (taskId: string, hours: number) => {
    let targetTask: Task | undefined;
    setState((curr) => {
      targetTask = curr?.tasks.find((t) => t.id === taskId);
      return curr;
    });
    if (!targetTask) return;

    const newDeadline = new Date(new Date(targetTask.deadline).getTime() + hours * 60 * 60 * 1000).toISOString();

    if (dbHealth.connected) {
      const res = await updateRemoteTask(taskId, { deadline: newDeadline, status: 'Upcoming' });
      if (!res) {
        alert('Failed to snooze quest in database.');
        return;
      }
    }

    scheduleNativeTaskAlarm(taskId, targetTask.title, newDeadline);
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, deadline: newDeadline, status: 'Upcoming' } : t
      ),
    }));
  }, [dbHealth.connected, updateState]);

  const handleExtendTask = useCallback(async (taskId: string, extraMinutes: number) => {
    let targetTask: Task | undefined;
    setState((curr) => {
      targetTask = curr?.tasks.find((t) => t.id === taskId);
      return curr;
    });
    if (!targetTask) return;

    const currentDeadlineMs = new Date(targetTask.deadline).getTime();
    const baseMs = Math.max(currentDeadlineMs, Date.now());
    const newDeadlineIso = new Date(baseMs + extraMinutes * 60 * 1000).toISOString();
    const newEst = (targetTask.estimatedMinutes || 30) + extraMinutes;
    const newTotalExtended = (targetTask.totalExtendedMinutes || 0) + extraMinutes;
    const newCount = (targetTask.timeExtensionsCount || 0) + 1;
    const newStatus: TaskStatus = targetTask.status === 'Overdue' ? 'In Progress' : targetTask.status;

    if (dbHealth.connected) {
      await updateRemoteTask(taskId, {
        extendMinutes: extraMinutes,
      });
    }

    scheduleNativeTaskAlarm(taskId, targetTask.title, newDeadlineIso);
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              deadline: newDeadlineIso,
              estimatedMinutes: newEst,
              totalExtendedMinutes: newTotalExtended,
              timeExtensionsCount: newCount,
              notificationSent: false, // Reset so they get notified at the new deadline
              status: newStatus,
            }
          : t
      ),
    }));
  }, [dbHealth.connected, updateState]);

  const handleRescheduleTask = useCallback(async (taskId: string, newStartIso: string, durationMinutes: number) => {
    let targetTask: Task | undefined;
    setState((curr) => {
      targetTask = curr?.tasks.find((t) => t.id === taskId);
      return curr;
    });

    const isFuture = new Date(newStartIso).getTime() > Date.now();
    const newDeadlineIso = new Date(new Date(newStartIso).getTime() + durationMinutes * 60 * 1000).toISOString();
    const newStatus: TaskStatus = isFuture ? 'Upcoming' : 'In Progress';

    if (dbHealth.connected) {
      await updateRemoteTask(taskId, {
        startedAt: isFuture ? undefined : newStartIso,
        scheduledStartAt: isFuture ? newStartIso : undefined,
        estimatedMinutes: durationMinutes,
        deadline: newDeadlineIso,
        status: newStatus,
        notificationSent: false,
      });
    }

    scheduleNativeTaskAlarm(taskId, targetTask?.title || 'Quest', newDeadlineIso);
    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              startedAt: isFuture ? undefined : newStartIso,
              scheduledStartAt: isFuture ? newStartIso : undefined,
              estimatedMinutes: durationMinutes,
              deadline: newDeadlineIso,
              status: newStatus,
              notificationSent: false,
            }
          : t
      ),
    }));
  }, [dbHealth.connected, updateState]);

  const handleTogglePauseTask = useCallback(async (taskId: string) => {
    let targetTask: Task | undefined;
    setState((curr) => {
      targetTask = curr?.tasks.find((t) => t.id === taskId);
      return curr;
    });
    if (!targetTask || targetTask.status === 'Completed') return;

    const now = Date.now();
    let updates: Partial<Task> = {};

    if (!targetTask.isPaused) {
      // Pause: calculate remaining seconds and store
      const remainingSec = Math.max(0, Math.floor((new Date(targetTask.deadline).getTime() - now) / 1000));
      updates = {
        isPaused: true,
        pausedRemainingSeconds: remainingSec,
      };
      cancelNativeTaskAlarm(taskId);
    } else {
      // Resume: push deadline forward by remaining seconds
      const remSec = targetTask.pausedRemainingSeconds || 0;
      const newDeadline = new Date(now + remSec * 1000).toISOString();
      updates = {
        isPaused: false,
        pausedRemainingSeconds: undefined,
        deadline: newDeadline,
      };
      scheduleNativeTaskAlarm(taskId, targetTask.title, newDeadline);
    }

    if (dbHealth.connected) {
      await updateRemoteTask(taskId, updates);
    }

    updateState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t)),
    }));
  }, [dbHealth.connected, updateState]);

  const handleAddTask = useCallback(async (newTask: {
    title: string;
    description?: string;
    category: TaskCategory;
    deadline: string;
    priority: TaskPriority;
    estimatedMinutes: number;
    startedAt?: string;
    scheduledStartAt?: string;
  }) => {
    const isFuture = newTask.scheduledStartAt && new Date(newTask.scheduledStartAt).getTime() > Date.now();

    const task: Task = {
      id: `task-${Date.now()}`,
      ...newTask,
      subtasks: [],
      reminderMinutesBefore: 15,
      status: isFuture ? 'Upcoming' : 'In Progress',
      rewardClaimed: false,
      xpReward: newTask.priority === 'Urgent' ? 70 : newTask.priority === 'High' ? 50 : 35,
      coinReward: newTask.priority === 'Urgent' ? 25 : newTask.priority === 'High' ? 20 : 15,
      createdAt: new Date().toISOString(),
      startedAt: newTask.startedAt,
      scheduledStartAt: newTask.scheduledStartAt,
      notificationSent: false,
      timeExtensionsCount: 0,
      totalExtendedMinutes: 0,
      isPaused: false,
    };

    if (dbHealth.connected) {
      const savedTask = await createRemoteTask(task);
      if (!savedTask) {
        alert('Failed to save quest to database. Please check your connection.');
        return;
      }
    }

    scheduleNativeTaskAlarm(task.id, task.title, task.deadline);
    updateState((prev) => ({
      ...prev,
      tasks: [task, ...prev.tasks],
    }));
  }, [dbHealth.connected, updateState]);

  // WORKOUT HANDLERS
  const handleCompleteWorkout = useCallback((workoutId: string, notes?: string, duration?: number) => {
    updateState((prev) => {
      const workout = prev.workouts.find((w) => w.id === workoutId);
      if (!workout || workout.status === 'Completed') return prev;

      const isRest = workout.plannedType === 'Rest';
      const xp = isRest ? 30 : 60;
      const coins = isRest ? 10 : 25;

      playQuestCompleteSound(prev.settings.soundEffectsEnabled);
      setTimeout(() => {
        grantXp(xp, `Completed ${workout.plannedType} workout session`);
        grantCoins(coins, `Completed ${workout.plannedType} workout session`);
      }, 100);

      return {
        ...prev,
        workouts: prev.workouts.map((w) =>
          w.id === workoutId
            ? {
                ...w,
                status: 'Completed',
                notes: notes || w.notes,
                durationMinutes: duration !== undefined ? duration : w.durationMinutes,
                xpAwarded: xp,
                coinsAwarded: coins,
                completedAt: new Date().toISOString(),
              }
            : w
        ),
      };
    });
  }, [grantXp, grantCoins, updateState]);

  // HABIT HANDLERS
  const handleToggleHabit = useCallback((habitId: string) => {
    const today = getTodayDateString();
    toggleRemoteHabit(habitId, today).catch(() => {});

    updateState((prev) => {
      const habit = prev.habits.find((h) => h.id === habitId);
      if (!habit) return prev;

      const wasDone = !!habit.completionHistory[today];
      const isNowDone = !wasDone;

      if (isNowDone) {
        playQuestCompleteSound(prev.settings.soundEffectsEnabled);
        setTimeout(() => {
          grantXp(habit.xpPerCheck, `Practiced habit: ${habit.title}`);
        }, 100);
      }

      const newHistory = { ...habit.completionHistory, [today]: isNowDone };
      const newStreak = isNowDone ? habit.currentStreak + 1 : Math.max(0, habit.currentStreak - 1);
      const newBest = Math.max(habit.bestStreak, newStreak);

      return {
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === habitId
            ? {
                ...h,
                completionHistory: newHistory,
                currentStreak: newStreak,
                bestStreak: newBest,
              }
            : h
        ),
      };
    });
  }, [grantXp, updateState]);

  const handleAddHabit = useCallback((newH: {
    title: string;
    category: TaskCategory;
    targetFrequencyDays: number[];
    reminderTime?: string;
    xpPerCheck: number;
  }) => {
    const habitToCreate = {
      id: `habit-${Date.now()}`,
      ...newH,
      currentStreak: 0,
      bestStreak: 0,
      completionHistory: {},
    };

    createRemoteHabit(habitToCreate).catch(() => {});

    updateState((prev) => ({
      ...prev,
      habits: [...prev.habits, habitToCreate],
    }));
  }, [updateState]);

  const handleDeleteHabit = useCallback((habitId: string) => {
    deleteRemoteHabit(habitId).catch(() => {});
    updateState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  }, [updateState]);

  // URGE INTERVENTION LOG
  const handleLogUrge = useCallback((
    trigger: UrgeTrigger,
    choice: InterventionChoice,
    notes?: string,
    scrolledMinutes?: number
  ) => {
    updateState((prev) => {
      const newUrge = {
        id: `urge-${Date.now()}`,
        timestamp: new Date().toISOString(),
        trigger,
        choice,
        reflectionNotes: notes,
        scrolledMinutes,
      };

      // If user chose non-scroll alternative, award XP & coins for impulse control!
      if (choice !== 'Conscious Scroll') {
        setTimeout(() => {
          grantXp(25, `Overcame Instagram urge via ${choice}`);
          grantCoins(10, `Executive control reward (${choice})`);
        }, 100);
      }

      // If scrolled minutes provided, add to daily usage
      const addedUsage = scrolledMinutes || 0;

      return {
        ...prev,
        urges: [newUrge, ...prev.urges],
        instagramUsageTodayMinutes: prev.instagramUsageTodayMinutes + addedUsage,
      };
    });
  }, [grantXp, grantCoins, updateState]);

  const handleQuickLogInstagram = useCallback((mins: number) => {
    updateState((prev) => ({
      ...prev,
      instagramUsageTodayMinutes: prev.instagramUsageTodayMinutes + mins,
    }));
  }, [updateState]);

  const handleUpdateInstagramBudget = useCallback((budget: number) => {
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, instagramBudgetMinutes: budget },
    }));
  }, [updateState]);

  // FOCUS SPRINT COMPLETION
  const handleFinishFocusSession = useCallback((session: {
    taskId?: string;
    taskTitle: string;
    sessionType: FocusSessionType;
    durationMinutes: number;
    plannedMinutes: number;
    status: 'Completed' | 'Interrupted';
    interruptionsCount: number;
    xpAwarded: number;
  }) => {
    updateState((prev) => {
      const newSession = {
        id: `focus-${Date.now()}`,
        ...session,
        startedAt: new Date(Date.now() - session.durationMinutes * 60 * 1000).toISOString(),
        endedAt: new Date().toISOString(),
      };

      logRemoteFocusSession(newSession).catch(() => {});
      grantXp(session.xpAwarded, `Completed Focus sprint (${session.durationMinutes}m)`);
      grantCoins(Math.floor(session.durationMinutes / 2), 'Focus session dedication');

      return {
        ...prev,
        focusSessions: [newSession, ...prev.focusSessions],
      };
    });
  }, [grantXp, grantCoins, updateState]);

  const handleStartFocusWithTask = useCallback((task?: Task) => {
    setActiveFocusTask(task);
    setActiveSection('focus');
  }, []);

  // REWARD SHOP PURCHASES
  const handlePurchaseReward = useCallback((item: ShopItem) => {
    purchaseRemoteReward(item.id).catch(() => {});
    spendCoins(item.costCoins, `Redeemed: ${item.title}`);
    updateState((prev) => ({
      ...prev,
      shopItems: prev.shopItems.map((si) =>
        si.id === item.id ? { ...si, timesRedeemed: si.timesRedeemed + 1 } : si
      ),
    }));
  }, [spendCoins, updateState]);

  const handleAddCustomReward = useCallback((item: {
    title: string;
    description: string;
    costCoins: number;
    icon: string;
    category: 'Entertainment' | 'Gaming' | 'Social' | 'Treat' | 'Rest';
  }) => {
    updateState((prev) => ({
      ...prev,
      shopItems: [
        ...prev.shopItems,
        {
          id: `shop-${Date.now()}`,
          ...item,
          timesRedeemed: 0,
          isCustom: true,
        },
      ],
    }));
  }, [updateState]);

  const handleDeleteCustomReward = useCallback((itemId: string) => {
    updateState((prev) => ({
      ...prev,
      shopItems: prev.shopItems.filter((si) => si.id !== itemId),
    }));
  }, [updateState]);

  // SCHEDULE HANDLERS
  const handleAddTimeBlock = useCallback((block: {
    title: string;
    startTime: string;
    endTime: string;
    category: ScheduleCategory;
    isFixed: boolean;
  }) => {
    updateState((prev) => ({
      ...prev,
      schedule: [
        ...prev.schedule,
        {
          id: `custom-${Date.now()}`,
          ...block,
          date: getTodayDateString(),
        },
      ],
    }));
  }, [updateState]);

  const handleDeleteTimeBlock = useCallback((id: string) => {
    updateState((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((b) => b.id !== id),
    }));
  }, [updateState]);

  // WEEKLY REVIEW SAVE
  const handleSaveWeeklyReview = useCallback((review: {
    wentWell: string;
    recurringObstacle: string;
    adjustmentNextWeek: string;
    topGoals: [string, string, string];
  }) => {
    updateState((prev) => {
      const newReview = {
        id: `review-${Date.now()}`,
        weekEndingDate: getTodayDateString(),
        ...review,
        completedTasksCount: prev.tasks.filter((t) => t.status === 'Completed').length,
        totalFocusMinutes: prev.focusSessions.reduce((acc, curr) => acc + curr.durationMinutes, 0),
        consistencyScore: 85,
        createdAt: new Date().toISOString(),
      };

      grantXp(100, 'Completed mindful weekly review');
      grantCoins(30, 'Weekly retrospective bonus');

      return {
        ...prev,
        weeklyReviews: [newReview, ...prev.weeklyReviews],
      };
    });
  }, [grantXp, grantCoins, updateState]);

  // SETTINGS & DATA MANAGEMENT
  const handleUpdateProfile = useCallback((name: string) => {
    updateState((prev) => ({
      ...prev,
      profile: { ...prev.profile, characterName: name },
    }));
  }, [updateState]);

  const handleUpdateSettings = useCallback((newSettings: Partial<AppState['settings']>) => {
    updateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...newSettings },
    }));
  }, [updateState]);

  const handleExportData = useCallback(() => {
    if (!state) return;
    const jsonStr = exportAppStateAsJson(state);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifequest-backup-${getTodayDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const handleImportData = useCallback((jsonStr: string) => {
    const imported = importAppStateFromJson(jsonStr);
    if (imported) {
      setState(imported);
      alert('LifeQuest state restored successfully from backup!');
    } else {
      alert('Invalid LifeQuest backup file.');
    }
  }, []);

  const handleResetData = useCallback(() => {
    const fresh = getInitialDefaultState();
    saveAppState(fresh);
    setState(fresh);
  }, []);

  if (!state) {
    return (
      <div className="min-h-screen bg-[#07090e] flex items-center justify-center text-slate-400 font-mono text-xs">
        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping mr-2" />
        INITIALIZING LIFEQUEST COMMAND CENTER...
      </div>
    );
  }

  // Filter overdue & due-soon tasks for in-app alert banner
  const overdueTasks = state.tasks.filter((t) => t.status === 'Overdue');
  const dueSoonTasks = state.tasks.filter((t) => {
    if (t.status === 'Completed' || t.status === 'Overdue') return false;
    const diffHours = (new Date(t.deadline).getTime() - Date.now()) / (1000 * 60 * 60);
    return diffHours > 0 && diffHours <= 2;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-slate-100">
      
      {/* Top Header Command Bar */}
      <NavigationHeader
        onSelectSection={setActiveSection}
        onOpenQuickCapture={() => setIsQuickCaptureOpen(true)}
        onOpenUrgeIntervention={() => setIsUrgeModalOpen(true)}
        onStartFocus={() => handleStartFocusWithTask(undefined)}
        onOpenControlCenter={() => setIsControlCenterOpen(true)}
        overdueTasks={overdueTasks}
        dueSoonTasks={dueSoonTasks}
      />

      {/* Main Workspace Layout: Flex container separating Sidebar and Content Area */}
      <div className="flex-1 flex w-full">
        {/* Desktop Sidebar: Takes up strictly its own w-64 flex area */}
        <NavigationSidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          overdueTasksCount={overdueTasks.length}
        />

        {/* Main Content Area: Begins strictly to the right of the sidebar */}
        <main className="flex-1 min-w-0 pb-24 md:pb-12 pt-4 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto w-full">
            
            {/* Character Level HUD Bar (Sticky at top of content) */}
            <CharacterHUD
              profile={state.profile}
              cloudSyncEnabled={state.settings.cloudSyncEnabled}
              dbStatus={dbHealth}
              onOpenShop={() => setActiveSection('shop')}
              onOpenProgress={() => setActiveSection('progress')}
            />

        {/* ACTIVE SECTION VIEW ROUTING */}
        {activeSection === 'dashboard' && (
          <DashboardSection
            profile={state.profile}
            tasks={state.tasks}
            schedule={state.schedule}
            workouts={state.workouts}
            habits={state.habits}
            instagramUsageMinutes={state.instagramUsageTodayMinutes}
            instagramBudgetMinutes={state.settings.instagramBudgetMinutes}
            todayDateStr={getTodayDateString()}
            settings={state.settings}
            onNavigate={setActiveSection}
            onStartFocus={handleStartFocusWithTask}
            onToggleTask={handleToggleTask}
            onToggleHabit={handleToggleHabit}
            onCompleteWorkout={(id) => handleCompleteWorkout(id)}
            onOpenUrgeModal={() => setIsUrgeModalOpen(true)}
            onQuickLogInstagram={handleQuickLogInstagram}
          />
        )}

        {activeSection === 'tasks' && (
          <TasksSection
            tasks={state.tasks}
            onToggleTask={handleToggleTask}
            onToggleSubtask={handleToggleSubtask}
            onDeleteTask={handleDeleteTask}
            onSnoozeTask={handleSnoozeTask}
            onStartFocus={handleStartFocusWithTask}
            onOpenQuickCapture={() => setIsQuickCaptureOpen(true)}
            onExtendTask={handleExtendTask}
            onRescheduleTask={handleRescheduleTask}
            onTogglePauseTask={handleTogglePauseTask}
            onNavigateToProgress={() => setActiveSection('progress')}
          />
        )}


        {activeSection === 'fitness' && (
          <FitnessSection
            workouts={state.workouts}
            onCompleteWorkout={handleCompleteWorkout}
            onSkipWorkout={() => {}}
          />
        )}

        {activeSection === 'distraction' && (
          <DistractionSection
            instagramUsageMinutes={state.instagramUsageTodayMinutes}
            instagramBudgetMinutes={state.settings.instagramBudgetMinutes}
            urges={state.urges}
            onOpenUrgeModal={() => setIsUrgeModalOpen(true)}
            onQuickLogInstagram={handleQuickLogInstagram}
            onUpdateBudget={handleUpdateInstagramBudget}
            onOpenControlCenter={() => setIsControlCenterOpen(true)}
          />
        )}

        {activeSection === 'habits' && (
          <HabitsSection
            habits={state.habits}
            todayDateStr={getTodayDateString()}
            onToggleHabit={handleToggleHabit}
            onAddHabit={handleAddHabit}
            onDeleteHabit={handleDeleteHabit}
          />
        )}

        {activeSection === 'focus' && (
          <FocusSection
            tasks={state.tasks}
            activeTask={activeFocusTask}
            onSelectTask={setActiveFocusTask}
            onFinishSession={handleFinishFocusSession}
            soundEnabled={state.settings.soundEffectsEnabled}
          />
        )}

        {activeSection === 'shop' && (
          <RewardShopSection
            coins={state.profile.coins}
            shopItems={state.shopItems}
            transactions={state.coinTransactions}
            onPurchaseReward={handlePurchaseReward}
            onAddCustomReward={handleAddCustomReward}
            onDeleteCustomReward={handleDeleteCustomReward}
            soundEnabled={state.settings.soundEffectsEnabled}
          />
        )}

        {activeSection === 'progress' && (
          <ProgressSection
            tasks={state.tasks}
            focusSessions={state.focusSessions}
            habits={state.habits}
            workouts={state.workouts}
            urges={state.urges}
            weeklyReviews={state.weeklyReviews}
            onSaveWeeklyReview={handleSaveWeeklyReview}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsSection
            profile={state.profile}
            settings={state.settings}
            dbStatus={dbHealth}
            onUpdateProfile={handleUpdateProfile}
            onUpdateSettings={handleUpdateSettings}
            onExportData={handleExportData}
            onImportData={handleImportData}
            onResetData={handleResetData}
            onSyncToRemote={async () => {
              if (!state) return false;
              const ok = await syncFullStateToRemote(state);
              if (ok) {
                const health = await checkBackendHealth();
                setDbHealth(health);
              }
              return ok;
            }}
            onRefreshDbHealth={async () => {
              const health = await checkBackendHealth();
              setDbHealth(health);
            }}
            onOpenControlCenter={() => setIsControlCenterOpen(true)}
            onTestDeadlineAlert={() => {
              const sampleAlertTask: Task = {
                id: `test-alert-${Date.now()}`,
                title: 'Deep Focus Sprint: Core Architecture (Accountability Drill)',
                description: 'High-impact emergency alert test to verify the pulsing red beacon, self-development accountability prompt, and alarm siren.',
                category: 'Coding',
                priority: 'Urgent',
                estimatedMinutes: 30,
                deadline: new Date(Date.now() - 60000).toISOString(),
                status: 'Overdue',
                subtasks: [],
                reminderMinutesBefore: 15,
                rewardClaimed: false,
                xpReward: 70,
                coinReward: 25,
                createdAt: new Date(Date.now() - 31 * 60000).toISOString(),
                startedAt: new Date(Date.now() - 31 * 60000).toISOString(),
              };
              setDeadlineAlertTask(sampleAlertTask);
            }}
          />
        )}

          </div>
        </main>
      </div>

      {/* Mobile Bottom Bar Navigation */}
      <NavigationMobileBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        overdueTasksCount={overdueTasks.length}
      />

      {/* GLOBAL MODALS */}
      <QuickCaptureModal
        isOpen={isQuickCaptureOpen}
        onClose={() => setIsQuickCaptureOpen(false)}
        onAddTask={handleAddTask}
      />

      <UrgeInterventionModal
        isOpen={isUrgeModalOpen}
        onClose={() => setIsUrgeModalOpen(false)}
        onLogUrge={handleLogUrge}
        soundEnabled={state.settings.soundEffectsEnabled}
      />

      <LevelUpModal
        isOpen={levelUpData.isOpen}
        newLevel={levelUpData.level}
        onClose={() => setLevelUpData((prev) => ({ ...prev, isOpen: false }))}
        soundEnabled={state.settings.soundEffectsEnabled}
      />

      {/* High-Impact Self-Development Deadline Breach Alert Modal */}
      <DeadlineAlertModal
        task={deadlineAlertTask}
        isOpen={!!deadlineAlertTask}
        onClose={() => setDeadlineAlertTask(null)}
        onComplete={(taskId) => {
          handleToggleTask(taskId);
          setDeadlineAlertTask(null);
        }}
        onExtend={(taskId, mins) => {
          handleExtendTask(taskId, mins);
          setAlertedTaskIds((prev) => {
            const next = { ...prev };
            delete next[taskId];
            return next;
          });
          setDeadlineAlertTask(null);
        }}
        onOpenReschedule={() => {
          setActiveSection('tasks');
          setDeadlineAlertTask(null);
        }}
        soundEnabled={state.settings.soundEffectsEnabled}
      />

      {/* Customizable Per-App Screen-Time & Blocker Control Center */}
      <AppControlCenterModal
        isOpen={isControlCenterOpen}
        onClose={() => setIsControlCenterOpen(false)}
      />

    </div>
  );
}

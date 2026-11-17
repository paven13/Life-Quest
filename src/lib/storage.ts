import { 
  Task, 
  TimeBlock, 
  WorkoutLog, 
  Habit, 
  UrgeLog, 
  FocusSession, 
  ShopItem, 
  Transaction, 
  XPTransaction, 
  WeeklyReview, 
  UserProfile, 
  AppSettings,
  WorkoutType
} from '../types';

export interface AppState {
  profile: UserProfile;
  tasks: Task[];
  schedule: TimeBlock[];
  workouts: WorkoutLog[];
  habits: Habit[];
  urges: UrgeLog[];
  focusSessions: FocusSession[];
  shopItems: ShopItem[];
  coinTransactions: Transaction[];
  xpTransactions: XPTransaction[];
  weeklyReviews: WeeklyReview[];
  settings: AppSettings;
  instagramUsageTodayMinutes: number;
}

const STORAGE_KEY = 'lifequest_rpg_state_v5';

// Calculate cumulative XP required to reach Level L
// Level 0: 0 XP
// Level 1: 100 XP (Delta: 100)
// Level 2: 250 XP (Delta: 150)
// Level 3: 500 XP (Delta: 250)
// Level 4: 850 XP (Delta: 350)
// Level 5: 1300 XP (Delta: 450)
// Level L >= 1: 100 + 50 * (L^2 - 1)
export function getCumulativeXpForLevel(level: number): number {
  if (level <= 0) return 0;
  if (level === 1) return 100;
  return 100 + 50 * (level * level - 1);
}

// Calculate delta XP required to advance from Level L to Level L+1
// Level 0 -> 1: 100 XP
// Level 1 -> 2: 150 XP
// Level 2 -> 3: 250 XP
// Level 3 -> 4: 350 XP
// Level 4 -> 5: 450 XP
// Delta = level === 0 ? 100 : (150 + (level - 1) * 100)
export function getXpRequiredForNextLevel(level: number): number {
  if (level <= 0) return 100;
  const safeLevel = Math.max(1, Math.floor(level));
  return 150 + (safeLevel - 1) * 100;
}

// Calculate level, current level progress, next level requirement, and progress percent from total XP
export function calculateLevelFromTotalXp(totalXp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXpRequired: number;
  progressPercent: number;
  totalXpForCurrentLevel: number;
  totalXpForNextLevel: number;
} {
  const safeTotalXp = Math.max(0, Math.floor(totalXp));

  let level = 0;
  if (safeTotalXp >= 100) {
    const excess = safeTotalXp - 100;
    level = Math.floor(Math.sqrt(excess / 50 + 1));
    if (level < 1) level = 1;
    if (level > 100) level = 100;
  }

  const totalXpForCurrentLevel = getCumulativeXpForLevel(level);
  const nextLevelXpRequired = getXpRequiredForNextLevel(level);
  const totalXpForNextLevel = totalXpForCurrentLevel + nextLevelXpRequired;

  const currentLevelXp = Math.max(0, safeTotalXp - totalXpForCurrentLevel);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.floor((currentLevelXp / nextLevelXpRequired) * 100))
  );

  return {
    level,
    currentLevelXp,
    nextLevelXpRequired,
    progressPercent,
    totalXpForCurrentLevel,
    totalXpForNextLevel,
  };
}

export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Default workout schedule based on user requirement:
// Mon: Running, Tue: Gym, Wed: Running, Thu: Gym, Fri: Running, Sat: Gym, Sun: Rest Day
export function getPlannedWorkoutForDay(dayOfWeek: number): WorkoutType {
  switch (dayOfWeek) {
    case 1: return 'Running'; // Monday
    case 2: return 'Gym';     // Tuesday
    case 3: return 'Running'; // Wednesday
    case 4: return 'Gym';     // Thursday
    case 5: return 'Running'; // Friday
    case 6: return 'Gym';     // Saturday
    case 0: return 'Rest';    // Sunday
    default: return 'Rest';
  }
}

export function getInitialDefaultState(): AppState {
  const today = getTodayDateString();
  const now = new Date();
  const currentDayOfWeek = now.getDay();

  // Create default weekly workout schedule
  const defaultWorkouts: WorkoutLog[] = [];
  const daysLabels = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(now.getDate() - currentDayOfWeek + i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const planned = getPlannedWorkoutForDay(i);
    
    defaultWorkouts.push({
      id: `workout-seed-${i}`,
      date: dateStr,
      dayOfWeek: i,
      plannedType: planned,
      status: i < currentDayOfWeek ? 'Completed' : 'Planned',
      durationMinutes: planned === 'Rest' ? 0 : 45,
      notes: planned === 'Rest' ? 'Scheduled recovery & muscle rebuild' : `${daysLabels[i]} ${planned} session`,
      xpAwarded: i < currentDayOfWeek ? (planned === 'Rest' ? 30 : 60) : 0,
      coinsAwarded: i < currentDayOfWeek ? (planned === 'Rest' ? 10 : 25) : 0,
    });
  }

  // Clean empty defaults: all tasks and habits must be added manually by user

  const defaultShopItems: ShopItem[] = [
    {
      id: 'shop-1',
      title: 'Guilt-Free 20-Min Instagram Session',
      description: 'Spend earned coins to scroll mindfully with zero guilt after completing key quests.',
      costCoins: 35,
      icon: 'smartphone',
      category: 'Social',
      timesRedeemed: 2,
      isCustom: false,
    },
    {
      id: 'shop-2',
      title: '1 Episode of Favorite Show / Anime',
      description: 'Unwind completely with 1 full episode after finishing college & placement work.',
      costCoins: 50,
      icon: 'tv',
      category: 'Entertainment',
      timesRedeemed: 1,
      isCustom: false,
    },
    {
      id: 'shop-3',
      title: '1-Hour PC / Console Gaming Sprint',
      description: 'Uninterrupted gaming session earned through real-life quest progression.',
      costCoins: 80,
      icon: 'gamepad-2',
      category: 'Gaming',
      timesRedeemed: 0,
      isCustom: false,
    },
    {
      id: 'shop-4',
      title: 'Cheat Meal / Specialty Coffee Treat',
      description: 'Order your favorite comfort meal or specialty cold brew after a great streak.',
      costCoins: 120,
      icon: 'coffee',
      category: 'Treat',
      timesRedeemed: 0,
      isCustom: false,
    },
    {
      id: 'shop-5',
      title: 'Guilt-Free Sleep-In on Sunday',
      description: 'Sleep past 8:30 AM without setting an alarm during your weekly rest day.',
      costCoins: 60,
      icon: 'bed',
      category: 'Rest',
      timesRedeemed: 1,
      isCustom: false,
    }
  ];

  return {
    profile: {
      characterName: 'Commander',
      level: 0,
      currentXp: 0,
      totalXp: 0,
      coins: 0,
      currentStreak: 0,
      bestStreak: 0,
      lastActiveDate: today,
    },
    tasks: [],
    schedule: [],
    workouts: defaultWorkouts,
    habits: [],
    urges: [],
    focusSessions: [],
    shopItems: defaultShopItems,
    coinTransactions: [],
    xpTransactions: [],
    weeklyReviews: [],
    settings: {
      wakeUpTime: '07:15',
      bedTime: '23:30',
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      instagramBudgetMinutes: 30,
      soundEffectsEnabled: true,
      enableInAppReminders: true,
      notificationsEnabled: false,
      cloudSyncEnabled: false,
    },
    instagramUsageTodayMinutes: 0,
  };
}

export function loadAppState(): AppState {
  if (typeof window === 'undefined') {
    return getInitialDefaultState();
  }

  try {
    // Purge all legacy storage versions
    for (let i = 1; i <= 4; i++) {
      localStorage.removeItem(`lifequest_rpg_state_v${i}`);
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialDefaultState();
      saveAppState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as AppState;

    // Purge legacy mock/seed tasks that might have been saved in browser cache
    const mockTaskIds = ['task-1', 'task-2', 'task-3'];
    if (Array.isArray(parsed.tasks)) {
      parsed.tasks = parsed.tasks.filter((t) => !mockTaskIds.includes(t.id));
    } else {
      parsed.tasks = [];
    }

    // Purge legacy mock/seed habits that might have been saved in browser cache
    const mockHabitIds = ['habit-1', 'habit-2', 'habit-3'];
    if (Array.isArray(parsed.habits)) {
      parsed.habits = parsed.habits.filter((h) => !mockHabitIds.includes(h.id));
    } else {
      parsed.habits = [];
    }

    parsed.schedule = [];
    saveAppState(parsed);

    // Check date boundary for daily streak & reset usage
    const today = getTodayDateString();
    if (parsed.profile.lastActiveDate !== today) {
      // Check if yesterday was active to maintain streak
      const lastDate = new Date(parsed.profile.lastActiveDate);
      const currentDate = new Date(today);
      const diffDays = Math.round((currentDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        // Consecutive day
        parsed.profile.currentStreak += 1;
        if (parsed.profile.currentStreak > parsed.profile.bestStreak) {
          parsed.profile.bestStreak = parsed.profile.currentStreak;
        }
      } else if (diffDays > 1) {
        // Streak broken, gentle reset to 1
        parsed.profile.currentStreak = 1;
      }

      parsed.profile.lastActiveDate = today;
      parsed.instagramUsageTodayMinutes = 0; // Fresh daily budget
      saveAppState(parsed);
    }

    // Ensure mathematical consistency for Level and Current Level XP from Total XP
    if (parsed.profile) {
      const calc = calculateLevelFromTotalXp(parsed.profile.totalXp);
      parsed.profile.level = calc.level;
      parsed.profile.currentXp = calc.currentLevelXp;
    }

    return parsed;
  } catch (err) {
    console.error('Failed to parse LifeQuest state from localStorage', err);
    return getInitialDefaultState();
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to save LifeQuest state to localStorage', err);
  }
}

export function exportAppStateAsJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function importAppStateFromJson(jsonStr: string): AppState | null {
  try {
    const parsed = JSON.parse(jsonStr) as AppState;
    if (parsed.profile && Array.isArray(parsed.tasks)) {
      saveAppState(parsed);
      return parsed;
    }
  } catch (err) {
    console.error('Invalid JSON for LifeQuest backup', err);
  }
  return null;
}

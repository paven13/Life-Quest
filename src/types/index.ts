export type TaskCategory = 
  | 'Academics' 
  | 'Placements' 
  | 'Coding' 
  | 'Client Work' 
  | 'Fitness' 
  | 'Personal' 
  | 'Custom';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type TaskStatus = 'Upcoming' | 'In Progress' | 'Completed' | 'Snoozed' | 'Overdue';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  category: TaskCategory;
  deadline: string; // ISO string
  priority: TaskPriority;
  estimatedMinutes: number;
  subtasks: Subtask[];
  recurringRule?: 'none' | 'daily' | 'weekly';
  reminderMinutesBefore: number;
  status: TaskStatus;
  rewardClaimed: boolean;
  xpReward: number;
  coinReward: number;
  createdAt: string;
  completedAt?: string;
  startedAt?: string; // ISO string when task was started
  scheduledStartAt?: string; // ISO string if task is scheduled for future
  notificationSent?: boolean; // Whether deadline notification has been delivered
  timeExtensionsCount?: number; // How many times deadline was extended
  totalExtendedMinutes?: number; // Total cumulative minutes added via extensions
  isPaused?: boolean; // Whether timer is currently paused
  pausedRemainingSeconds?: number; // Remaining seconds when paused
}

export type ScheduleCategory = 
  | 'College' 
  | 'Relationship' 
  | 'Fitness' 
  | 'Client' 
  | 'Meal' 
  | 'Study' 
  | 'Coding'
  | 'Sleep' 
  | 'Flexible';

export interface TimeBlock {
  id: string;
  title: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  category: ScheduleCategory;
  isFixed: boolean;
  date: string; // YYYY-MM-DD
  taskId?: string;
}

export type WorkoutType = 'Running' | 'Gym' | 'Rest';
export type WorkoutStatus = 'Planned' | 'Completed' | 'Skipped' | 'Rescheduled';

export interface WorkoutLog {
  id: string;
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 0 (Sun) to 6 (Sat)
  plannedType: WorkoutType;
  status: WorkoutStatus;
  durationMinutes?: number;
  notes?: string;
  xpAwarded: number;
  coinsAwarded: number;
  completedAt?: string;
}

export interface Habit {
  id: string;
  title: string;
  category: TaskCategory;
  targetFrequencyDays: number[]; // 0-6 days of week
  currentStreak: number;
  bestStreak: number;
  completionHistory: Record<string, boolean>; // key: YYYY-MM-DD
  reminderTime?: string; // HH:mm
  xpPerCheck: number;
}

export type UrgeTrigger = 'Boredom' | 'Stress' | 'Avoidance' | 'Habit' | 'Exhaustion' | 'Other';
export type InterventionChoice = 
  | '2-Min Box Breathing' 
  | 'Cold Water Reset' 
  | '2-Min Micro Start' 
  | 'Stretch & Walk' 
  | 'Conscious Scroll';

export interface UrgeLog {
  id: string;
  timestamp: string; // ISO
  trigger: UrgeTrigger;
  choice: InterventionChoice;
  scrolledMinutes?: number;
  reflectionNotes?: string;
}

export type FocusSessionType = 'Starter (5m)' | 'Pomodoro (25m)' | 'Deep Quest (50m)' | 'Custom';

export interface FocusSession {
  id: string;
  taskId?: string;
  taskTitle: string;
  sessionType: FocusSessionType;
  durationMinutes: number;
  plannedMinutes: number;
  status: 'Completed' | 'Interrupted';
  interruptionsCount: number;
  startedAt: string;
  endedAt: string;
  xpAwarded: number;
  notes?: string;
}

export interface ShopItem {
  id: string;
  title: string;
  description: string;
  costCoins: number;
  icon: string;
  category: 'Entertainment' | 'Gaming' | 'Social' | 'Treat' | 'Rest';
  timesRedeemed: number;
  isCustom: boolean;
}

export interface Transaction {
  id: string;
  type: 'EARNED' | 'SPENT';
  amount: number;
  description: string;
  timestamp: string;
}

export interface XPTransaction {
  id: string;
  amount: number;
  reason: string;
  timestamp: string;
}

export interface WeeklyReview {
  id: string;
  weekEndingDate: string; // YYYY-MM-DD
  wentWell: string;
  recurringObstacle: string;
  adjustmentNextWeek: string;
  topGoals: [string, string, string];
  completedTasksCount: number;
  totalFocusMinutes: number;
  consistencyScore: number;
  createdAt: string;
}

export interface UserProfile {
  characterName: string;
  level: number;
  currentXp: number;
  totalXp: number;
  coins: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string;
}

export interface AppSettings {
  wakeUpTime: string; // HH:mm (default '07:15')
  bedTime: string;    // HH:mm (default '23:30')
  quietHoursStart: string; // HH:mm (default '22:00')
  quietHoursEnd: string;   // HH:mm (default '07:00')
  instagramBudgetMinutes: number; // default 30
  soundEffectsEnabled: boolean;
  enableInAppReminders: boolean;
  notificationsEnabled?: boolean;
  cloudSyncEnabled: boolean;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

export type ActiveSection = 
  | 'dashboard' 
  | 'tasks' 
  | 'schedule' 
  | 'fitness' 
  | 'distraction' 
  | 'habits' 
  | 'focus' 
  | 'shop' 
  | 'progress' 
  | 'settings';

export interface InstalledApp {
  packageName: string;
  label: string;
}

export interface MonitoredAppRule {
  packageName: string;
  appName: string;
  isMonitored: boolean;
  continuousLimitMinutes: number; // 0 = disabled
  cumulativeLimitMinutes: number; // 0 = disabled
  cooldownMinutes: number;
  lockUntilMidnight?: boolean;
}

export interface AppUsageRecord {
  packageName: string;
  appName: string;
  isMonitored: boolean;
  continuousUsageMinutes: number;
  cumulativeUsageMinutesToday: number;
  continuousUsageSeconds?: number;
  cumulativeUsageSecondsToday?: number;
  isRestricted: boolean;
  restrictionReason?: string;
  restrictedUntilEpochMs?: number;
  continuousLimitMinutes: number;
  cumulativeLimitMinutes: number;
  cooldownMinutes: number;
}

export interface RestrictionLogEntry {
  id: string;
  packageName: string;
  appName: string;
  reason: string;
  timestamp: number;
  sessionMins: number;
  totalMins: number;
}

declare global {
  interface Window {
    __handleLifeQuestBack?: () => boolean;
    LifeQuestBridge?: {
      isNativeAndroid: () => boolean;
      getDeviceInfo: () => string;
      hasUsagePermission: () => boolean;
      requestUsagePermission: () => void;
      getInstagramUsageMinutesToday: () => number;
      hasOverlayPermission: () => boolean;
      requestOverlayPermission: () => void;
      triggerBreathingOverlay: (seconds: number) => void;
      stopBreathingOverlay: () => void;
      hasDndPermission: () => boolean;
      requestDndPermission: () => void;
      setDndMode: (enabled: boolean) => boolean;
      updateWidgetData: (level: number, streak: number, coins: number, nextQuest: string) => void;
      scheduleTaskDeadlineAlarm: (taskId: string, taskTitle: string, deadlineEpochMs: number) => void;
      cancelTaskDeadlineAlarm: (taskId: string) => void;
      hasNotificationPermission: () => boolean;
      requestNotificationPermission: () => void;
      showToast: (message: string) => void;
      getInstalledApps: () => string;
      openAndroidSettings: () => void;
      // Per-App Screen Time Monitoring & Distraction Shield
      isMonitoringServiceRunning: () => boolean;
      startMonitoringService: () => boolean;
      stopMonitoringService: () => boolean;
      getAppRules: () => string;
      saveAppRule: (ruleJson: string) => boolean;
      deleteAppRule: (packageName: string) => boolean;
      getAppUsageStats: () => string;
      getRestrictionHistory: () => string;
      unlockAppEmergency: (packageName: string) => boolean;
    };
  }
}


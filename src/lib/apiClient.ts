import { Task, Habit, FocusSession } from '@/types';
import { AppState } from '@/lib/storage';

export interface BackendHealth {
  connected: boolean;
  configured: boolean;
  message: string;
  dbName?: string;
}

export function getBackendBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  const custom = localStorage.getItem('lifequest_backend_url');
  if (custom) return custom.trim().replace(/\/+$/, '');
  return '';
}

export function setBackendBaseUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) {
    localStorage.removeItem('lifequest_backend_url');
  } else {
    localStorage.setItem('lifequest_backend_url', trimmed);
  }
}

export async function checkBackendHealth(overrideBaseUrl?: string): Promise<BackendHealth> {
  const baseUrl = overrideBaseUrl !== undefined ? overrideBaseUrl.trim().replace(/\/+$/, '') : getBackendBaseUrl();
  
  // On native Android app, if no custom backend URL is configured, immediately run in offline vault mode
  if (!baseUrl && typeof window !== 'undefined' && window.LifeQuestBridge?.isNativeAndroid()) {
    return {
      connected: false,
      configured: false,
      message: 'Running in offline Local Vault mode',
    };
  }

  try {
    const res = await fetch(`${baseUrl}/api/health`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) {
      return {
        connected: false,
        configured: false,
        message: `HTTP ${res.status}: Backend check error`,
      };
    }
    return await res.json();
  } catch (err: unknown) {
    return {
      connected: false,
      configured: false,
      message: 'Unable to reach backend /api/health (local mode active)',
    };
  }
}

export async function fetchRemoteState(): Promise<{
  connected: boolean;
  initialized: boolean;
  state: AppState | null;
}> {
  const baseUrl = getBackendBaseUrl();
  if (!baseUrl && typeof window !== 'undefined' && window.LifeQuestBridge?.isNativeAndroid()) {
    return { connected: false, initialized: false, state: null };
  }

  try {
    const res = await fetch(`${baseUrl}/api/state`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) {
      return { connected: false, initialized: false, state: null };
    }
    const data = await res.json();
    return {
      connected: !!data.connected,
      initialized: !!data.initialized,
      state: data.state || null,
    };
  } catch {
    return { connected: false, initialized: false, state: null };
  }
}

export async function syncFullStateToRemote(state: AppState): Promise<boolean> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(state),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function createRemoteTask(task: Task): Promise<Task | null> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.task || task;
  } catch {
    return null;
  }
}

export async function updateRemoteTask(
  id: string,
  updates: Partial<Task> & { extendMinutes?: number }
): Promise<any | null> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function deleteRemoteTask(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/tasks/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function createRemoteHabit(habit: Habit): Promise<Habit | null> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/habits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(habit),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.habit || habit;
  } catch {
    return null;
  }
}

export async function toggleRemoteHabit(
  id: string,
  dateStr: string
): Promise<any | null> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/habits/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dateStr }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function deleteRemoteHabit(id: string): Promise<boolean> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/habits/${id}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function logRemoteFocusSession(session: FocusSession): Promise<boolean> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/focus`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function purchaseRemoteReward(itemId: string): Promise<{
  success: boolean;
  error?: string;
  remainingCoins?: number;
}> {
  try {
    const res = await fetch(`${getBackendBaseUrl()}/api/rewards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error || 'Purchase failed' };
    }
    return { success: true, remainingCoins: data.remainingCoins };
  } catch (err: unknown) {
    return { success: false, error: 'Network error contacting reward backend' };
  }
}

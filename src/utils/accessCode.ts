import { PlaylistSourceId, PlaylistSourceInfo } from '../types';

export const LS_ACCESS_UNLOCKED = 'snv_access_unlocked';

export const PAID_SOURCE_IDS = new Set<string>(['s1', 's2', 's3']);
export const FREE_SOURCE_IDS = new Set<string>(['f1', 'f2']);

const LOCKED_SOURCE_ORDER: PlaylistSourceId[] = ['f1', 'f2', 's1', 's2', 's3'];
const UNLOCKED_SOURCE_ORDER: PlaylistSourceId[] = ['s1', 's2', 's3', 'f1', 'f2'];

export function isPaidSource(sourceId: string): boolean {
  return PAID_SOURCE_IDS.has(sourceId);
}

export function isAccessUnlocked(): boolean {
  try {
    const val = localStorage.getItem(LS_ACCESS_UNLOCKED);
    return val === 'true' || val === '1';
  } catch {
    return false;
  }
}

export function persistAccessUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      localStorage.setItem(LS_ACCESS_UNLOCKED, 'true');
    } else {
      localStorage.removeItem(LS_ACCESS_UNLOCKED);
    }
  } catch {
    // ignore storage errors
  }
}

export async function fetchAccessStatus(): Promise<boolean> {
  try {
    const res = await fetch('/api/access/status', {
      cache: 'no-store',
      credentials: 'include',
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { unlocked?: unknown };
    return data?.unlocked === true;
  } catch {
    return false;
  }
}

export async function verifyAccessCodeOnServer(code: string): Promise<boolean> {
  const trimmed = code.trim();
  if (!trimmed) return false;
  try {
    const res = await fetch('/api/access/unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      cache: 'no-store',
      body: JSON.stringify({ code: trimmed }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { unlocked?: unknown; ok?: unknown };
    return data?.unlocked === true && data?.ok === true;
  } catch {
    return false;
  }
}

export async function lockAccessOnServer(): Promise<void> {
  try {
    await fetch('/api/access/lock', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    });
  } catch {
    // ignore network error; local state still locks immediately
  }
}

export function orderSourcesByAccess(
  sources: PlaylistSourceInfo[],
  unlocked: boolean
): PlaylistSourceInfo[] {
  const order = unlocked ? UNLOCKED_SOURCE_ORDER : LOCKED_SOURCE_ORDER;
  const rank = new Map<string, number>(order.map((id, idx) => [id, idx]));

  return [...sources].sort((a, b) => {
    const ra = rank.has(a.id) ? (rank.get(a.id) as number) : 999;
    const rb = rank.has(b.id) ? (rank.get(b.id) as number) : 999;
    return ra - rb;
  });
}

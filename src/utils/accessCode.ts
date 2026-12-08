import { PlaylistSourceId, PlaylistSourceInfo } from '../types';

export const LS_ACCESS_UNLOCKED = 'snv_access_unlocked';

export const PAID_SOURCE_IDS = new Set<string>(['s1', 's2', 's3']);
export const FREE_SOURCE_IDS = new Set<string>(['f1', 'f2']);

const LOCKED_SOURCE_ORDER: PlaylistSourceId[] = ['f1', 'f2', 's1', 's2', 's3'];
const UNLOCKED_SOURCE_ORDER: PlaylistSourceId[] = ['s1', 's2', 's3', 'f1', 'f2'];

function readEnvValue(val: string | undefined): string {
  return typeof val === 'string' ? val.trim().replace(/^['"]|['"]$/g, '') : '';
}

export function getConfiguredAccessCode(): string {
  const fromVite =
    readEnvValue(import.meta.env.VITE_ACCESS_CODE) ||
    readEnvValue((import.meta.env as Record<string, string | undefined>).ACCESS_CODE);
  if (fromVite) return fromVite;

  const maybeProcess = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process;
  if (maybeProcess?.env) {
    return (
      readEnvValue(maybeProcess.env.VITE_ACCESS_CODE) ||
      readEnvValue(maybeProcess.env.ACCESS_CODE)
    );
  }
  return '';
}

export function verifyAccessCode(input: string): boolean {
  const expected = getConfiguredAccessCode();
  const candidate = input.trim();
  return Boolean(expected) && candidate === expected;
}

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

import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';

interface LiveUsersProps {
  className?: string;
}

// Fallback direct worker endpoint 
const FALLBACK_PING_ENDPOINT = import.meta.env.VITE_PING_URL;
const PING_INTERVAL_MS = 20000;

let fallbackRuntimeUid = '';

function getOrCreateViewerId(): string {
  try {
    let uid = localStorage.getItem('snv_uid');
    if (!uid) {
      uid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : 'u_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('snv_uid', uid);
    }
    return uid;
  } catch {
    if (!fallbackRuntimeUid) {
      fallbackRuntimeUid = 'u_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    return fallbackRuntimeUid;
  }
}

function resolveConfiguredPingUrl(): string {
  const raw =
    import.meta.env.VITE_PING_URL ||
    (import.meta.env as Record<string, string | undefined>).PING_URL ||
    '';
  const cleaned = typeof raw === 'string' ? raw.trim().replace(/^['"]|['"]$/g, '') : '';
  return cleaned || FALLBACK_PING_ENDPOINT;
}

function extractOnlineCount(payload: unknown): number | null {
  if (typeof payload === 'number' && Number.isFinite(payload)) {
    return Math.max(1, Math.floor(payload));
  }
  if (typeof payload === 'string' && /^\d+$/.test(payload.trim())) {
    return Math.max(1, Number(payload.trim()));
  }
  if (!payload || typeof payload !== 'object') return null;

  const obj = payload as Record<string, unknown>;
  for (const key of ['online', 'count', 'viewers', 'active', 'users', 'total']) {
    const val = obj[key];
    const num = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : NaN;
    if (Number.isFinite(num) && num >= 0) {
      return Math.max(1, Math.floor(num));
    }
  }
  return null;
}

function buildPingRequestUrl(baseUrl: string, uid: string, leave = false): string {
  const sep = baseUrl.includes('?') ? '&' : '?';
  const leavePart = leave ? '&leave=1' : '';
  // &_t=Date.now() cache-busting 
  return `${baseUrl}${sep}uid=${encodeURIComponent(uid)}${leavePart}&_t=${Date.now()}`;
}

export const LiveUsers: React.FC<LiveUsersProps> = ({ className = '' }) => {
  const [online, setOnline] = useState<number>(1);

  useEffect(() => {
    let cancelled = false;
    const configuredUrl = resolveConfiguredPingUrl();
    const uid = getOrCreateViewerId();

    const fetchCount = async (targetUrl: string): Promise<number | null> => {
      const res = await fetch(buildPingRequestUrl(targetUrl, uid), {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return null;
      const text = await res.text();
      try {
        return extractOnlineCount(JSON.parse(text));
      } catch {
        return extractOnlineCount(text);
      }
    };

    const sendPing = async (force = false) => {
      if (!force && document.visibilityState === 'hidden') return;
      try {
        let count = await fetchCount(configuredUrl).catch(() => null);
        if (count === null && configuredUrl !== FALLBACK_PING_ENDPOINT) {
          count = await fetchCount(FALLBACK_PING_ENDPOINT).catch(() => null);
        }
        if (!cancelled && count !== null) {
          setOnline(count);
        }
      } catch {
        // Ignore transient network errors
      }
    };

    sendPing(true);
    const timer = window.setInterval(() => sendPing(false), PING_INTERVAL_MS);

    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        sendPing(true);
      }
    };

    const handleLeave = () => {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
          navigator.sendBeacon(buildPingRequestUrl(configuredUrl, uid, true));
        }
      } catch {
        // ignore beacon errors
      }
    };

    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('pagehide', handleLeave);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('pagehide', handleLeave);
    };
  }, []);

  return (
    <span
      title="Current viewers"
      aria-label={`${online} current viewers`}
      className={`inline-flex shrink-0 select-none items-center gap-1.5 text-[13px] font-medium tabular-nums text-white/55 transition-colors duration-150 hover:text-white/80 ${className}`}
    >
      <Users className="h-3.5 w-3.5 shrink-0 text-white/45" strokeWidth={2} />
      <span>{online}</span>
    </span>
  );
};
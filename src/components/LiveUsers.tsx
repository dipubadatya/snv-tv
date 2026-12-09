import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';

interface LiveUsersProps {
  className?: string;
}

let fallbackRuntimeUid = '';

function getOrCreateViewerId(): string {
  try {
    let uid = sessionStorage.getItem('snv_uid');
    if (!uid) {
      uid =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : 'u_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem('snv_uid', uid);
    }
    return uid;
  } catch {
    if (!fallbackRuntimeUid) {
      fallbackRuntimeUid = 'u_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    return fallbackRuntimeUid;
  }
}

function resolveSupabaseConfig(): { url: string; key: string } {
  const env = import.meta.env as Record<string, string | undefined>;
  const url = (env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.VITE_SUPABASE_ANON_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  return { url, key };
}

export const LiveUsers: React.FC<LiveUsersProps> = ({ className = '' }) => {
  const [online, setOnline] = useState<number>(1);

  useEffect(() => {
    let cancelled = false;
    let activeChannel: any = null;
    let supabaseClient: any = null;

    const { url, key } = resolveSupabaseConfig();
    const uid = getOrCreateViewerId();

    const connectRealtime = async () => {
      if (!url || !key) return;
      try {
        const sdkUrl = 'https://esm.sh/@supabase/supabase-js@2.49.1';
        const mod: any = await import(/* @vite-ignore */ sdkUrl);
        if (cancelled || !mod?.createClient) return;

        supabaseClient = mod.createClient(url, key, {
          auth: { persistSession: false },
          realtime: { params: { eventsPerSecond: 10 } },
        });

        activeChannel = supabaseClient.channel('snv_tv_realtime_viewers', {
          config: {
            presence: { key: uid },
          },
        });

        const syncCount = () => {
          if (cancelled || !activeChannel) return;
          try {
            const state = activeChannel.presenceState();
            const total = Object.keys(state).length;
            setOnline(Math.max(1, total));
          } catch {
            // ignore state read errors
          }
        };

        activeChannel
          .on('presence', { event: 'sync' }, syncCount)
          .on('presence', { event: 'join' }, syncCount)
          .on('presence', { event: 'leave' }, syncCount)
          .subscribe(async (status: string) => {
            if (status === 'SUBSCRIBED' && !cancelled) {
              await activeChannel.track({ online_at: Date.now() });
            }
          });
      } catch {
        // Ignore transient network errors
      }
    };

    connectRealtime();

    const handleLeave = () => {
      try {
        if (activeChannel) {
          activeChannel.untrack();
        }
        if (supabaseClient && activeChannel) {
          supabaseClient.removeChannel(activeChannel);
        }
      } catch {
        // ignore cleanup errors
      }
    };

    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);

    return () => {
      cancelled = true;
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
      handleLeave();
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
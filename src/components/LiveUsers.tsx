

import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';

interface LiveUsersProps {
  className?: string;
}

export const LiveUsers: React.FC<LiveUsersProps> = ({ className = '' }) => {
  const [online, setOnline] = useState<number>(1);

  useEffect(() => {
    const pingUrl = import.meta.env.VITE_PING_URL;
    if (!pingUrl) return;

    let uid = localStorage.getItem('snv_uid');
    if (!uid) {
      uid = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('snv_uid', uid);
    }

    const sendPing = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const sep = pingUrl.includes('?') ? '&' : '?';
        const res = await fetch(`${pingUrl}${sep}uid=${uid}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (typeof data?.online === 'number') {
            setOnline(Math.max(1, data.online));
          }
        }
      } catch {
        // Ignore transient network errors
      }
    };

    sendPing();
    const timer = setInterval(sendPing, 45000);

    const handleVisible = () => {
      if (document.visibilityState === 'visible') sendPing();
    };
    document.addEventListener('visibilitychange', handleVisible);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisible);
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
const IST_TZ = 'Asia/Kolkata';

export function formatTimeIST(ms: number): string {
  if (!ms) return '--:--';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TZ,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(new Date(ms))
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

export function formatClockIST(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  })
    .format(new Date(ms))
    .toUpperCase();
}

export function formatDateIST(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(ms));
}

export function formatHourMarkIST(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TZ,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(new Date(ms))
    .replace(':00', '')
    .toUpperCase();
}

export function getProgressPercent(start: number, stop: number, now: number): number {
  if (!start || !stop || stop <= start) return 0;
  if (now <= start) return 0;
  if (now >= stop) return 100;
  return Math.min(100, Math.max(0, ((now - start) / (stop - start)) * 100));
}

export function formatDuration(ms: number): string {
  const totalMin = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatRemaining(stopMs: number, nowMs: number): string {
  const diff = stopMs - nowMs;
  if (diff <= 0) return 'Ending now';
  return `${formatDuration(diff)} left`;
}

export function formatStartsIn(startMs: number, nowMs: number): string {
  const diff = startMs - nowMs;
  if (diff <= 60000) return 'Starting now';
  return `Starts in ${formatDuration(diff)}`;
}

export function formatTokenCountdown(expiryMs: number | null, nowMs: number): string {
  if (!expiryMs) return 'Live Token';
  const diff = expiryMs - nowMs;
  if (diff <= 0) return 'Token Expired — Refresh';
  return `Valid for ${formatDuration(diff)}`;
}

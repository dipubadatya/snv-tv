

import React, { useEffect, useState, useMemo } from 'react';
import {
  Clock,
  Film,
  Tv,
  Bell,
  BellRing,
  CalendarDays,
  ChevronRight,
  Info,
} from 'lucide-react';
import { Channel, EpgProgramme, Reminder } from '../types';
import { fetchChannelScheduleSmart } from '../utils/epgClient';
import {
  formatTimeIST,
  formatRemaining,
  formatStartsIn,
  formatDuration,
  getProgressPercent,
} from '../utils/time';

interface NowNextScheduleProps {
  channel: Channel | null;
  nowMs: number;
  reminders: Reminder[];
  onToggleReminder: (channel: Channel, prog: EpgProgramme) => void;
  onOpenFullGuide: () => void;
}

const ShowPoster: React.FC<{ src: string; title: string; isMovie: boolean; size?: 'md' | 'sm' }> = ({
  src,
  title,
  isMovie,
  size = 'md',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const dims =
    size === 'md'
      ? 'w-24 sm:w-28 h-[72px] sm:h-20 rounded-xl'
      : 'w-16 h-12 rounded-lg';

  if (!src || failed) {
    return (
      <div
        className={`${dims} shrink-0 bg-gradient-to-br from-white/[0.08] to-white/[0.02] border border-white/[0.08] flex items-center justify-center text-white/40`}
      >
        {isMovie ? (
          <Film className="w-4 h-4 text-amber-300/80" />
        ) : (
          <Tv className="w-4 h-4 text-white/50" />
        )}
      </div>
    );
  }

  return (
    <div className={`${dims} shrink-0 overflow-hidden bg-black/50 relative`}>
      <img
        src={src}
        alt={title}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15 rounded-[inherit]"
      />
    </div>
  );
};

export const NowNextSchedule: React.FC<NowNextScheduleProps> = ({
  channel,
  nowMs,
  reminders,
  onToggleReminder,
  onOpenFullGuide,
}) => {
  const [dayOffset, setDayOffset] = useState<0 | 1>(0);
  const [filter, setFilter] = useState<'upcoming' | 'all' | 'movies'>('upcoming');
  const [schedule, setSchedule] = useState<EpgProgramme[]>([]);
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<'xmltv' | 'jiotv-live' | 'none'>('none');

  useEffect(() => {
    if (!channel) {
      setSchedule([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchChannelScheduleSmart(channel.id, dayOffset, channel.name)
      .then((res) => {
        if (cancelled) return;
        setSchedule(res.items);
        setSource(res.source);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [channel?.id, dayOffset]);

  useEffect(() => {
    setDayOffset(0);
    setFilter('upcoming');
  }, [channel?.id]);

  const { nowProg, nextProg, followingList } = useMemo(() => {
    let nowP: EpgProgramme | null = null;
    let nextP: EpgProgramme | null = null;

    if (dayOffset === 0) {
      for (let i = 0; i < schedule.length; i++) {
        const p = schedule[i];
        if (p.start <= nowMs && p.stop > nowMs) {
          nowP = p;
          nextP = schedule[i + 1] || null;
          break;
        }
        if (p.start > nowMs) {
          nextP = p;
          break;
        }
      }
    }

    let list = schedule;
    if (filter === 'upcoming' && dayOffset === 0) {
      list = schedule.filter((p) => p.stop > nowMs);
    } else if (filter === 'movies') {
      list = schedule.filter((p) => p.isMovie || /movie|film|cinema/i.test(p.category));
    }

    return { nowProg: nowP, nextProg: nextP, followingList: list };
  }, [schedule, nowMs, filter, dayOffset]);

  const reminderIds = useMemo(() => new Set(reminders.map((r) => r.id)), [reminders]);

  if (!channel) return null;

  const progress = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;

  // Shared visionOS glass surface token
  const glassCard =
    'rounded-2xl bg-white/[0.045] border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_12px_32px_-8px_rgba(0,0,0,0.55)] backdrop-blur-2xl';

  return (
    <section className="space-y-4">
      {/* NOW ON AIR + UP NEXT PAIR */}
      {dayOffset === 0 && (nowProg || nextProg) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* NOW ON AIR */}
          <div className={`${glassCard} p-4 sm:p-5 flex flex-col justify-between`}>
            <div>
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-emerald-400 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                    On Air Now
                  </span>
                  {nowProg && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium truncate border ${
                        nowProg.isMovie
                          ? 'bg-amber-400/15 border-amber-300/20 text-amber-200'
                          : 'bg-white/[0.06] border-white/[0.08] text-white/70'
                      }`}
                    >
                      {nowProg.isMovie ? 'Movie' : nowProg.category}
                    </span>
                  )}
                </div>
                {nowProg && (
                  <span className="text-[11px] font-medium tabular-nums text-white/60 shrink-0">
                    {formatRemaining(nowProg.stop, nowMs)}
                  </span>
                )}
              </div>

              {nowProg ? (
                <div className="flex gap-3.5 sm:gap-4">
                  <ShowPoster src={nowProg.icon} title={nowProg.title} isMovie={nowProg.isMovie} />
                  <div className="min-w-0 flex-1">
                    <h3
                      className="text-[14.5px] sm:text-[15.5px] font-semibold tracking-[-0.015em] text-white/95 leading-snug line-clamp-1"
                      title={nowProg.title}
                    >
                      {nowProg.title}
                    </h3>
                    <p className="text-[11.5px] text-white/50 tabular-nums mt-1 flex items-center gap-1.5 flex-wrap">
                      <Clock className="w-3.5 h-3.5 text-white/40 shrink-0" />
                      <span>
                        {formatTimeIST(nowProg.start)} – {formatTimeIST(nowProg.stop)}
                      </span>
                      <span className="text-white/25">·</span>
                      <span>{formatDuration(nowProg.stop - nowProg.start)}</span>
                    </p>
                    {nowProg.desc && (
                      <p className="text-[12px] text-white/45 mt-1.5 line-clamp-2 leading-relaxed">
                        {nowProg.desc}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-white/50 py-3">Live broadcast in progress.</p>
              )}
            </div>

            {nowProg && (
              <div className="mt-4 pt-0.5">
                <div className="w-full h-[3px] rounded-full bg-white/[0.1] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)] transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* UP NEXT */}
          <div className={`${glassCard} p-4 sm:p-5 flex flex-col justify-between`}>
            <div>
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-white/55 shrink-0">
                    Up Next
                  </span>
                  {nextProg && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium truncate border ${
                        nextProg.isMovie
                          ? 'bg-amber-400/15 border-amber-300/20 text-amber-200'
                          : 'bg-white/[0.06] border-white/[0.08] text-white/70'
                      }`}
                    >
                      {nextProg.isMovie ? 'Movie' : nextProg.category}
                    </span>
                  )}
                </div>
                {nextProg && (
                  <span className="text-[11px] font-medium tabular-nums text-white/60 shrink-0">
                    {formatStartsIn(nextProg.start, nowMs)}
                  </span>
                )}
              </div>

              {nextProg ? (
                <div className="flex gap-3.5 sm:gap-4">
                  <ShowPoster src={nextProg.icon} title={nextProg.title} isMovie={nextProg.isMovie} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2.5">
                      <h3
                        className="text-[14.5px] sm:text-[15.5px] font-semibold tracking-[-0.015em] text-white/95 leading-snug line-clamp-1"
                        title={nextProg.title}
                      >
                        {nextProg.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onToggleReminder(channel, nextProg)}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] tracking-[-0.01em] transition-all duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                          reminderIds.has(nextProg.id)
                            ? 'bg-white text-[#090C12] font-semibold shadow-[0_2px_10px_rgba(255,255,255,0.22)]'
                            : 'bg-white/[0.08] border border-white/[0.12] hover:bg-white/[0.15] text-white/85 hover:text-white font-medium'
                        }`}
                      >
                        {reminderIds.has(nextProg.id) ? (
                          <>
                            <BellRing className="w-3 h-3" />
                            <span>Set</span>
                          </>
                        ) : (
                          <>
                            <Bell className="w-3 h-3" />
                            <span>Remind</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-[11.5px] text-white/50 tabular-nums mt-1 flex items-center gap-1.5 flex-wrap">
                      <Clock className="w-3.5 h-3.5 text-white/40 shrink-0" />
                      <span>
                        {formatTimeIST(nextProg.start)} – {formatTimeIST(nextProg.stop)}
                      </span>
                      <span className="text-white/25">·</span>
                      <span>{formatDuration(nextProg.stop - nextProg.start)}</span>
                    </p>
                    {nextProg.desc && (
                      <p className="text-[12px] text-white/45 mt-1.5 line-clamp-2 leading-relaxed">
                        {nextProg.desc}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-white/50 py-3">End of today&apos;s schedule.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULE TIMELINE FOR ACTIVE CHANNEL */}
      <div className={`${glassCard} p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-white/[0.07] border border-white/[0.1] flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4 text-white/75" />
            </div>
            <h3 className="text-[14.5px] sm:text-[15.5px] font-semibold tracking-[-0.015em] text-white/95 truncate">
              {channel.name} Schedule
            </h3>
            {source === 'jiotv-live' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/12 border border-emerald-400/20 text-emerald-300 text-[10px] font-medium shrink-0">
                <span className="w-1 h-1 rounded-full bg-emerald-400" />
                Live EPG
              </span>
            )}
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {/* Day Toggle Pill */}
            <div className="flex items-center bg-white/[0.05] border border-white/[0.09] p-0.5 rounded-full text-[11.5px]">
              <button
                type="button"
                onClick={() => setDayOffset(0)}
                className={`px-3 py-1 rounded-full transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                  dayOffset === 0
                    ? 'bg-white text-[#090C12] font-semibold shadow-sm'
                    : 'text-white/60 hover:text-white font-medium'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setDayOffset(1)}
                className={`px-3 py-1 rounded-full transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                  dayOffset === 1
                    ? 'bg-white text-[#090C12] font-semibold shadow-sm'
                    : 'text-white/60 hover:text-white font-medium'
                }`}
              >
                Tomorrow
              </button>
            </div>

            {/* Filter Toggle Pill */}
            <div className="flex items-center bg-white/[0.05] border border-white/[0.09] p-0.5 rounded-full text-[11.5px]">
              {(['upcoming', 'all', 'movies'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-full transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    filter === f
                      ? 'bg-white/[0.16] text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]'
                      : 'text-white/60 hover:text-white font-medium'
                  }`}
                >
                  {f === 'movies' ? 'Movies' : f === 'upcoming' ? 'Upcoming' : 'Full Day'}
                </button>
              ))}
            </div>

            {/* Full TV Guide Link Pill */}
            <button
              type="button"
              onClick={onOpenFullGuide}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/[0.07] border border-white/[0.11] hover:bg-white/[0.14] text-[11.5px] font-medium text-white/85 hover:text-white transition-all duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <span>TV Guide</span>
              <ChevronRight className="w-3.5 h-3.5 text-white/55" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06]"
              >
                <div className="w-16 h-12 rounded-lg bg-white/[0.06] animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-24 rounded bg-white/[0.06] animate-pulse" />
                  <div className="h-3.5 w-3/4 rounded bg-white/[0.08] animate-pulse" />
                  <div className="h-3 w-16 rounded bg-white/[0.04] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : followingList.length === 0 ? (
          <div className="py-8 px-4 text-center rounded-xl bg-white/[0.025] border border-white/[0.06]">
            <Info className="w-4 h-4 text-white/40 mx-auto mb-2" />
            <p className="text-[12.5px] text-white/60">
              {dayOffset === 1
                ? 'Tomorrow schedule loads from JioTV EPG when available.'
                : filter === 'movies'
                ? 'No movies scheduled today. Try Upcoming or Full Day.'
                : 'Schedule not published for this channel today.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-2.5 max-h-[300px] overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.16)_transparent]">
            {followingList.map((prog) => {
              const isLiveNow = prog.start <= nowMs && prog.stop > nowMs;
              const isFuture = prog.start > nowMs;
              const reminded = reminderIds.has(prog.id);

              return (
                <div
                  key={prog.id}
                  className={`flex items-start gap-3 p-2.5 rounded-xl border transition-all duration-150 ${
                    isLiveNow
                      ? 'bg-white/[0.09] border-emerald-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                      : 'bg-white/[0.025] border-white/[0.06] hover:bg-white/[0.065] hover:border-white/[0.12]'
                  }`}
                >
                  <ShowPoster src={prog.icon} title={prog.title} isMovie={prog.isMovie} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-[11px] tabular-nums font-medium ${
                          isLiveNow ? 'text-emerald-300' : 'text-white/50'
                        }`}
                      >
                        {formatTimeIST(prog.start)} – {formatTimeIST(prog.stop)}
                      </span>
                      {isLiveNow ? (
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-semibold tracking-[0.06em] text-emerald-400 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
                          LIVE
                        </span>
                      ) : isFuture ? (
                        <button
                          type="button"
                          onClick={() => onToggleReminder(channel, prog)}
                          title={reminded ? 'Cancel Reminder' : 'Set Reminder'}
                          className={`p-1.5 rounded-full transition-all duration-150 active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                            reminded
                              ? 'bg-white text-[#090C12] shadow-sm'
                              : 'text-white/45 hover:text-white hover:bg-white/[0.1]'
                          }`}
                        >
                          {reminded ? (
                            <BellRing className="w-3 h-3" />
                          ) : (
                            <Bell className="w-3 h-3" />
                          )}
                        </button>
                      ) : null}
                    </div>
                    <p
                      className="text-[12.5px] font-semibold tracking-[-0.01em] text-white/95 truncate mt-0.5"
                      title={prog.title}
                    >
                      {prog.title}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                          prog.isMovie
                            ? 'bg-amber-400/15 border-amber-300/20 text-amber-200'
                            : 'bg-white/[0.05] border-white/[0.08] text-white/55'
                        }`}
                      >
                        {prog.isMovie ? 'Movie' : prog.category}
                      </span>
                      <span className="text-[10px] text-white/40 tabular-nums">
                        {formatDuration(prog.stop - prog.start)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
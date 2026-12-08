
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, ChevronRight, Film, Tv } from 'lucide-react';
import { Channel, EpgProgramme, Reminder } from '../types';
import { ChannelLogo } from './ChannelLogo';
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

const OK = '#7FC8A0';
const VISIBLE = 8;

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80';

const isFilm = (p: EpgProgramme) => p.isMovie || /movie|film|cinema/i.test(p.category || '');
const kindLabel = (p: EpgProgramme) => (isFilm(p) ? 'Film' : p.category || 'Show');

const Styles: React.FC = () => (
  <style>{`
@keyframes nnFade { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
.nn-fade { animation: nnFade .18s ease-out both; }
.snv-nn-glass { background: rgba(21, 24, 28, 0.96); }
.snv-nn-soft { background: rgba(255, 255, 255, 0.025); }
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .snv-nn-glass {
    background: rgba(21, 24, 28, 0.78);
    backdrop-filter: blur(22px) saturate(118%);
    -webkit-backdrop-filter: blur(22px) saturate(118%);
  }
}
@media (prefers-reduced-transparency: reduce) {
  .snv-nn-glass {
    background: rgba(21, 24, 28, 0.98) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}
@media (prefers-reduced-motion: reduce) { .nn-fade { animation: none !important; } }
`}</style>
);

/* ------------------------------------------------------------------ */
/* Artwork: never stays blank, retries once, falls back to an icon     */
/* ------------------------------------------------------------------ */

const Artwork: React.FC<{
  src?: string;
  film: boolean;
  className: string;
  iconClass?: string;
}> = ({ src, film, className, iconClass = 'h-4 w-4' }) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(!src);
  const [visible, setVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setFailed(!src);
    setVisible(false);
    setAttempt(0);
    const node = imgRef.current;
    if (node?.complete && node.naturalWidth > 0) setVisible(true);
  }, [src]);

  useEffect(() => {
    if (!src || failed || visible) return undefined;
    const t = window.setTimeout(() => setVisible(true), 1800);
    return () => window.clearTimeout(t);
  }, [src, failed, visible, attempt]);

  const attach = (node: HTMLImageElement | null) => {
    imgRef.current = node;
    if (node?.complete && node.naturalWidth > 0) setVisible(true);
  };

  const onError = () => {
    if (attempt === 0) {
      setAttempt(1);
      setVisible(false);
      return;
    }
    setFailed(true);
  };

  return (
    <div className={`relative shrink-0 overflow-hidden ${className}`} style={{ background: '#20232A' }}>
      {src && !failed && (
        <img
          key={`${src}_${attempt}`}
          ref={attach}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy={attempt === 0 ? 'no-referrer' : undefined}
          onLoad={() => setVisible(true)}
          onError={onError}
          className={`h-full w-full object-cover motion-safe:transition-opacity motion-safe:duration-200 ${visible ? 'opacity-100' : 'opacity-0'
            }`}
        />
      )}
      {(!src || failed) && (
        <div className="absolute inset-0 flex items-center justify-center text-white/24">
          {film ? <Film className={iconClass} /> : <Tv className={iconClass} />}
        </div>
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/[0.07]"
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

const RemindButton: React.FC<{
  reminded: boolean;
  title: string;
  onClick: () => void;
}> = ({ reminded, title, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={reminded}
    aria-label={reminded ? `Cancel reminder for ${title}` : `Remind me when ${title} starts`}
    title={reminded ? 'Reminder set' : 'Remind me'}
    className={`flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold transition-colors duration-150 sm:w-auto sm:px-3 ${FOCUS} ${reminded
      ? 'bg-white text-[#1D2025]'
      : 'border border-white/[0.14] bg-white/[0.045] text-white/80 hover:bg-white/[0.10] hover:text-white'
      }`}
  >
    {reminded ? <Check className="h-4 w-4" strokeWidth={2.6} /> : <Bell className="h-4 w-4" />}
    <span className="hidden sm:inline">{reminded ? 'Set' : 'Remind'}</span>
  </button>
);

const SegButton: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ active, onClick, children }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`h-9 rounded-full px-3.5 text-[13px] transition-colors duration-150 ${FOCUS} ${active ? 'bg-white font-semibold text-[#1D2025]' : 'font-medium text-white/62 hover:text-white'
      }`}
  >
    {children}
  </button>
);

/* ------------------------------------------------------------------ */
/* Compact now / next card                                             */
/* ------------------------------------------------------------------ */

const NowNextCard: React.FC<{
  type: 'now' | 'next';
  prog: EpgProgramme;
  nowMs: number;
  reminded?: boolean;
  onRemind?: () => void;
}> = ({ type, prog, nowMs, reminded = false, onRemind }) => {
  const live = type === 'now';
  const pct = live ? getProgressPercent(prog.start, prog.stop, nowMs) : 0;

  return (
    <article className="snv-nn-soft relative overflow-hidden rounded-2xl border border-white/[0.09]">
      {live && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-white"
        />
      )}

      <div className="flex min-h-[88px] items-center gap-3 p-3">
        <Artwork
          src={prog.icon}
          film={isFilm(prog)}
          className="h-[60px] w-[100px] rounded-xl sm:h-[66px] sm:w-[112px]"
          iconClass="h-5 w-5"
        />

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            {live ? (
              <span
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#7FC8A0]/[0.12] px-2 py-0.5 text-[11px] font-semibold"
                style={{ color: OK }}
              >
                <span className="h-[6px] w-[6px] rounded-full" style={{ background: OK }} />
                On now
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-white/[0.07] px-2 py-0.5 text-[11px] font-semibold text-white/60">
                Next
              </span>
            )}
            <span className="min-w-0 truncate text-[12px] tabular-nums text-white/45">
              {live ? `${formatRemaining(prog.stop, nowMs)} left` : formatStartsIn(prog.start, nowMs)}
            </span>
          </div>

          <h3 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-white" title={prog.title}>
            {prog.title}
          </h3>

          <p className="mt-0.5 truncate text-[12.5px] tabular-nums text-white/48">
            {formatTimeIST(prog.start)} to {formatTimeIST(prog.stop)} · {kindLabel(prog)}
          </p>

          {live && (
            <span aria-hidden="true" className="mt-2 block h-[2px] w-full max-w-[180px] overflow-hidden rounded-full bg-white/12">
              <span
                className="block h-full rounded-full bg-white transition-[width] duration-1000 ease-linear"
                style={{ width: `${pct}%` }}
              />
            </span>
          )}
        </div>

        {!live && onRemind && <RemindButton reminded={reminded} title={prog.title} onClick={onRemind} />}
      </div>
    </article>
  );
};

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export const NowNextSchedule: React.FC<NowNextScheduleProps> = ({
  channel,
  nowMs,
  reminders,
  onToggleReminder,
  onOpenFullGuide,
}) => {
  const [dayOffset, setDayOffset] = useState<0 | 1>(0);
  const [filmsOnly, setFilmsOnly] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [schedule, setSchedule] = useState<EpgProgramme[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!channel) {
      setSchedule([]);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    fetchChannelScheduleSmart(channel.id, dayOffset, channel.name)
      .then((res) => {
        if (!cancelled) setSchedule(res.items);
      })
      .catch(() => {
        if (!cancelled) setSchedule([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel?.id, dayOffset]);

  /* New channel: start fresh on today */
  useEffect(() => {
    setDayOffset(0);
    setFilmsOnly(false);
    setShowEarlier(false);
  }, [channel?.id]);

  /* Any filter change collapses the list again */
  useEffect(() => {
    setExpanded(false);
  }, [channel?.id, dayOffset, filmsOnly, showEarlier]);

  const { nowProg, nextProg, list, earlierCount } = useMemo(() => {
    let nowP: EpgProgramme | null = null;
    let nextP: EpgProgramme | null = null;

    if (dayOffset === 0) {
      for (let i = 0; i < schedule.length; i += 1) {
        const p = schedule[i];
        if (p.start <= nowMs && p.stop > nowMs) {
          nowP = p;
          nextP = schedule[i + 1] || null;
          break;
        }
      }
      if (!nowP) nextP = schedule.find((p) => p.start > nowMs) || null;
    }

    const passFilm = (p: EpgProgramme) => !filmsOnly || isFilm(p);
    let rest = schedule.filter((p) => p !== nowP && p !== nextP);
    let earlier = 0;

    if (dayOffset === 0) {
      earlier = rest.filter((p) => p.stop <= nowMs).filter(passFilm).length;
      if (!showEarlier) rest = rest.filter((p) => p.stop > nowMs);
    }

    return {
      nowProg: nowP,
      nextProg: nextP,
      list: rest.filter(passFilm),
      earlierCount: earlier,
    };
  }, [schedule, nowMs, dayOffset, filmsOnly, showEarlier]);

  const isReminded = (id: string) => reminders.some((r) => r.id === id);

  /* No channel picked yet */
  if (!channel) {
    return (
      <section className="snv-nn-glass rounded-2xl border border-white/[0.10] px-5 py-8 text-center">
        <Styles />
        <Tv className="mx-auto mb-2 h-5 w-5 text-white/30" />
        <p className="text-[14px] font-medium text-white/80">Pick a channel to see its schedule</p>
      </section>
    );
  }

  const shown = expanded ? list : list.slice(0, VISIBLE);
  const hidden = list.length - shown.length;

  return (
    <section
      aria-label={`Schedule for ${channel.name}`}
      className="snv-nn-glass relative overflow-hidden rounded-2xl border border-white/[0.10] shadow-[0_20px_56px_-32px_rgba(0,0,0,0.9)]"
    >
      <Styles />
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/15" />

      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <ChannelLogo src={channel.logo} name={channel.name} size="sm" />
          <div className="min-w-0">
            <h2 className="truncate text-[17px] font-semibold tracking-[-0.015em] text-white">Schedule</h2>
            <p className="truncate text-[12.5px] text-white/48">{channel.name}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenFullGuide}
          className={`inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-white/[0.12] bg-white/[0.05] pl-3.5 pr-2.5 text-[13px] font-semibold text-white/85 transition-colors duration-150 hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
        >
          Full guide
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-2 px-4 pb-3">
        <div className="flex rounded-full border border-white/[0.10] bg-white/[0.035] p-0.5">
          <SegButton active={dayOffset === 0} onClick={() => setDayOffset(0)}>
            Today
          </SegButton>
          <SegButton active={dayOffset === 1} onClick={() => setDayOffset(1)}>
            Tomorrow
          </SegButton>
        </div>

        <button
          type="button"
          aria-pressed={filmsOnly}
          onClick={() => setFilmsOnly((v) => !v)}
          className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] transition-colors duration-150 ${FOCUS} ${filmsOnly
            ? 'border-white bg-white font-semibold text-[#1D2025]'
            : 'border-white/[0.12] bg-white/[0.04] font-medium text-white/68 hover:text-white'
            }`}
        >
          {filmsOnly ? <Check className="h-3.5 w-3.5" strokeWidth={2.75} /> : <Film className="h-3.5 w-3.5" />}
          Films
        </button>
      </div>

      <div className="border-t border-white/[0.07] px-3 pb-3 pt-3">
        {loading && schedule.length === 0 ? (
          /* Skeleton */
          <div className="space-y-2 motion-safe:animate-pulse">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl px-2 py-2">
                <div className="h-4 w-14 rounded bg-white/[0.07]" />
                <div className="h-10 w-[68px] rounded-lg bg-white/[0.06]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 w-3/4 rounded bg-white/[0.08]" />
                  <div className="h-3 w-1/3 rounded bg-white/[0.05]" />
                </div>
              </div>
            ))}
          </div>
        ) : schedule.length === 0 ? (
          /* No guide data */
          <div className="px-4 py-8 text-center">
            <p className="text-[14px] font-medium text-white/80">No schedule for this channel</p>
            <p className="mx-auto mt-1 max-w-[280px] text-[13px] leading-relaxed text-white/45">
              This channel does not share show timings{dayOffset === 1 ? ' for tomorrow' : ''}. You can still watch it live.
            </p>
          </div>
        ) : (
          <div key={`${dayOffset}_${filmsOnly}`} className="nn-fade space-y-3">
            {/* On now + Next */}
            {dayOffset === 0 && (nowProg || nextProg) && (
              <div className="grid gap-2 md:grid-cols-2">
                {nowProg && <NowNextCard type="now" prog={nowProg} nowMs={nowMs} />}
                {nextProg && (
                  <NowNextCard
                    type="next"
                    prog={nextProg}
                    nowMs={nowMs}
                    reminded={isReminded(nextProg.id)}
                    onRemind={() => onToggleReminder(channel, nextProg)}
                  />
                )}
              </div>
            )}

            {/* Earlier toggle */}
            {dayOffset === 0 && earlierCount > 0 && (
              <button
                type="button"
                onClick={() => setShowEarlier((v) => !v)}
                className={`w-full rounded-xl py-2 text-[13px] font-medium text-white/55 transition-colors hover:bg-white/[0.04] hover:text-white ${FOCUS}`}
              >
                {showEarlier ? 'Hide earlier shows' : `Show ${earlierCount} earlier ${earlierCount === 1 ? 'show' : 'shows'}`}
              </button>
            )}

            {/* Rest of the day */}
            {list.length > 0 ? (
              <div>
                <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">
                  {dayOffset === 0 ? 'Later today' : 'Tomorrow'}
                </p>

                <ul className="space-y-0.5">
                  {shown.map((p) => {
                    const past = dayOffset === 0 && p.stop <= nowMs;
                    const upcoming = p.start > nowMs;
                    const reminded = isReminded(p.id);
                    const film = isFilm(p);

                    return (
                      <li
                        key={p.id}
                        className={`flex min-h-[60px] items-center gap-3 rounded-xl px-2 py-2 transition-colors duration-150 hover:bg-white/[0.04] ${past ? 'opacity-45' : ''
                          }`}
                      >
                        <span className="w-[58px] shrink-0 text-[13px] font-medium tabular-nums text-white/70">
                          {formatTimeIST(p.start)}
                        </span>

                        <Artwork src={p.icon} film={film} className="h-10 w-[68px] rounded-lg" />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-medium text-white/90" title={p.title}>
                            {p.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-white/45">
                            {film && <Film className="h-3 w-3 shrink-0" />}
                            <span className="truncate">
                              {formatDuration(p.stop - p.start)} · {kindLabel(p)}
                            </span>
                          </p>
                        </div>

                        {upcoming && (
                          <RemindButton
                            reminded={reminded}
                            title={p.title}
                            onClick={() => onToggleReminder(channel, p)}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>

                {hidden > 0 && (
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    className={`mt-2 h-10 w-full rounded-full border border-white/[0.10] bg-white/[0.04] text-[13px] font-semibold text-white/80 transition-colors hover:bg-white/[0.09] hover:text-white ${FOCUS}`}
                  >
                    Show {hidden} more
                  </button>
                )}
              </div>
            ) : (
              filmsOnly && (
                <p className="px-2 py-4 text-center text-[13px] text-white/45">
                  No films {dayOffset === 0 ? 'later today' : 'tomorrow'} on this channel.
                </p>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
};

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

const SURFACE = '#1D2025';
const SUNK = '#191C20';
const OK = '#7FC8A0';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80';

const isFilm = (p: EpgProgramme) => p.isMovie || /movie|film|cinema/i.test(p.category || '');
const kindLabel = (p: EpgProgramme) => (isFilm(p) ? 'Film' : p.category || 'Show');

const Motion: React.FC = () => (
  <style>{`
@keyframes nnFade { from { opacity:0 } to { opacity:1 } }
.nn-fade { animation: nnFade .2s ease-out both }
@media (prefers-reduced-motion:reduce) { .nn-fade { animation:none !important } }
`}</style>
);

/* ------------------------------------------------------------------ */
/* Artwork                                                             */
/* ------------------------------------------------------------------ */

const Artwork: React.FC<{
  src?: string;
  film: boolean;
  className: string;
  iconClass?: string;
}> = ({ src, film, className, iconClass = 'h-4 w-4' }) => {
  const [st, setSt] = useState<'idle' | 'ok' | 'fail'>(src ? 'idle' : 'fail');

  useEffect(() => {
    setSt(src ? 'idle' : 'fail');
  }, [src]);

  return (
    <div
      className={`relative shrink-0 overflow-hidden ${className}`}
      style={{ background: '#20232A' }}
    >
      {src && st !== 'fail' && (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setSt('ok')}
          onError={() => setSt('fail')}
          className={`h-full w-full object-cover motion-safe:transition-opacity motion-safe:duration-300 ${st === 'ok' ? 'opacity-100' : 'opacity-0'
            }`}
        />
      )}
      {(st === 'fail' || !src) && (
        <div className="absolute inset-0 flex items-center justify-center text-white/20">
          {film ? <Film className={iconClass} /> : <Tv className={iconClass} />}
        </div>
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/[0.06]"
      />
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Remind button                                                       */
/* ------------------------------------------------------------------ */

const RemindButton: React.FC<{
  reminded: boolean;
  title: string;
  onClick: () => void;
  wide?: boolean;
}> = ({ reminded, title, onClick, wide }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={reminded}
    aria-label={reminded ? `Cancel reminder for ${title}` : `Remind me when ${title} starts`}
    title={reminded ? 'Cancel reminder' : 'Remind me'}
    className={`flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg text-[14px] font-semibold transition-colors duration-150 ${FOCUS} ${wide ? 'w-full' : 'w-10 sm:w-auto sm:px-3.5'
      } ${reminded
        ? 'bg-white text-[#1D2025]'
        : 'border border-white/15 text-white/85 hover:bg-white/[0.07] hover:text-white'
      }`}
  >
    {reminded
      ? <Check className="h-4 w-4" strokeWidth={2.5} />
      : <Bell className="h-4 w-4" />}
    <span className={wide ? '' : 'hidden sm:inline'}>
      {reminded ? 'Reminder set' : 'Remind me'}
    </span>
  </button>
);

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
  const [schedule, setSchedule] = useState<EpgProgramme[]>([]);
  const [loading, setLoading] = useState(false);

  const listRef = useRef<HTMLUListElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);   // inner scroll, desktop only

  /* Fetch schedule */
  useEffect(() => {
    if (!channel) { setSchedule([]); return undefined; }
    let cancelled = false;
    setLoading(true);
    fetchChannelScheduleSmart(channel.id, dayOffset, channel.name)
      .then((res) => { if (!cancelled) setSchedule(res.items); })
      .catch(() => { if (!cancelled) setSchedule([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel?.id, dayOffset]);

  /* Reset on channel change */
  useEffect(() => {
    setDayOffset(0);
    setFilmsOnly(false);
    setShowEarlier(false);
  }, [channel?.id]);

  const { nowProg, nextProg, list, earlierCount } = useMemo(() => {
    let nowP: EpgProgramme | null = null;
    let nextP: EpgProgramme | null = null;

    if (dayOffset === 0) {
      for (let i = 0; i < schedule.length; i += 1) {
        const p = schedule[i];
        if (p.start <= nowMs && p.stop > nowMs) { nowP = p; nextP = schedule[i + 1] || null; break; }
        if (p.start > nowMs) { nextP = p; break; }
      }
    }

    const base = filmsOnly ? schedule.filter(isFilm) : schedule;
    const past = dayOffset === 0 ? base.filter((p) => p.stop <= nowMs) : [];
    const shown =
      dayOffset === 0 && !showEarlier ? base.filter((p) => p.stop > nowMs) : base;

    return { nowProg: nowP, nextProg: nextP, list: shown, earlierCount: past.length };
  }, [schedule, nowMs, filmsOnly, showEarlier, dayOffset]);

  const reminderIds = useMemo(() => new Set(reminders.map((r) => r.id)), [reminders]);

  /* Scroll live row into view ONLY inside the desktop scroll container.
     Never call scrollIntoView on the page — that is what caused the stuck scroll. */
  useEffect(() => {
    if (!showEarlier) return;
    const container = scrollRef.current;
    // If the container doesn't actually scroll (mobile / not constrained), do nothing
    if (!container || container.scrollHeight <= container.clientHeight) return;
    const el = listRef.current?.querySelector<HTMLElement>('[data-live="true"]');
    if (!el) return;
    container.scrollTo({
      top: Math.max(0, el.offsetTop - container.clientHeight / 3),
      behavior: 'smooth',
    });
  }, [showEarlier]);

  /* Remote: Up / Down between buttons */
  const onListKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const btns = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>('button') ?? [],
    );
    const i = btns.indexOf(document.activeElement as HTMLElement);
    if (i === -1) return;
    const next = e.key === 'ArrowDown' ? i + 1 : i - 1;
    if (next < 0 || next >= btns.length) return;
    e.preventDefault();
    e.stopPropagation();
    btns[next].focus();
    // safe: only scrolls the nearest scroll ancestor, which on mobile IS the page
    btns[next].scrollIntoView({ block: 'nearest' });
  };

  if (!channel) return null;

  const progress = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
  const showPair = dayOffset === 0 && (nowProg || nextProg);
  const both = Boolean(nowProg && nextProg);

  const segBtn = (active: boolean) =>
    `h-9 rounded-full px-4 text-[14px] transition-colors duration-200 ${FOCUS} ${active
      ? 'bg-white font-semibold text-[#1D2025]'
      : 'font-medium text-white/60 hover:text-white'
    }`;

  const emptyText =
    dayOffset === 1
      ? "Tomorrow's shows are not listed yet. Check again later tonight."
      : filmsOnly
        ? 'No films scheduled on this channel today.'
        : 'This channel has not shared its show timings.';

  return (
    <section className="space-y-3">
      <Motion />

      {/* ---- ON NOW + NEXT ---------------------------------------- */}
      {showPair && (
        <div className={`grid grid-cols-1 gap-3 ${both ? 'md:grid-cols-2' : ''}`}>

          {/* ON NOW */}
          {nowProg && (
            <article
              className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08]"
              style={{ background: SUNK }}
            >
              {/* Artwork hero */}
              <div className="relative">
                <Artwork
                  src={nowProg.icon}
                  film={isFilm(nowProg)}
                  className="aspect-[16/7] w-full"
                  iconClass="h-7 w-7"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 to-transparent"
                />
                {/* Status pills */}
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 text-[12px] font-medium text-white backdrop-blur-sm">
                  <span className="h-[6px] w-[6px] rounded-full" style={{ background: OK }} />
                  On now
                </span>
                <span className="absolute right-3 top-3 rounded-md bg-black/70 px-2 py-1 text-[12px] tabular-nums font-medium text-white backdrop-blur-sm">
                  {formatRemaining(nowProg.stop, nowMs)} left
                </span>
                {/* Progress */}
                <div
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-white/15"
                  role="progressbar"
                  aria-label="Progress through this show"
                  aria-valuenow={Math.round(progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full bg-white transition-[width] duration-1000 ease-linear"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="p-4">
                <h3
                  className="line-clamp-1 text-[18px] font-semibold tracking-[-0.015em] text-white sm:text-[19px]"
                  title={nowProg.title}
                >
                  {nowProg.title}
                </h3>
                <p className="mt-1 truncate text-[13px] tabular-nums text-white/50">
                  {formatTimeIST(nowProg.start)} to {formatTimeIST(nowProg.stop)}
                  {' · '}{kindLabel(nowProg)}
                </p>
                {nowProg.desc && (
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-white/40">
                    {nowProg.desc}
                  </p>
                )}
              </div>
            </article>
          )}

          {/* NEXT */}
          {nextProg && (
            <article
              className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08]"
              style={{ background: SUNK }}
            >
              {/*
                Phone:   thumbnail left, text right (compact, no wasted height)
                md+:     thumbnail on top, text below (matches On Now layout)
              */}
              <div className="flex items-start gap-3 p-4 md:flex-col md:gap-0 md:p-0">
                <Artwork
                  src={nextProg.icon}
                  film={isFilm(nextProg)}
                  className="h-[72px] w-[128px] shrink-0 rounded-xl md:aspect-[16/7] md:h-auto md:w-full md:rounded-none"
                  iconClass="h-5 w-5"
                />
                <div className="min-w-0 flex-1 md:p-4 md:pb-0">
                  <p className="text-[13px] font-medium text-white/55">
                    Next · {formatStartsIn(nextProg.start, nowMs)}
                  </p>
                  <h3
                    className="mt-0.5 line-clamp-1 text-[16px] font-semibold tracking-[-0.01em] text-white sm:text-[17px]"
                    title={nextProg.title}
                  >
                    {nextProg.title}
                  </h3>
                  <p className="mt-0.5 truncate text-[13px] tabular-nums text-white/50">
                    {formatTimeIST(nextProg.start)} to {formatTimeIST(nextProg.stop)}
                    {' · '}{kindLabel(nextProg)}
                  </p>
                </div>
              </div>

              <div className="p-4 pt-3">
                <RemindButton
                  wide
                  reminded={reminderIds.has(nextProg.id)}
                  title={nextProg.title}
                  onClick={() => onToggleReminder(channel, nextProg)}
                />
              </div>
            </article>
          )}
        </div>
      )}

      {/* ---- SCHEDULE --------------------------------------------- */}
      <div
        className="overflow-hidden rounded-2xl border border-white/[0.08]"
        style={{ background: SURFACE }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <ChannelLogo src={channel.logo} name={channel.name} size="sm" />
            <div className="min-w-0">
              <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-white">
                {dayOffset === 0 ? "Today's shows" : "Tomorrow's shows"}
              </h3>
              <p className="truncate text-[13px] text-white/45">On {channel.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenFullGuide}
            className={`flex h-10 shrink-0 items-center gap-1 rounded-lg pl-3 pr-2 text-[14px] font-medium text-white/75 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white ${FOCUS}`}
          >
            All channels
            <ChevronRight className="h-4 w-4 text-white/45" />
          </button>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-4 pb-3">
          <div
            role="group"
            aria-label="Choose day"
            className="flex items-center rounded-full border border-white/[0.08] bg-white/[0.04] p-0.5"
          >
            <button type="button" aria-pressed={dayOffset === 0} onClick={() => setDayOffset(0)} className={segBtn(dayOffset === 0)}>Today</button>
            <button type="button" aria-pressed={dayOffset === 1} onClick={() => setDayOffset(1)} className={segBtn(dayOffset === 1)}>Tomorrow</button>
          </div>

          <button
            type="button"
            aria-pressed={filmsOnly}
            onClick={() => setFilmsOnly((v) => !v)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[14px] transition-colors duration-150 ${FOCUS} ${filmsOnly
                ? 'border-white bg-white font-semibold text-[#1D2025]'
                : 'border-white/10 font-medium text-white/65 hover:bg-white/[0.05] hover:text-white'
              }`}
          >
            {filmsOnly && <Check className="-ml-0.5 h-3.5 w-3.5" strokeWidth={2.75} />}
            Films only
          </button>
        </div>

        {/* List body */}
        {loading ? (
          <ul className="space-y-0.5 p-2 motion-safe:animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 px-2 py-2">
                {/* time column placeholder */}
                <div className="hidden h-4 w-14 shrink-0 rounded bg-white/[0.07] sm:block" />
                {/* thumbnail placeholder — always visible */}
                <div className="h-[42px] w-[76px] shrink-0 rounded-lg bg-white/[0.06] sm:h-[50px] sm:w-[88px]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-4 w-3/5 rounded bg-white/[0.07]" />
                  <div className="h-3 w-2/5 rounded bg-white/[0.04]" />
                </div>
              </li>
            ))}
          </ul>
        ) : list.length === 0 && earlierCount === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="mx-auto max-w-[280px] text-[14px] leading-relaxed text-white/55">
              {emptyText}
            </p>
            {filmsOnly && (
              <button
                type="button"
                onClick={() => setFilmsOnly(false)}
                className={`mt-4 inline-flex h-10 items-center rounded-lg border border-white/15 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
              >
                Show all shows
              </button>
            )}
          </div>
        ) : (
          <>
            {dayOffset === 0 && earlierCount > 0 && (
              <button
                type="button"
                onClick={() => setShowEarlier((v) => !v)}
                className={`w-full px-4 py-3 text-left text-[13px] font-medium text-white/50 transition-colors duration-150 hover:text-white ${FOCUS}`}
              >
                {showEarlier
                  ? 'Hide earlier shows'
                  : `Show ${earlierCount} earlier ${earlierCount === 1 ? 'show' : 'shows'}`}
              </button>
            )}

            {/*
              KEY FIX — scroll trap:
              Mobile:   no max-height, no overflow → list flows with the page,
                        touch scroll is never trapped inside a nested container.
              sm and up: constrained height + inner scroll, overscroll-contain
                        keeps it tidy in the panel layout.
            */}
            <div
              ref={scrollRef}
              className="sm:max-h-[460px] sm:overflow-y-auto sm:overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <ul
                ref={listRef}
                key={`${dayOffset}-${filmsOnly}-${showEarlier}`}
                onKeyDown={onListKeyDown}
                className="nn-fade space-y-0.5 px-2 pb-2"
              >
                {list.map((prog) => {
                  const live = prog.start <= nowMs && prog.stop > nowMs;
                  const ended = prog.stop <= nowMs;
                  const future = prog.start > nowMs;
                  const pct = live ? getProgressPercent(prog.start, prog.stop, nowMs) : 0;

                  return (
                    <li
                      key={prog.id}
                      data-live={live ? 'true' : undefined}
                      className={`relative flex min-h-[62px] items-center gap-3 rounded-xl px-2 py-2 transition-colors duration-150 ${live ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]'
                        } ${ended ? 'opacity-40' : ''}`}
                    >
                      {live && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r bg-white"
                        />
                      )}

                      {/* Time column — desktop only (on mobile it goes in the subtitle) */}
                      <div className="hidden w-[64px] shrink-0 pl-1 sm:block">
                        <p className={`text-[14px] tabular-nums ${live ? 'font-semibold text-white' : 'font-medium text-white/65'}`}>
                          {formatTimeIST(prog.start)}
                        </p>
                        {live && (
                          <p className="mt-0.5 text-[12px] font-medium" style={{ color: OK }}>
                            On now
                          </p>
                        )}
                      </div>

                      {/* Thumbnail — ALWAYS visible (this was the mobile bug) */}
                      <Artwork
                        src={prog.icon}
                        film={isFilm(prog)}
                        className="h-[42px] w-[76px] rounded-lg sm:h-[50px] sm:w-[88px]"
                      />

                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[15px] ${live ? 'font-semibold text-white' : 'font-medium text-white/90'}`}
                          title={prog.title}
                        >
                          {prog.title}
                        </p>
                        <p className="mt-0.5 truncate text-[13px] tabular-nums text-white/45">
                          {/* On mobile, include the start time inline */}
                          <span className="sm:hidden">
                            {live
                              ? <span style={{ color: OK }}>On now · </span>
                              : `${formatTimeIST(prog.start)} · `}
                          </span>
                          {kindLabel(prog)} · {formatDuration(prog.stop - prog.start)}
                        </p>
                        {live && (
                          <span
                            aria-hidden="true"
                            className="mt-1.5 block h-[2px] w-full max-w-[160px] overflow-hidden rounded-full bg-white/10"
                          >
                            <span
                              className="block h-full rounded-full bg-white"
                              style={{ width: `${pct}%` }}
                            />
                          </span>
                        )}
                      </div>

                      {future && (
                        <RemindButton
                          reminded={reminderIds.has(prog.id)}
                          title={prog.title}
                          onClick={() => onToggleReminder(channel, prog)}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
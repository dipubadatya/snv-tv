
import React, { useEffect, useState, useRef, useMemo } from 'react';
import {
  CalendarClock,
  Play,
  Bell,
  BellRing,
  Clock,
  Film,
  Loader2,
  LocateFixed,
  X,
} from 'lucide-react';
import { Channel, EpgProgramme, Reminder } from '../types';
import { ChannelLogo } from './ChannelLogo';
import {
  formatTimeIST,
  formatHourMarkIST,
  formatDuration,
  formatRemaining,
  formatStartsIn,
} from '../utils/time';

interface TVGuideGridProps {
  allChannels: Channel[];
  favorites: Set<string>;
  nowMs: number;
  reminders: Reminder[];
  onWatchChannel: (ch: Channel) => void;
  onToggleReminder: (ch: Channel, prog: EpgProgramme) => void;
}

const GUIDE_TABS = [
  { id: 'Hindi', type: 'language', label: 'Hindi' },
  { id: 'Odia', type: 'language', label: 'Odia' },
  { id: 'Telugu', type: 'language', label: 'Telugu' },
  { id: 'Kids', type: 'genre', label: 'Kids' },
  { id: 'Devotional', type: 'genre', label: 'Devotional' },
  { id: 'Movies', type: 'genre', label: 'Movies' },
  { id: 'Entertainment', type: 'genre', label: 'Entertainment' },
  { id: 'Sports', type: 'genre', label: 'Sports' },
  { id: 'News', type: 'genre', label: 'News' },
  { id: 'Music', type: 'genre', label: 'Music' },
  { id: 'Infotainment', type: 'genre', label: 'Infotainment' },
  { id: 'English', type: 'language', label: 'English' },
  { id: 'favorites', type: 'favorites', label: 'Favourites' },
] as const;

const PX_PER_MIN = 4.2;

const SURFACE = '#1D2025';
const SUNK = '#191C20';
const OK = '#7FC8A0';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80';

const progressPercent = (start: number, stop: number, now: number) => {
  const total = Math.max(1, stop - start);
  return Math.min(100, Math.max(0, ((now - start) / total) * 100));
};

export const TVGuideGrid: React.FC<TVGuideGridProps> = ({
  allChannels,
  favorites,
  nowMs,
  reminders,
  onWatchChannel,
  onToggleReminder,
}) => {
  const [activeTab, setActiveTab] = useState<string>('Hindi');
  const [guideMap, setGuideMap] = useState<Record<string, EpgProgramme[]>>({});
  const [loading, setLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<{
    channel: Channel;
    prog: EpgProgramme;
  } | null>(null);

  const scrollerRef = useRef<HTMLDivElement>(null);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedDetail) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    const t = window.setTimeout(() => {
      modalRef.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
    }, 30);
    const onBack = (e: Event) => {
      e.preventDefault();
      setSelectedDetail(null);
    };
    window.addEventListener('snv-tv-back', onBack);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('snv-tv-back', onBack);
      prevFocused?.focus?.({ preventScroll: true });
    };
  }, [selectedDetail]);

  const { windowStart, windowEnd, timeSlots, totalWidthPx } = useMemo(() => {
    const halfHour = 30 * 60 * 1000;
    const base = Math.floor(nowMs / halfHour) * halfHour;
    const start = base - 2 * halfHour;
    const end = base + 24 * halfHour;
    const slots: number[] = [];
    for (let t = start; t < end; t += halfHour) {
      slots.push(t);
    }
    const totalMin = (end - start) / 60000;
    return {
      windowStart: start,
      windowEnd: end,
      timeSlots: slots,
      totalWidthPx: totalMin * PX_PER_MIN,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(nowMs / (15 * 60 * 1000))]);

  const tabChannels = useMemo(() => {
    const tab = GUIDE_TABS.find((t) => t.id === activeTab);
    if (!tab) return allChannels.slice(0, 60);
    let filtered: Channel[];
    if (tab.type === 'favorites') {
      filtered = allChannels.filter((c) => favorites.has(c.id));
    } else if (tab.type === 'language') {
      filtered = allChannels.filter((c) => c.language === tab.id);
    } else {
      filtered = allChannels.filter((c) => c.genre === tab.id);
    }
    return filtered.slice(0, 70);
  }, [allChannels, activeTab, favorites]);

  useEffect(() => {
    if (tabChannels.length === 0) {
      setGuideMap({});
      return;
    }
    let cancelled = false;
    setLoading(true);

    fetch('/api/epg/guide', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelIds: tabChannels.map((c) => c.id),
        channels: tabChannels.map((c) => ({ id: c.id, name: c.name })),
        startMs: windowStart,
        endMs: windowEnd,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data?.channels) {
          setGuideMap(data.channels);
        }
      })
      .catch(() => { })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tabChannels, windowStart, windowEnd]);

  const sortedChannels = useMemo(() => {
    return [...tabChannels].sort((a, b) => {
      const aHas = (guideMap[a.id]?.length || 0) > 0 ? 1 : 0;
      const bHas = (guideMap[b.id]?.length || 0) > 0 ? 1 : 0;
      if (bHas !== aHas) return bHas - aHas;
      return b.priority - a.priority;
    });
  }, [tabChannels, guideMap]);

  const nowOffsetPx = Math.max(0, ((nowMs - windowStart) / 60000) * PX_PER_MIN);

  const scrollToNow = () => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTo({
        left: Math.max(0, nowOffsetPx - 100),
        behavior: 'smooth',
      });
    }
  };

  useEffect(() => {
    const t = setTimeout(scrollToNow, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const isReminded = (progId: string) => reminders.some((r) => r.id === progId);

  return (
    <div data-nav-zone="guide" className="flex-1 min-h-0 flex flex-col overflow-hidden pb-16 md:pb-0">
      {/* Category Strip & Jump to Now */}
      <div
        className="shrink-0 px-3.5 sm:px-6 lg:px-10 py-2.5 sm:py-3 border-y border-white/[0.08] flex items-center justify-between gap-2.5"
        style={{ background: SURFACE }}
      >
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1">
          <div className="hidden sm:flex items-center gap-2 mr-2 shrink-0 text-white/80">
            <CalendarClock className="w-4 h-4" />
            <span className="text-[13px] font-medium tracking-[-0.01em]">TV Guide</span>
          </div>

          {GUIDE_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`shrink-0 h-9 px-3.5 rounded-full text-[13px] font-medium border transition-colors duration-150 ${FOCUS} ${activeTab === t.id
                  ? 'bg-white text-[#1D2025] border-white'
                  : 'bg-white/[0.035] hover:bg-white/[0.07] text-white/65 hover:text-white border-white/10'
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          onClick={scrollToNow}
          className={`shrink-0 inline-flex h-9 items-center gap-1.5 px-3.5 rounded-full bg-white/[0.07] hover:bg-white hover:text-[#1D2025] border border-white/12 text-white text-[13px] font-semibold transition-colors duration-150 ${FOCUS}`}
        >
          <LocateFixed className="w-3.5 h-3.5" />
          Now
        </button>
      </div>

      {/* Horizontal Timeline Matrix */}
      <div ref={scrollerRef} className="flex-1 overflow-auto relative" style={{ background: SURFACE }}>
        {loading && Object.keys(guideMap).length === 0 ? (
          <div className="h-full flex items-center justify-center gap-2 text-[14px] text-white/55">
            <Loader2 className="w-4 h-4 animate-spin text-white/75" />
            Loading {activeTab} schedule…
          </div>
        ) : (
          <div
            style={
              {
                width: `${totalWidthPx + 220}px`,
                '--now-px': `${nowOffsetPx}px`,
              } as React.CSSProperties
            }
            className="relative min-h-full"
          >
            {/* Sticky Time Ruler Header */}
            <div
              className="sticky top-0 z-20 flex border-b border-white/[0.08] h-11"
              style={{ background: SURFACE }}
            >
              <div
                className="sticky left-0 z-30 w-[136px] sm:w-[220px] shrink-0 border-r border-white/[0.08] px-3 sm:px-4 flex items-center justify-between"
                style={{ background: SURFACE }}
              >
                <span className="text-[10px] sm:text-[11px] font-medium text-white/50 tabular-nums truncate">
                  Channels ({sortedChannels.length})
                </span>
                <span className="text-[10px] text-white/42 font-medium">IST</span>
              </div>

              <div className="relative flex-1 flex">
                {timeSlots.map((slot) => (
                  <div
                    key={slot}
                    style={{ width: `${30 * PX_PER_MIN}px` }}
                    className="shrink-0 border-r border-white/[0.055] px-2.5 flex items-center text-[11px] tabular-nums font-medium text-white/50"
                  >
                    {formatHourMarkIST(slot)}
                  </div>
                ))}

                <div
                  style={{ left: `${nowOffsetPx}px` }}
                  className="absolute top-2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-white text-[#1D2025] text-[9px] font-bold tracking-[0.04em] z-20"
                >
                  NOW
                </div>
              </div>
            </div>

            {/* Live Vertical Time Marker */}
            <div
              className="absolute top-11 bottom-0 w-px z-10 pointer-events-none left-[calc(136px+var(--now-px))] sm:left-[calc(220px+var(--now-px))]"
              style={{ background: 'rgba(255,255,255,0.62)' }}
            />

            {/* Channel Rows */}
            <div className="divide-y divide-white/[0.055]">
              {sortedChannels.map((ch) => {
                const progs = guideMap[ch.id] || [];
                const liveProg = progs.find((p) => p.start <= nowMs && p.stop > nowMs) || null;
                const hasLive = Boolean(liveProg);
                const displayNo = ch.channelNumber ?? ch.channelNo;

                return (
                  <div
                    key={ch.id}
                    className={`flex h-[68px] transition-colors duration-150 ${hasLive ? 'bg-[#7FC8A0]/[0.025]' : 'hover:bg-white/[0.018]'
                      }`}
                  >
                    <button
                      onClick={() => onWatchChannel(ch)}
                      className={`sticky left-0 z-10 w-[136px] sm:w-[220px] shrink-0 border-r border-white/[0.08] px-2.5 sm:px-3 flex items-center gap-2 sm:gap-2.5 text-left transition-colors group ${FOCUS} ${hasLive ? 'bg-[#202A25]' : 'hover:bg-white/[0.05]'
                        }`}
                      style={!hasLive ? { background: SURFACE } : undefined}
                    >
                      {hasLive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r"
                          style={{ background: OK }}
                        />
                      )}

                      <ChannelLogo
                        src={ch.logo}
                        name={ch.name}
                        size="xs"
                        className="sm:w-9 sm:h-9 sm:rounded-lg sm:p-1"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[11px] sm:text-xs font-medium truncate ${hasLive ? 'text-white' : 'text-white/90 group-hover:text-white'
                              }`}
                          >
                            {ch.name}
                          </span>
                          {ch.isHD && (
                            <span className="hidden sm:inline text-[9px] text-white/45 shrink-0">
                              HD
                            </span>
                          )}
                        </div>

                        <span className="text-[10px] text-white/42 tabular-nums truncate block">
                          CH {displayNo}
                        </span>

                        {hasLive && (
                          <span
                            className="mt-0.5 hidden sm:inline-flex items-center gap-1 text-[10px] font-medium"
                            style={{ color: OK }}
                          >
                            <span className="h-[5px] w-[5px] rounded-full" style={{ background: OK }} />
                            On now
                          </span>
                        )}
                      </div>

                      <Play className="hidden sm:block w-3.5 h-3.5 text-white/75 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </button>

                    <div className="relative flex-1 h-full">
                      {progs.length === 0 ? (
                        <div className="h-full flex items-center px-4">
                          <button
                            onClick={() => onWatchChannel(ch)}
                            className={`text-xs text-white/45 hover:text-white/80 transition-colors ${FOCUS}`}
                          >
                            Live broadcast · Watch {ch.name}
                          </button>
                        </div>
                      ) : (
                        progs.map((p) => {
                          const clampedStart = Math.max(p.start, windowStart);
                          const clampedStop = Math.min(p.stop, windowEnd);
                          const leftPx = ((clampedStart - windowStart) / 60000) * PX_PER_MIN;
                          const widthPx = Math.max(
                            40,
                            ((clampedStop - clampedStart) / 60000) * PX_PER_MIN - 3,
                          );
                          const isLive = p.start <= nowMs && p.stop > nowMs;
                          const isPast = p.stop <= nowMs;
                          const reminded = isReminded(p.id);
                          const pct = isLive ? progressPercent(p.start, p.stop, nowMs) : 0;

                          return (
                            <button
                              key={p.id}
                              onClick={() => setSelectedDetail({ channel: ch, prog: p })}
                              style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                              className={`absolute top-1.5 bottom-1.5 rounded-xl px-2.5 py-1.5 text-left overflow-hidden border transition-colors duration-150 flex flex-col justify-between ${FOCUS} ${isLive
                                  ? 'bg-[#7FC8A0]/[0.16] border-[#7FC8A0]/70 hover:bg-[#7FC8A0]/[0.20] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                                  : isPast
                                    ? 'bg-white/[0.018] border-white/[0.045] opacity-42 hover:opacity-70'
                                    : 'bg-white/[0.04] border-white/[0.08] hover:bg-white/[0.08] hover:border-white/22'
                                }`}
                            >
                              {isLive && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-x-0 bottom-0 h-[3px] bg-white/12"
                                >
                                  <span
                                    className="block h-full rounded-r bg-white"
                                    style={{ width: `${pct}%` }}
                                  />
                                </span>
                              )}

                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`text-xs font-medium truncate ${isLive ? 'text-white' : 'text-white/85'
                                    }`}
                                >
                                  {p.title}
                                </span>

                                <span className="flex shrink-0 items-center gap-1">
                                  {isLive && widthPx > 92 && (
                                    <span
                                      className="hidden sm:inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                                      style={{
                                        color: '#0F1712',
                                        background: OK,
                                      }}
                                    >
                                      LIVE
                                    </span>
                                  )}
                                  {reminded && <BellRing className="w-3 h-3 text-white shrink-0" />}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 text-[10px] truncate pb-0.5">
                                <span
                                  className={`tabular-nums ${isLive ? 'text-white/82' : 'text-white/50'
                                    }`}
                                >
                                  {formatTimeIST(p.start)}
                                </span>
                                {p.isMovie && (
                                  <span className={isLive ? 'text-white/82 font-medium' : 'text-white/60 font-medium'}>
                                    · Film
                                  </span>
                                )}
                                {isLive && (
                                  <span className="text-white tabular-nums font-medium">
                                    · {formatRemaining(p.stop, nowMs)} left
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Selected Programme Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            data-nav-trap="true"
            className="w-full max-w-lg rounded-2xl overflow-hidden border border-white/[0.10] shadow-[0_24px_70px_-28px_rgba(0,0,0,0.9)]"
            style={{ background: SURFACE }}
          >
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ChannelLogo
                    src={selectedDetail.channel.logo}
                    name={selectedDetail.channel.name}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-white/55">
                      {selectedDetail.channel.name} · {selectedDetail.channel.language}
                    </p>
                    <h3 className="text-base font-semibold text-white leading-tight mt-0.5">
                      {selectedDetail.prog.title}
                    </h3>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedDetail(null)}
                  aria-label="Close"
                  className={`w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/65 hover:text-white ${FOCUS}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {selectedDetail.prog.icon && (
                <div className="h-36 sm:h-40 w-full rounded-xl overflow-hidden bg-black/40 border border-white/10">
                  <img
                    src={selectedDetail.prog.icon}
                    alt={selectedDetail.prog.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget.parentElement as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 text-xs">
                {selectedDetail.prog.start <= nowMs && selectedDetail.prog.stop > nowMs && (
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold"
                    style={{ background: OK, color: '#0F1712' }}
                  >
                    <span className="h-[6px] w-[6px] rounded-full bg-[#0F1712]" />
                    On now
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] tabular-nums text-white/85">
                  <Clock className="w-3.5 h-3.5 text-white/55" />
                  {formatTimeIST(selectedDetail.prog.start)} – {formatTimeIST(selectedDetail.prog.stop)}
                </span>

                <span className="px-2.5 py-1 rounded-full bg-white/[0.06] text-white/75 tabular-nums">
                  {formatDuration(selectedDetail.prog.stop - selectedDetail.prog.start)}
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] text-white/75">
                  {selectedDetail.prog.isMovie && <Film className="w-3.5 h-3.5" />}
                  {selectedDetail.prog.category}
                </span>

                {selectedDetail.prog.start > nowMs && (
                  <span className="text-white/70 tabular-nums">
                    {formatStartsIn(selectedDetail.prog.start, nowMs)}
                  </span>
                )}
              </div>

              {selectedDetail.prog.desc && (
                <p className="text-xs text-white/65 leading-relaxed">
                  {selectedDetail.prog.desc}
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  onClick={() => {
                    onWatchChannel(selectedDetail.channel);
                    setSelectedDetail(null);
                  }}
                  className={`flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#1D2025] hover:bg-white/90 text-xs font-semibold transition-colors ${FOCUS}`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  Watch {selectedDetail.channel.name}
                </button>

                {selectedDetail.prog.start > nowMs && (
                  <button
                    onClick={() => onToggleReminder(selectedDetail.channel, selectedDetail.prog)}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium border transition-colors ${FOCUS} ${isReminded(selectedDetail.prog.id)
                        ? 'bg-white text-[#1D2025] border-white'
                        : 'bg-white/[0.08] hover:bg-white/[0.14] text-white border-white/15'
                      }`}
                  >
                    {isReminded(selectedDetail.prog.id) ? (
                      <>
                        <BellRing className="w-4 h-4" />
                        Reminded
                      </>
                    ) : (
                      <>
                        <Bell className="w-4 h-4" />
                        Remind
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
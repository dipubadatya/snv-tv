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
  { id: 'favorites', type: 'favorites', label: 'Favorites' },
] as const;

const PX_PER_MIN = 4.2;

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

  useEffect(() => {
    if (!selectedDetail) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDetail(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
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
      .catch(() => {})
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
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden pb-16 md:pb-0">
      {/* Category Strip & Jump to Now */}
      <div className="shrink-0 px-3.5 sm:px-6 lg:px-10 py-2.5 sm:py-3 border-y border-white/[0.08] bg-white/[0.03] backdrop-blur-xl flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1">
          <div className="hidden sm:flex items-center gap-2 mr-2 shrink-0 text-white/80">
            <CalendarClock className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-[0.12em]">TV Guide</span>
          </div>
          {GUIDE_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors duration-150 ${
                activeTab === t.id
                  ? 'bg-white text-[#080A0F] border-white'
                  : 'bg-white/[0.04] hover:bg-white/[0.09] text-white/65 hover:text-white border-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          onClick={scrollToNow}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white text-xs font-medium transition-colors"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          Now
        </button>
      </div>

      {/* Horizontal Timeline Matrix */}
      <div ref={scrollerRef} className="flex-1 overflow-auto relative">
        {loading && Object.keys(guideMap).length === 0 ? (
          <div className="h-full flex items-center justify-center gap-2 text-xs text-white/55">
            <Loader2 className="w-4 h-4 animate-spin text-white/75" />
            Loading {activeTab} schedule...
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
            <div className="sticky top-0 z-20 flex bg-[#0A0E17]/95 backdrop-blur-xl border-b border-white/10 h-11">
              <div className="sticky left-0 z-30 w-[136px] sm:w-[220px] shrink-0 bg-[#0A0E17] border-r border-white/10 px-3 sm:px-4 flex items-center justify-between">
                <span className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-white/50 tabular-nums truncate">
                  CH ({sortedChannels.length})
                </span>
                <span className="text-[10px] text-white/45 font-medium">IST</span>
              </div>
              <div className="relative flex-1 flex">
                {timeSlots.map((slot) => (
                  <div
                    key={slot}
                    style={{ width: `${30 * PX_PER_MIN}px` }}
                    className="shrink-0 border-r border-white/[0.06] px-2.5 flex items-center text-[11px] tabular-nums font-medium text-white/55"
                  >
                    {formatHourMarkIST(slot)}
                  </div>
                ))}
                <div
                  style={{ left: `${nowOffsetPx}px` }}
                  className="absolute top-2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-white text-[#080A0F] text-[9px] font-semibold tracking-wider z-20"
                >
                  NOW
                </div>
              </div>
            </div>

            {/* Live Vertical Time Marker */}
            <div className="absolute top-11 bottom-0 w-px bg-white/60 z-10 pointer-events-none left-[calc(136px+var(--now-px))] sm:left-[calc(220px+var(--now-px))]" />

            {/* Channel Rows */}
            <div className="divide-y divide-white/[0.06]">
              {sortedChannels.map((ch) => {
                const progs = guideMap[ch.id] || [];
                return (
                  <div key={ch.id} className="flex h-[66px] hover:bg-white/[0.02]">
                    <button
                      onClick={() => onWatchChannel(ch)}
                      className="sticky left-0 z-10 w-[136px] sm:w-[220px] shrink-0 bg-[#080A0F]/95 hover:bg-white/[0.06] border-r border-white/10 px-2.5 sm:px-3 flex items-center gap-2 sm:gap-2.5 text-left transition-colors group"
                    >
                      <ChannelLogo src={ch.logo} name={ch.name} size="xs" className="sm:w-9 sm:h-9 sm:rounded-lg sm:p-1" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] sm:text-xs font-medium text-white/90 group-hover:text-white truncate">
                            {ch.name}
                          </span>
                          {ch.isHD && (
                            <span className="hidden sm:inline text-[9px] text-white/45 shrink-0">
                              HD
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-white/45 tabular-nums truncate block">
                          CH {ch.channelNo}
                        </span>
                      </div>
                      <Play className="hidden sm:block w-3.5 h-3.5 text-white/75 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </button>

                    <div className="relative flex-1 h-full">
                      {progs.length === 0 ? (
                        <div className="h-full flex items-center px-4">
                          <button
                            onClick={() => onWatchChannel(ch)}
                            className="text-xs text-white/45 hover:text-white/80 transition-colors"
                          >
                            Live Broadcast · Watch {ch.name}
                          </button>
                        </div>
                      ) : (
                        progs.map((p) => {
                          const clampedStart = Math.max(p.start, windowStart);
                          const clampedStop = Math.min(p.stop, windowEnd);
                          const leftPx = ((clampedStart - windowStart) / 60000) * PX_PER_MIN;
                          const widthPx = Math.max(
                            40,
                            ((clampedStop - clampedStart) / 60000) * PX_PER_MIN - 3
                          );
                          const isLive = p.start <= nowMs && p.stop > nowMs;
                          const isPast = p.stop <= nowMs;
                          const reminded = isReminded(p.id);

                          return (
                            <button
                              key={p.id}
                              onClick={() => setSelectedDetail({ channel: ch, prog: p })}
                              style={{ left: `${leftPx}px`, width: `${widthPx}px` }}
                              className={`absolute top-1.5 bottom-1.5 rounded-xl px-2.5 py-1.5 text-left overflow-hidden border transition-colors duration-150 flex flex-col justify-between ${
                                isLive
                                  ? 'bg-white/[0.12] border-white/50 hover:bg-white/[0.16]'
                                  : isPast
                                  ? 'bg-white/[0.02] border-white/[0.05] opacity-50 hover:opacity-75'
                                  : 'bg-white/[0.04] border-white/[0.08] hover:bg-white/[0.09] hover:border-white/25'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`text-xs font-medium truncate ${
                                    isLive ? 'text-white' : 'text-white/85'
                                  }`}
                                >
                                  {p.title}
                                </span>
                                {reminded && <BellRing className="w-3 h-3 text-white shrink-0" />}
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] truncate">
                                <span className="tabular-nums text-white/50">
                                  {formatTimeIST(p.start)}
                                </span>
                                {p.isMovie && (
                                  <span className="text-white/60 font-medium">· Movie</span>
                                )}
                                {isLive && (
                                  <span className="text-white/80 tabular-nums">
                                    · {formatRemaining(p.stop, nowMs)}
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
          <div className="w-full max-w-lg glass-panel rounded-2xl overflow-hidden">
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
                  className="w-8 h-8 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-white/65 hover:text-white"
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
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#080A0F] hover:bg-white/90 text-xs font-semibold transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Watch {selectedDetail.channel.name}
                </button>

                {selectedDetail.prog.start > nowMs && (
                  <button
                    onClick={() => onToggleReminder(selectedDetail.channel, selectedDetail.prog)}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-medium border transition-colors ${
                      isReminded(selectedDetail.prog.id)
                        ? 'bg-white text-[#080A0F] border-white'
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

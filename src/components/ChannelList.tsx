import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Star, Search, X, SlidersHorizontal, CalendarCheck } from 'lucide-react';
import { Channel, CategorySelection, EpgSummaryEntry } from '../types';
import { ChannelLogo } from './ChannelLogo';
import { formatTimeIST, getProgressPercent } from '../utils/time';

interface ChannelListProps {
  channels: Channel[];
  activeChannel: Channel | null;
  onSelectChannel: (ch: Channel) => void;
  category: CategorySelection;
  subFilter: string;
  onSubFilterChange: (val: string) => void;
  hdOnly: boolean;
  onHdOnlyChange: (val: boolean) => void;
  epgOnly: boolean;
  onEpgOnlyChange: (val: boolean) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  epgSummary: Record<string, EpgSummaryEntry>;
  favorites: Set<string>;
  onToggleFavorite: (id: string) => void;
  nowMs: number;
}

/* ------------------------------------------------------------------ */
/* Spatial Glass Tokens                                                */
/* ------------------------------------------------------------------ */

const CHIP_BASE =
  'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11px] tracking-[-0.01em] transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50';
const CHIP_ON =
  'border-white bg-white text-[#10141D] font-semibold shadow-[0_3px_12px_rgba(255,255,255,0.22)]';
const CHIP_OFF =
  'border-white/[0.14] bg-white/[0.07] text-white/75 font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-white/[0.14] hover:border-white/[0.22] hover:text-white';

interface ChipProps {
  active: boolean;
  onClick: () => void;
  title?: string;
  children: React.ReactNode;
}

const Chip: React.FC<ChipProps> = ({ active, onClick, title, children }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-pressed={active}
    className={`${CHIP_BASE} ${active ? CHIP_ON : CHIP_OFF}`}
  >
    {children}
  </button>
);

const ROW_BASE =
  'group relative flex min-h-[64px] cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 active:scale-[0.99]';
const ROW_ACTIVE =
  'border-white/[0.22] bg-white/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_24px_-6px_rgba(0,0,0,0.45)]';
const ROW_IDLE =
  'border-transparent bg-transparent hover:border-white/[0.12] hover:bg-white/[0.07] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]';

const PAGE = 60;
const STEP = 80;

export const ChannelList: React.FC<ChannelListProps> = ({
  channels,
  activeChannel,
  onSelectChannel,
  category,
  subFilter,
  onSubFilterChange,
  hdOnly,
  onHdOnlyChange,
  epgOnly,
  onEpgOnlyChange,
  searchQuery,
  onSearchChange,
  epgSummary,
  favorites,
  onToggleFavorite,
  nowMs,
}) => {
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const [autoLoad, setAutoLoad] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(PAGE);
  }, [category.type, category.value, subFilter, hdOnly, epgOnly, searchQuery]);

  useEffect(() => {
    setAutoLoad(typeof IntersectionObserver !== 'undefined');
  }, []);

  const subChips = useMemo(() => {
    const counts = new Map<string, number>();
    const mode = category.type === 'genre' ? 'language' : 'genre';
    for (const ch of channels) {
      const k = mode === 'language' ? ch.language : ch.genre;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [channels, category.type]);

  const filteredChannels = useMemo(() => {
    const mode = category.type === 'genre' ? 'language' : 'genre';
    return channels.filter((ch) => {
      if (subFilter !== 'All') {
        const val = mode === 'language' ? ch.language : ch.genre;
        if (val !== subFilter) return false;
      }
      if (hdOnly && !ch.isHD) return false;
      if (epgOnly && !epgSummary[ch.id]?.now) return false;
      return true;
    });
  }, [channels, category.type, subFilter, hdOnly, epgOnly, epgSummary]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!autoLoad || !el || visibleCount >= filteredChannels.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((c) => Math.min(c + STEP, filteredChannels.length));
        }
      },
      { rootMargin: '240px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [autoLoad, visibleCount, filteredChannels.length]);

  const visibleList = filteredChannels.slice(0, visibleCount);
  const hasMore = visibleCount < filteredChannels.length;
  const hasActiveFilters = Boolean(searchQuery) || hdOnly || epgOnly || subFilter !== 'All';

  const resetFilters = () => {
    onSearchChange('');
    onHdOnlyChange(false);
    onEpgOnlyChange(false);
    if (subFilter !== 'All') onSubFilterChange('All');
  };

  return (
    <aside className="relative flex w-full shrink-0 flex-col overflow-hidden rounded-[10px] border border-white/[0.18] bg-[#1C222D]/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_20px_54px_-14px_rgba(0,0,0,0.65)] backdrop-blur-3xl xl:h-full xl:w-[385px] 2xl:w-[415px]">
      {/* Relaxing Ambient Luminance Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-sky-300/[0.08] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-amber-300/[0.1] blur-3xl"
      />

      {/* Frosted Header & Filter Controls */}
      <div className="relative z-10 shrink-0 space-y-3 border-b border-white/[0.1] bg-white/[0.03] px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-white/95">
              {category.label}
            </h2>
            <span className="shrink-0 rounded-full border border-white/[0.14] bg-white/[0.08] px-2 py-0.5 text-[10.5px] font-semibold tabular-nums text-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              {filteredChannels.length.toLocaleString()}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Chip active={hdOnly} onClick={() => onHdOnlyChange(!hdOnly)} title="HD channels only">
              HD
            </Chip>
            <Chip
              active={epgOnly}
              onClick={() => onEpgOnlyChange(!epgOnly)}
              title="Channels with a live TV schedule"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              <span>EPG</span>
            </Chip>
          </div>
        </div>

        {/* Frosted Pill Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/45" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter channels or shows…"
            aria-label="Filter channels"
            className="h-9 w-full rounded-full border border-white/[0.14] bg-white/[0.07] pl-9 pr-9 text-[12.5px] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] outline-none transition-all duration-150 placeholder:text-white/45 focus:border-white/[0.28] focus:bg-white/[0.12] focus:ring-2 focus:ring-white/25"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear filter"
              className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/[0.14] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Contextual Sub-Filter Pills */}
        {subChips.length > 1 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Chip active={subFilter === 'All'} onClick={() => onSubFilterChange('All')}>
              All
            </Chip>
            {subChips.map(([label, cnt]) => (
              <Chip key={label} active={subFilter === label} onClick={() => onSubFilterChange(label)}>
                <span>{label}</span>
                <span className="text-[10px] tabular-nums opacity-65">{cnt}</span>
              </Chip>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable Channel Rows */}
      <div className="relative z-10 space-y-1 p-2.5 pb-3.5 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visibleList.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.16] bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              <SlidersHorizontal className="h-5 w-5 text-white/60" />
            </div>
            <p className="text-[14px] font-semibold text-white/90">No channels match</p>
            <p className="mt-1 text-[12px] text-white/50">
              Clear the search filter or turn off HD / EPG.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex h-9 items-center rounded-full border border-white/[0.18] bg-white/[0.1] px-4 text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-150 hover:bg-white hover:text-[#10141D] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            {visibleList.map((ch) => {
              const isActive = activeChannel?.id === ch.id;
              const isFav = favorites.has(ch.id);
              const epg = epgSummary[ch.id];
              const nowProg = epg?.now || null;
              const nextProg = epg?.next || null;
              const pct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;

              return (
                <div
                  key={ch.id}
                  onClick={() => onSelectChannel(ch)}
                  role="button"
                  tabIndex={0}
                  aria-current={isActive ? 'true' : undefined}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectChannel(ch);
                    }
                  }}
                  className={`${ROW_BASE} ${isActive ? ROW_ACTIVE : ROW_IDLE}`}
                >
                  {/* Luminous Active Indicator Pill */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]"
                    />
                  )}

                  {/* Channel Number & Logo Plate */}
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={`w-7 text-right text-[11px] font-semibold tabular-nums sm:w-8 ${
                        isActive ? 'text-white/90' : 'text-white/40 group-hover:text-white/60'
                      }`}
                    >
                      {ch.channelNo}
                    </span>
                    <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
                  </div>

                  {/* Channel Title & Live EPG Metadata */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`truncate text-[13.5px] font-semibold tracking-[-0.01em] ${
                          isActive ? 'text-white' : 'text-white/90 group-hover:text-white'
                        }`}
                      >
                        {ch.name}
                      </span>
                      {ch.isHD && (
                        <span className="shrink-0 rounded-md border border-white/[0.16] bg-white/[0.07] px-1.5 py-px text-[9px] font-semibold tracking-[0.04em] text-white/75">
                          HD
                        </span>
                      )}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="ml-auto flex h-3 shrink-0 items-end gap-[2px]"
                        >
                          <span className="h-full w-[2px] rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)] motion-safe:animate-pulse" />
                          <span className="h-[55%] w-[2px] rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)] motion-safe:animate-pulse [animation-delay:250ms]" />
                          <span className="h-[80%] w-[2px] rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)] motion-safe:animate-pulse [animation-delay:500ms]" />
                        </span>
                      )}
                    </div>

                    {nowProg ? (
                      <div className="mt-1 space-y-1">
                        <p className="truncate text-[12px] font-medium text-white/75">
                          {nowProg.title}
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.12]">
                            <div
                              className="h-full rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)] transition-[width] duration-1000 ease-linear"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-[10px] font-medium tabular-nums text-white/45">
                            {formatTimeIST(nowProg.stop)}
                          </span>
                        </div>
                        {nextProg && (
                          <p className="truncate text-[11px] text-white/45">
                            <span className="tabular-nums text-white/55">
                              {formatTimeIST(nextProg.start)}
                            </span>
                            {' · '}
                            {nextProg.title}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-0.5 truncate text-[11.5px] text-white/45">
                        {ch.language} · {ch.genre}
                      </p>
                    )}
                  </div>

                  {/* Favorite Toggle Orb */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(ch.id);
                    }}
                    aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                    aria-pressed={isFav}
                    title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                    className={`-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-150 hover:bg-white/[0.1] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                      isFav
                        ? 'text-amber-300'
                        : 'text-white/35 opacity-65 group-hover:opacity-100 hover:text-white/90 focus-visible:opacity-100'
                    }`}
                  >
                    <Star
                      className={`h-4 w-4 transition-transform duration-150 ${
                        isFav ? 'fill-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.6)]' : ''
                      }`}
                    />
                  </button>
                </div>
              );
            })}

            {hasMore && autoLoad && <div ref={sentinelRef} aria-hidden="true" className="h-px" />}

            {hasMore && !autoLoad && (
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + STEP)}
                className="mt-1.5 min-h-[42px] w-full rounded-full border border-white/[0.15] bg-white/[0.08] text-[12px] font-semibold text-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-150 hover:bg-white/[0.15] hover:text-white active:scale-[0.99]"
              >
                Show more ({filteredChannels.length - visibleCount})
              </button>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
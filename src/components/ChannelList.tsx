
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
/* Tokens — one chip language for every filter in the panel            */
/* ------------------------------------------------------------------ */

const CHIP_BASE =
  'inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40';
const CHIP_ON = 'border-white bg-white text-[#080A0F]';
const CHIP_OFF =
  'border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/[0.08] hover:text-white';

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
  'group relative flex min-h-[60px] cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-[background-color,border-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 active:scale-[0.995]';
const ROW_ACTIVE = 'border-white/10 bg-white/[0.08]';
const ROW_IDLE = 'border-transparent bg-transparent hover:border-white/10 hover:bg-white/[0.05]';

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

  // Infinite scroll replaces the "Load more" button wherever supported.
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
    <aside className="flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl xl:h-full xl:w-[380px] 2xl:w-[410px]">
      {/* Header */}
      <div className="shrink-0 space-y-2.5 border-b border-white/[0.08] px-3.5 py-3 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate text-sm font-semibold tracking-tight text-white">
              {category.label}
            </h2>
            <span className="shrink-0 rounded-md bg-white/[0.08] px-1.5 py-px text-[10px] font-medium leading-4 tabular-nums text-white/55">
              {filteredChannels.length}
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
              EPG
            </Chip>
          </div>
        </div>

        {/* Filter */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter channels or shows…"
            aria-label="Filter channels"
            className="h-9 w-full rounded-xl border border-white/[0.08] bg-white/[0.04] pl-8 pr-9 text-xs text-white outline-none transition-colors placeholder:text-white/40 focus:border-white/25 focus:bg-white/[0.06]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear filter"
              className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-white/45 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Contextual sub-filter chips */}
        {subChips.length > 1 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <Chip active={subFilter === 'All'} onClick={() => onSubFilterChange('All')}>
              All
            </Chip>
            {subChips.map(([label, cnt]) => (
              <Chip key={label} active={subFilter === label} onClick={() => onSubFilterChange(label)}>
                <span>{label}</span>
                <span className="text-[10px] tabular-nums opacity-60">{cnt}</span>
              </Chip>
            ))}
          </div>
        )}
      </div>

      {/* Channel rows */}
      <div className="space-y-0.5 p-2 pb-3 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.18)_transparent]">
        {visibleList.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.06] ring-1 ring-white/10">
              <SlidersHorizontal className="h-5 w-5 text-white/50" />
            </div>
            <p className="text-sm font-medium text-white/85">No channels match</p>
            <p className="mt-1 text-xs text-white/45">Clear the filter or turn off HD / EPG.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex h-9 items-center rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-medium text-white/85 transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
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
                  {/* Accent bar marks the channel on screen */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-white"
                    />
                  )}

                  {/* Channel number + logo */}
                  <div className="flex shrink-0 items-center gap-2.5">
                    <span
                      className={`w-7 text-right text-[11px] font-medium tabular-nums sm:w-8 ${
                        isActive ? 'text-white/80' : 'text-white/35'
                      }`}
                    >
                      {ch.channelNo}
                    </span>
                    <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
                  </div>

                  {/* Name + Now/Next */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`truncate text-[13px] font-medium ${
                          isActive ? 'text-white' : 'text-white/85 group-hover:text-white'
                        }`}
                      >
                        {ch.name}
                      </span>
                      {ch.isHD && (
                        <span className="shrink-0 rounded-[4px] px-1 py-px text-[9px] font-semibold leading-4 text-white/60 ring-1 ring-inset ring-white/20">
                          HD
                        </span>
                      )}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="ml-auto flex h-2.5 shrink-0 items-end gap-[2px]"
                        >
                          <span className="h-full w-[2px] rounded-sm bg-emerald-400 motion-safe:animate-pulse" />
                          <span className="h-[55%] w-[2px] rounded-sm bg-emerald-400 motion-safe:animate-pulse [animation-delay:250ms]" />
                          <span className="h-[80%] w-[2px] rounded-sm bg-emerald-400 motion-safe:animate-pulse [animation-delay:500ms]" />
                        </span>
                      )}
                    </div>

                    {nowProg ? (
                      <div className="mt-1 space-y-1">
                        <p className="truncate text-xs text-white/70">{nowProg.title}</p>
                        <div className="flex items-center gap-2">
                          <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-emerald-400 transition-[width] duration-1000 ease-linear"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-[10px] tabular-nums text-white/40">
                            {formatTimeIST(nowProg.stop)}
                          </span>
                        </div>
                        {nextProg && (
                          <p className="truncate text-[11px] text-white/45">
                            <span className="tabular-nums">{formatTimeIST(nextProg.start)}</span>
                            {' · '}
                            {nextProg.title}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-0.5 truncate text-[11px] text-white/45">
                        {ch.language} · {ch.genre}
                      </p>
                    )}
                  </div>

                  {/* Favorite — 44px touch target */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(ch.id);
                    }}
                    aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                    aria-pressed={isFav}
                    title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                    className={`-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-[color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                      isFav
                        ? 'text-amber-400'
                        : 'text-white/30 opacity-60 group-hover:opacity-100 hover:text-white/80 focus-visible:opacity-100'
                    }`}
                  >
                    <Star
                      className={`h-4 w-4 transition-transform duration-150 active:scale-90 ${
                        isFav ? 'fill-amber-400' : ''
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
                className="mt-1 min-h-[44px] w-full rounded-xl border border-white/10 bg-white/[0.04] text-xs font-medium text-white/80 transition-colors hover:bg-white/[0.08] hover:text-white"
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
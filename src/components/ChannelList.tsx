

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Star, Search, X, SlidersHorizontal, Check } from 'lucide-react';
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

const SURFACE = '#1D2025';
const FAV = '#E5B85C';
const PAGE = 60;
const STEP = 80;

/* Inset ring: never clipped by the scroll container. */
const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70';

/* --- Chip --------------------------------------------------------- */

const Chip: React.FC<{
  active: boolean;
  onClick: () => void;
  title?: string;
  toggle?: boolean;
  children: React.ReactNode;
}> = ({ active, onClick, title, toggle, children }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-pressed={active}
    className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] transition-colors duration-150 ${FOCUS} ${active
        ? 'border-white bg-white font-semibold text-[#1D2025]'
        : 'border-white/10 font-medium text-white/70 hover:bg-white/[0.05] hover:text-white'
      }`}
  >
    {toggle && active && <Check className="-ml-0.5 h-3.5 w-3.5" strokeWidth={2.75} />}
    {children}
  </button>
);

/* --- Component ---------------------------------------------------- */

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
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(PAGE);
  }, [category.type, category.value, subFilter, hdOnly, epgOnly, searchQuery]);

  useEffect(() => {
    setAutoLoad(typeof IntersectionObserver !== 'undefined');
  }, []);

  const subMode = category.type === 'genre' ? 'language' : 'genre';

  const subChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ch of channels) {
      const k = subMode === 'language' ? ch.language : ch.genre;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [channels, subMode]);

  const filteredChannels = useMemo(
    () =>
      channels.filter((ch) => {
        if (subFilter !== 'All') {
          const val = subMode === 'language' ? ch.language : ch.genre;
          if (val !== subFilter) return false;
        }
        if (hdOnly && !ch.isHD) return false;
        if (epgOnly && !epgSummary[ch.id]?.now) return false;
        return true;
      }),
    [channels, subMode, subFilter, hdOnly, epgOnly, epgSummary],
  );

  /* Infinite load */
  useEffect(() => {
    const el = sentinelRef.current;
    if (!autoLoad || !el || visibleCount >= filteredChannels.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((c) => Math.min(c + STEP, filteredChannels.length));
        }
      },
      { root: null, rootMargin: '320px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [autoLoad, visibleCount, filteredChannels.length]);

  /* Keep the playing channel in view, but only if it is off-screen.
     Never moves the list when the user taps a row they can already see. */
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || box.scrollHeight <= box.clientHeight) return;
    const el = box.querySelector<HTMLElement>('[data-current="true"]');
    if (!el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
      box.scrollTo({ top: top - box.clientHeight / 2 + el.offsetHeight / 2, behavior: 'smooth' });
    }
  }, [activeChannel?.id]);

  /* Spatial navigation hook handles list rows, stars, and cross-zone movement */
  const onListKeyDown = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const box = scrollRef.current;
    if (!box) return;
    const items = Array.from(box.querySelectorAll<HTMLElement>('[data-item]'));
    const current = document.activeElement as HTMLElement | null;
    const idx = items.findIndex((it) => current && it.contains(current));
    if (idx === -1) return;

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? Math.min(idx + 1, items.length - 1) : Math.max(idx - 1, 0);
      items[next].querySelector<HTMLElement>('[data-row]')?.focus();
      items[next].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (e.key === 'ArrowRight' && current?.hasAttribute('data-row')) {
      e.preventDefault();
      items[idx].querySelector<HTMLElement>('[data-fav]')?.focus();
    } else if (e.key === 'ArrowLeft' && current?.hasAttribute('data-fav')) {
      e.preventDefault();
      items[idx].querySelector<HTMLElement>('[data-row]')?.focus();
    }
  };

  const visibleList = filteredChannels.slice(0, visibleCount);
  const hasMore = visibleCount < filteredChannels.length;
  const hasActiveFilters = Boolean(searchQuery) || hdOnly || epgOnly || subFilter !== 'All';
  const total = filteredChannels.length;

  const resetFilters = () => {
    onSearchChange('');
    onHdOnlyChange(false);
    onEpgOnlyChange(false);
    if (subFilter !== 'All') onSubFilterChange('All');
  };

  return (
    <aside
      data-nav-zone="channels"
      className="relative flex w-full shrink-0 flex-col rounded-xl border border-white/[0.08] xl:h-full xl:w-[400px] xl:overflow-hidden 2xl:w-[440px]"
      style={{ background: SURFACE }}
    >
      {/* Header */}
      <div className="shrink-0 space-y-3 border-b border-white/[0.07] px-4 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-[18px] font-semibold tracking-[-0.01em] text-white">
              {category.label}
            </h2>
            <p className="mt-0.5 text-[13px] tabular-nums text-white/45" aria-live="polite">
              {total.toLocaleString()} {total === 1 ? 'channel' : 'channels'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Chip toggle active={hdOnly} onClick={() => onHdOnlyChange(!hdOnly)} title="Show HD channels only">
              HD
            </Chip>
            <Chip
              toggle
              active={epgOnly}
              onClick={() => onEpgOnlyChange(!epgOnly)}
              title="Show only channels that list what is on now"
            >
              With guide
            </Chip>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && searchQuery) {
                e.stopPropagation();
                onSearchChange('');
              }
            }}
            placeholder="Search channels or shows"
            aria-label="Search channels or shows"
            enterKeyHint="search"
            className="h-11 w-full rounded-lg border border-white/10 bg-white/[0.04] pl-10 pr-10 text-[15px] text-white outline-none transition-colors duration-150 placeholder:text-white/35 focus:border-white/30 focus:bg-white/[0.06] [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className={`absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-white/50 transition-colors hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Narrow-down chips (language inside a genre, genre everywhere else) */}
        {subChips.length > 1 && (
          <div
            role="group"
            aria-label={subMode === 'language' ? 'Filter by language' : 'Filter by genre'}
            className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 [mask-image:linear-gradient(to_right,black_88%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <Chip active={subFilter === 'All'} onClick={() => onSubFilterChange('All')}>
              All
            </Chip>
            {subChips.map(([label, cnt]) => (
              <Chip key={label} active={subFilter === label} onClick={() => onSubFilterChange(label)}>
                <span>{label}</span>
                <span className="tabular-nums opacity-55">{cnt}</span>
              </Chip>
            ))}
            <span aria-hidden="true" className="w-6 shrink-0" />
          </div>
        )}
      </div>

      {/* Channels */}
      <div
        ref={scrollRef}
        onKeyDown={onListKeyDown}
        className="relative p-2 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visibleList.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <SlidersHorizontal className="mx-auto mb-3 h-6 w-6 text-white/30" />
            <p className="text-[15px] font-medium text-white/85">No channels found</p>
            <p className="mx-auto mt-1.5 max-w-[280px] text-[13px] leading-relaxed text-white/45">
              {searchQuery
                ? `Nothing matches "${searchQuery}". Check the spelling or try a shorter word.`
                : 'No channel fits these filters. Turn one off to see more.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className={`mt-5 inline-flex h-10 items-center rounded-lg border border-white/15 px-4 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <ul className="space-y-0.5">
            {visibleList.map((ch) => {
              const isActive = activeChannel?.id === ch.id;
              const isFav = favorites.has(ch.id);
              const epg = epgSummary[ch.id];
              const nowProg = epg?.now || null;
              const nextProg = epg?.next || null;
              const pct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
              const displayNo = ch.channelNumber ?? ch.channelNo;

              return (
                <li
                  key={ch.id}
                  data-item
                  data-current={isActive ? 'true' : undefined}
                  className={`group relative flex items-center rounded-lg transition-colors duration-150 ${isActive ? 'currently-playing bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                    }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r bg-white"
                    />
                  )}

                  <button
                    type="button"
                    data-row
                    onClick={() => onSelectChannel(ch)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`flex min-h-[64px] min-w-0 flex-1 items-center gap-3 rounded-lg py-2.5 pl-2 pr-1 text-left ${FOCUS}`}
                  >
                    <span
                      className={`w-8 shrink-0 text-right text-[13px] tabular-nums ${isActive ? 'font-semibold text-[#00ff88]' : 'text-white/45'
                        }`}
                    >
                      {displayNo}
                    </span>

                    <ChannelLogo src={ch.logo} name={ch.name} size="sm" />

                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span
                          className={`truncate text-[15px] ${isActive ? 'font-semibold text-white' : 'font-medium text-white/90'
                            }`}
                        >
                          {ch.name}
                        </span>
                        {ch.isHD && (
                          <span className="shrink-0 rounded border border-white/15 px-1 text-[11px] font-semibold leading-[16px] text-white/55">
                            HD
                          </span>
                        )}
                        {isActive && <span className="sr-only">(now playing)</span>}
                      </span>

                      {nowProg ? (
                        <>
                          <span className="mt-0.5 block truncate text-[13px] text-white/60">
                            {nowProg.title}
                          </span>
                          <span className="mt-1.5 flex items-center gap-2.5">
                            <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10">
                              <span
                                className={`block h-full rounded-full transition-[width] duration-1000 ease-linear ${isActive ? 'bg-white' : 'bg-white/45'
                                  }`}
                                style={{ width: `${pct}%` }}
                              />
                            </span>
                            <span className="shrink-0 text-[13px] tabular-nums text-white/40">
                              until {formatTimeIST(nowProg.stop)}
                            </span>
                          </span>
                          {nextProg && (
                            <span className="mt-1 hidden truncate text-[13px] text-white/40 sm:block">
                              Next {formatTimeIST(nextProg.start)} · {nextProg.title}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="mt-0.5 block truncate text-[13px] text-white/45">
                          {ch.language} · {ch.genre}
                        </span>
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-fav
                    onClick={() => onToggleFavorite(ch.id)}
                    aria-label={isFav ? `Remove ${ch.name} from favourites` : `Add ${ch.name} to favourites`}
                    aria-pressed={isFav}
                    title={isFav ? 'Remove from favourites' : 'Add to favourites'}
                    className={`mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-[opacity,color,background-color] duration-150 hover:bg-white/[0.08] ${FOCUS} ${isFav
                        ? ''
                        : 'text-white/35 hover:text-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 sm:group-focus-within:opacity-100'
                      }`}
                    style={isFav ? { color: FAV } : undefined}
                  >
                    <Star className="h-[18px] w-[18px]" fill={isFav ? FAV : 'none'} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {hasMore && autoLoad && <div ref={sentinelRef} aria-hidden="true" className="h-px" />}

        {hasMore && !autoLoad && (
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + STEP)}
            className={`mt-2 h-11 w-full rounded-lg border border-white/10 text-[13px] font-semibold text-white/80 transition-colors duration-150 hover:bg-white/[0.05] hover:text-white ${FOCUS}`}
          >
            Show {Math.min(STEP, total - visibleCount)} more channels
          </button>
        )}
      </div>
    </aside>
  );
};
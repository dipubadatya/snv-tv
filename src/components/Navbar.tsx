
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Search, Settings, X, ChevronDown, Loader2, Check, RefreshCw, Lock } from 'lucide-react';
import { CategorySelection, PlaylistSourceId, PlaylistSourceInfo, ViewMode } from '../types';
import { isPaidSource } from '../utils/accessCode';
import { LiveUsers } from './LiveUsers';

interface NavbarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  activeCategory: CategorySelection;
  onToggleCategoryDrawer: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  nowMs: number;
  reminderCount: number;
  onOpenSettings: () => void;
  onRefreshPlaylist: () => void;
  refreshing: boolean;
  totalChannels: number;
  epgReady: boolean;
  activeSourceId: PlaylistSourceId;
  sources: PlaylistSourceInfo[];
  accessUnlocked: boolean;
  onSelectSource: (sourceId: PlaylistSourceId) => void;
  switchingSource: boolean;
}

const NAV: { id: ViewMode; label: string }[] = [
  { id: 'live', label: 'Live TV' },
  { id: 'guide', label: 'Guide' },
  { id: 'discover', label: 'Shows' },
];

const OK = '#7FC8A0';
const WARN = '#E0A070';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#14161A]';

function formatClockIST(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(new Date(ms))
    .replace(/\s?(am|pm)$/i, (m) => m.toUpperCase());
}

function formatDateIST(ms: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(ms));
}

const NavbarStyles: React.FC = () => (
  <style>{`
@keyframes snvServerIn {
  from { opacity: 0; transform: translateY(-6px) scale(.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.snv-server-menu {
  background: rgba(21, 24, 28, 0.97);
  animation: snvServerIn .16s ease-out both;
}

@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .snv-server-menu {
    background: rgba(21, 24, 28, 0.82);
    backdrop-filter: blur(22px) saturate(118%);
    -webkit-backdrop-filter: blur(22px) saturate(118%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .snv-server-menu { animation: none !important; }
}

@media (prefers-reduced-transparency: reduce) {
  .snv-server-menu {
    background: rgba(21, 24, 28, 0.98) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}
`}</style>
);

const IconButton: React.FC<{
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}> = ({ label, onClick, children, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/70 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white sm:h-10 sm:w-10 ${FOCUS} ${className}`}
  >
    {children}
  </button>
);

const StatusDot: React.FC<{ ok: boolean; selected?: boolean; size?: 'sm' | 'md' }> = ({
  ok,
  selected,
  size = 'md',
}) => (
  <span
    aria-hidden="true"
    className={`${size === 'sm' ? 'h-[6.5px] w-[6.5px]' : 'h-[8px] w-[8px]'} shrink-0 rounded-full ${
      selected ? 'ring-2 ring-black/10' : ''
    }`}
    style={{ background: ok ? OK : WARN }}
  />
);

export const Navbar: React.FC<NavbarProps> = ({
  viewMode,
  onViewModeChange,
  activeCategory,
  onToggleCategoryDrawer,
  searchQuery,
  onSearchChange,
  nowMs,
  reminderCount,
  onOpenSettings,
  onRefreshPlaylist,
  refreshing,
  totalChannels,
  activeSourceId,
  sources,
  accessUnlocked,
  onSelectSource,
  switchingSource,
}) => {
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<ViewMode, HTMLButtonElement | null>>>({});
  const serverRef = useRef<HTMLDivElement>(null);
  const serverListRef = useRef<HTMLDivElement>(null);
  const serverButtonRef = useRef<HTMLButtonElement>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const [pillReady, setPillReady] = useState(false);

  const searchExpanded = searchOpen || Boolean(searchQuery);

  const workingSources = sources.filter((s) => s.ok).length;

  const servers = useMemo(() => {
    const mapped = sources.map((s) => {
      const locked = !accessUnlocked && isPaidSource(s.id);
      return {
        id: s.id as PlaylistSourceId,
        short: s.label || s.name,
        name: s.name || s.label,
        subtitle: s.subtitle || '',
        info: locked
          ? s.subtitle || 'Locked'
          : s.ok
            ? s.count > 0
              ? `${s.count.toLocaleString()} channels`
              : 'Ready'
            : s.error || 'Offline',
        ok: s.ok,
        locked,
      };
    });

    if (accessUnlocked) {
      mapped.push({
        id: 'all' as PlaylistSourceId,
        short: 'All',
        name: 'All servers',
        subtitle: 'All sources',
        info: totalChannels > 0 ? `${totalChannels.toLocaleString()} channels` : 'Every working server',
        ok: sources.some((s) => s.ok),
        locked: false,
      });
    }

    return mapped;
  }, [accessUnlocked, sources, totalChannels]);

  const current = servers.find((s) => s.id === activeSourceId) ?? servers[0];

  const measure = useCallback(() => {
    const el = tabRefs.current[viewMode];
    if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth });
  }, [viewMode]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    if (!pill || pillReady) return;
    const id = requestAnimationFrame(() => setPillReady(true));
    return () => cancelAnimationFrame(id);
  }, [pill, pillReady]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [measure]);

  useEffect(() => {
    if (!serverOpen) return undefined;

    const onPointer = (e: PointerEvent) => {
      if (!serverRef.current?.contains(e.target as Node)) setServerOpen(false);
    };

    window.addEventListener('pointerdown', onPointer);

    const t = window.setTimeout(() => {
      serverListRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({
        preventScroll: true,
      });
    }, 40);

    return () => {
      window.removeEventListener('pointerdown', onPointer);
      window.clearTimeout(t);
    };
  }, [serverOpen]);

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    setServerOpen(false);

    window.setTimeout(() => {
      const desktop = window.matchMedia('(min-width: 768px)').matches;
      (desktop ? desktopInputRef : mobileInputRef).current?.focus();
    }, 30);
  }, []);

  const closeSearch = useCallback(() => {
    onSearchChange('');
    setSearchOpen(false);
  }, [onSearchChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA';

      if (e.key === '/' && !typing) {
        e.preventDefault();
        openSearch();
        return;
      }

      if (e.key === 'Escape') {
        if (serverOpen) {
          e.preventDefault();
          setServerOpen(false);
          serverButtonRef.current?.focus({ preventScroll: true });
          return;
        }

        if (searchOpen && !searchQuery) {
          e.preventDefault();
          setSearchOpen(false);
        }
      }

      if (e.key === 'Backspace' && !typing && serverOpen) {
        e.preventDefault();
        setServerOpen(false);
        serverButtonRef.current?.focus({ preventScroll: true });
      }
    };

    const onBack = (e: Event) => {
      if (serverOpen) {
        e.preventDefault();
        setServerOpen(false);
        serverButtonRef.current?.focus({ preventScroll: true });
      } else if (searchOpen && !searchQuery) {
        e.preventDefault();
        setSearchOpen(false);
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('snv-tv-back', onBack);

    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('snv-tv-back', onBack);
    };
  }, [openSearch, searchOpen, searchQuery, serverOpen]);

  const onTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.defaultPrevented) return;

    e.preventDefault();

    const next =
      e.key === 'ArrowRight' ? Math.min(index + 1, NAV.length - 1) : Math.max(index - 1, 0);

    const id = NAV[next].id;
    tabRefs.current[id]?.focus();
  };

  const onServerKeyDown = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const rows = Array.from(serverListRef.current?.querySelectorAll<HTMLElement>('button') ?? []);

    if (e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault();
      setServerOpen(false);
      serverButtonRef.current?.focus({ preventScroll: true });
      return;
    }

    if (e.key === 'Home' && rows.length > 0) {
      e.preventDefault();
      rows[0].focus();
      return;
    }

    if (e.key === 'End' && rows.length > 0) {
      e.preventDefault();
      rows[rows.length - 1].focus();
      return;
    }

    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;

    const i = rows.indexOf(document.activeElement as HTMLElement);
    if (i === -1) return;

    e.preventDefault();

    const next =
      e.key === 'ArrowDown' ? Math.min(i + 1, rows.length - 1) : Math.max(i - 1, 0);

    rows[next]?.focus();
    rows[next]?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <header data-nav-zone="navbar" className="z-40 w-full shrink-0 select-none">
      <NavbarStyles />

      <div className="mx-auto flex h-14 max-w-[1920px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6 lg:px-10">
        {/* LEFT: SNV TV, IST Clock & Viewer Count */}
        <div className="flex min-w-0 flex-1 items-center gap-3 md:basis-[300px] lg:basis-[340px]">
          <button
            type="button"
            onClick={() => onViewModeChange('live')}
            aria-label="SNV TV home"
            className={`flex shrink-0 items-baseline gap-[3px] rounded-lg leading-none ${FOCUS}`}
          >
            <span className="text-[19px] font-bold tracking-[-0.035em] text-white sm:text-[21px]">
              SNV
            </span>
            <span className="text-[19px] font-light tracking-[-0.02em] text-white/55 sm:text-[21px]">
              TV
            </span>
          </button>

          <span aria-hidden="true" className="h-4 w-px shrink-0 bg-white/[0.10]" />

          <button
            type="button"
            onClick={() => onViewModeChange('live')}
            aria-label="Go to Live TV"
            className={`hidden shrink-0 items-baseline gap-2 rounded-lg text-left sm:flex ${FOCUS}`}
          >
            <span className="text-[16px] font-medium tabular-nums tracking-[-0.02em] text-white/88 sm:text-[18px]">
              {formatClockIST(nowMs)}
            </span>
            <span className="hidden text-[13.5px] text-white/42 2xl:inline">
              {formatDateIST(nowMs)}
            </span>
          </button>

          <span aria-hidden="true" className="hidden h-4 w-px shrink-0 bg-white/[0.10] sm:block" />

          <LiveUsers />
        </div>

        {/* CENTRE: Navigation Tabs */}
        <nav aria-label="Main" className="hidden shrink-0 justify-center md:flex">
          <div
            ref={navRef}
            role="tablist"
            className="relative flex items-center rounded-full border border-white/[0.08] bg-white/[0.05] p-1"
          >
            {pill && (
              <span
                aria-hidden="true"
                className={`absolute bottom-1 left-0 top-1 rounded-full bg-white ${
                  pillReady
                    ? 'motion-safe:transition-[transform,width] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1)]'
                    : ''
                }`}
                style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
              />
            )}

            {NAV.map((item, i) => {
              const active = viewMode === item.id;

              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    tabRefs.current[item.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={0}
                  onClick={() => onViewModeChange(item.id)}
                  onKeyDown={(e) => onTabKeyDown(e, i)}
                  className={`relative z-10 h-9 rounded-full px-5 text-[15px] transition-colors duration-200 ${FOCUS} ${
                    active ? 'font-semibold text-[#14161A]' : 'font-medium text-white/65 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* RIGHT: Server, Category, Search, Settings */}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1 md:basis-[300px] md:gap-1.5 lg:basis-[340px]">
          {/* Borderless, sleek server selector */}
          <div ref={serverRef} className="relative">
            <button
              ref={serverButtonRef}
              type="button"
              onClick={() => {
                setServerOpen((v) => !v);
                setSearchOpen(false);
              }}
              aria-haspopup="listbox"
              aria-expanded={serverOpen}
              aria-label={`Server ${current?.name ?? 'Server'}, ${
                current?.ok ? 'online' : 'offline'
              }. Tap to change`}
              title={`Server: ${current?.name ?? 'Server'}`}
              className={`flex h-9 max-w-[116px] items-center gap-1.5 rounded-lg px-2.5 text-[14px] font-medium tracking-[-0.01em] text-white/85 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white sm:max-w-[160px] ${FOCUS} ${
                serverOpen ? 'bg-white/[0.08] text-white' : ''
              }`}
            >
              {switchingSource || refreshing ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-white/70" />
              ) : (
                <StatusDot ok={Boolean(current?.ok)} size="sm" />
              )}

              <span className="min-w-0 truncate">{current?.short ?? 'Server'}</span>

              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-white/45 transition-transform duration-200 ${
                  serverOpen ? 'rotate-180 text-white/80' : ''
                }`}
              />
            </button>

            {serverOpen && (
              <div
                data-nav-trap="true"
                className="snv-server-menu fixed left-3 right-3 top-[calc(3.75rem+env(safe-area-inset-top))] z-[90] max-h-[min(430px,calc(100dvh-5.5rem))] overflow-hidden rounded-2xl border border-white/[0.12] shadow-[0_24px_70px_-28px_rgba(0,0,0,0.95)] sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+10px)] sm:w-[340px] sm:max-h-[min(430px,70dvh)]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/20"
                />

                <div className="flex items-center justify-between gap-3 border-b border-white/[0.075] px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold tracking-[-0.01em] text-white">
                      Choose server
                    </p>
                    <p className="mt-0.5 truncate text-[12.5px] text-white/48">
                      {workingSources} of {sources.length} online
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onRefreshPlaylist}
                    disabled={refreshing}
                    className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.055] px-3 text-[13px] font-semibold text-white/76 transition-colors duration-150 hover:bg-white hover:text-[#1D2025] disabled:opacity-50 ${FOCUS}`}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                    <span>{refreshing ? 'Refreshing' : 'Refresh'}</span>
                  </button>
                </div>

                <div
                  ref={serverListRef}
                  role="listbox"
                  aria-label="Servers"
                  onKeyDown={onServerKeyDown}
                  className="max-h-[calc(100%-64px)] overflow-y-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {servers.map((s) => {
                    const selected = s.id === activeSourceId;

                    return (
                      <button
                        key={s.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onSelectSource(s.id);
                          setServerOpen(false);
                        }}
                        className={`group relative flex min-h-[60px] w-full items-center gap-3 rounded-2xl border px-3 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80 ${
                          selected
                            ? 'border-white bg-white text-[#1D2025]'
                            : s.locked
                              ? 'border-transparent bg-white/[0.015] text-white/60 opacity-60 hover:border-white/[0.12] hover:bg-white/[0.055] hover:opacity-85'
                              : 'border-transparent bg-white/[0.025] text-white/88 hover:border-white/[0.12] hover:bg-white/[0.075]'
                        }`}
                      >
                        {selected && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-[#1D2025]"
                          />
                        )}

                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            selected ? 'bg-[#1D2025]/[0.08]' : 'bg-white/[0.06]'
                          }`}
                        >
                          {s.locked ? (
                            <Lock className="h-3.5 w-3.5 text-white/55" />
                          ) : (
                            <StatusDot ok={s.ok} selected={selected} />
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span
                              className={`truncate text-[14.5px] font-semibold tracking-[-0.005em] ${
                                selected ? 'text-[#1D2025]' : 'text-white/92'
                              }`}
                            >
                              {s.name}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                selected
                                  ? 'bg-[#1D2025]/10 text-[#1D2025]/75'
                                  : 'bg-white/[0.08] text-white/55'
                              }`}
                            >
                              {s.short}
                            </span>
                          </span>
                          <span
                            className={`mt-0.5 block truncate text-[12.5px] ${
                              selected ? 'text-[#1D2025]/62' : 'text-white/48'
                            }`}
                          >
                            {s.locked
                              ? s.subtitle || 'Locked'
                              : `${s.ok ? 'Online' : 'Offline'} · ${s.info}`}
                          </span>
                        </span>

                        {s.locked ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-white/45" />
                        ) : selected ? (
                          <Check className="h-4 w-4 shrink-0 text-[#1D2025]" strokeWidth={2.6} />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCategoryDrawer}
            aria-label={`Change category. Now showing ${activeCategory.label}`}
            className={`hidden h-9 max-w-[170px] items-center gap-1.5 rounded-lg px-2.5 text-[14px] font-medium text-white/75 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white xl:inline-flex ${FOCUS}`}
          >
            <span className="truncate">{activeCategory.label}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-white/45" />
          </button>

          <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-white/[0.10]" />

          {/* Desktop search */}
          <div
            className={`relative hidden h-10 items-center overflow-hidden rounded-full border transition-[width,background-color,border-color] duration-200 ease-out md:flex ${
              searchExpanded
                ? 'w-56 border-white/15 bg-white/[0.06] xl:w-64'
                : 'w-10 border-transparent bg-transparent hover:bg-white/[0.07]'
            }`}
          >
            <button
              type="button"
              onClick={() => (searchExpanded ? desktopInputRef.current?.focus() : openSearch())}
              aria-label="Search (press /)"
              title="Search (press /)"
              tabIndex={searchExpanded ? -1 : 0}
              className={`absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full text-white/70 hover:text-white ${FOCUS}`}
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <input
              ref={desktopInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onBlur={() => {
                if (!searchQuery) setSearchOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  closeSearch();
                  desktopInputRef.current?.blur();
                }
              }}
              tabIndex={searchExpanded ? 0 : -1}
              placeholder="Channels or shows"
              aria-label="Search channels or shows"
              className={`h-full w-full bg-transparent pl-10 pr-9 text-[15px] text-white outline-none placeholder:text-white/35 transition-opacity duration-150 ${
                searchExpanded ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            />

            {searchQuery && (
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Clear search"
                className={`absolute right-1 flex h-8 w-8 items-center justify-center rounded-full text-white/50 hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Mobile search */}
          <IconButton
            label="Search"
            onClick={() => (searchExpanded ? closeSearch() : openSearch())}
            className={`md:hidden ${searchExpanded ? 'bg-white/[0.1] text-white' : ''}`}
          >
            <Search className="h-[18px] w-[18px]" />
          </IconButton>

          <IconButton
            label={reminderCount > 0 ? `Settings, ${reminderCount} reminders` : 'Settings'}
            onClick={onOpenSettings}
          >
            <Settings className="h-[18px] w-[18px]" />
            {reminderCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-white px-1 text-[10.5px] font-semibold tabular-nums text-[#14161A]">
                {reminderCount > 9 ? '9+' : reminderCount}
              </span>
            )}
          </IconButton>
        </div>
      </div>

      {/* Mobile search row */}
      {searchExpanded && (
        <div className="flex items-center gap-2 px-4 pb-3 md:hidden">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              ref={mobileInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Channels or shows"
              aria-label="Search channels or shows"
              enterKeyHint="search"
              className="h-11 w-full rounded-full border border-white/10 bg-white/[0.06] pl-10 pr-10 text-[15px] text-white outline-none placeholder:text-white/35 focus:border-white/25"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-white/50"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={closeSearch}
            className="h-11 shrink-0 px-2 text-[15px] font-medium text-white/80"
          >
            Cancel
          </button>
        </div>
      )}
    </header>
  );
};
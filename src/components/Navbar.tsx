
import React, { useRef, useEffect, useState } from 'react';
import {
  Tv,
  CalendarClock,
  Film,
  Search,
  Settings,
  Wifi,
  Maximize,
  Minimize,
  X,
  Layers,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { CategorySelection, PlaylistSourceId, PlaylistSourceInfo, ViewMode } from '../types';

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
  onSelectSource: (sourceId: PlaylistSourceId) => void;
  switchingSource: boolean;
}

function getGreetingIST(ms: number): string {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  }).format(new Date(ms));
  const hour = Number(hourStr);
  if (hour >= 5 && hour < 12) return 'Good Morning';
  if (hour >= 12 && hour < 17) return 'Good Afternoon';
  if (hour >= 17 && hour < 22) return 'Good Evening';
  return 'Late Night';
}

function formatTvClockIST(ms: number): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));
}

function formatTvDateIST(ms: number): string {
  const d = new Date(ms);
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
  }).format(d);
  const day = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
  }).format(d);
  const month = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'long',
  }).format(d);
  return `${weekday}, ${day} ${month}`;
}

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
  epgReady,
  activeSourceId,
  sources,
  onSelectSource,
  switchingSource,
}) => {
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isDocFullscreen, setIsDocFullscreen] = useState(false);

  useEffect(() => {
    const onFs = () => setIsDocFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => {
          desktopInputRef.current?.focus();
          mobileInputRef.current?.focus();
        }, 20);
      } else if (e.key === 'Escape' && searchOpen && !searchQuery) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, searchQuery]);

  const toggleAppFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if fullscreen denied
    }
  };

  const navItems: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
    { id: 'live', label: 'Live TV', icon: <Tv className="w-[15px] h-[15px]" /> },
    { id: 'guide', label: 'TV Guide', icon: <CalendarClock className="w-[15px] h-[15px]" /> },
    { id: 'discover', label: 'Shows', icon: <Film className="w-[15px] h-[15px]" /> },
  ];

  const sourceButtons: {
    id: PlaylistSourceId;
    label: string;
    title: string;
    ok: boolean;
  }[] = [
    ...sources.map((s) => ({
      id: s.id as PlaylistSourceId,
      label: s.label,
      title: `${s.name} (${s.subtitle})${s.count > 0 ? ` · ${s.count.toLocaleString()} ch` : ''}`,
      ok: s.ok,
    })),
    {
      id: 'all',
      label: 'All',
      title: 'All Working Servers Combined',
      ok: sources.some((s) => s.ok),
    },
  ];

  const greeting = getGreetingIST(nowMs);
  const clockStr = formatTvClockIST(nowMs);
  const dateStr = formatTvDateIST(nowMs);

  return (
    <header className="shrink-0 z-30 w-full select-none bg-gradient-to-b from-black/75 via-black/35 to-transparent">
      <div className="px-4 sm:px-7 lg:px-11 pt-3 pb-2.5 sm:pt-5 sm:pb-3.5 flex items-center justify-between gap-4">
        {/* Left: TV OS Clock, Date & Primary Navigation */}
        <div className="flex items-center gap-5 lg:gap-8 min-w-0">
          {/* Clock & Date Block */}
          <button
            onClick={() => onViewModeChange('live')}
            className="flex items-center gap-3 sm:gap-4 text-left group focus:outline-none shrink-0"
            title={totalChannels > 0 ? `${totalChannels.toLocaleString()} Channels` : 'Live TV'}
          >
            <span className="text-[22px] sm:text-[32px] font-light tracking-[-0.02em] text-white/95 tabular-nums leading-none">
              {clockStr}
            </span>
            <span
              className="hidden sm:block h-6 w-px bg-white/[0.14] shrink-0"
              aria-hidden="true"
            />
            <div className="hidden sm:flex flex-col justify-center">
              <span className="text-[11px] font-medium tracking-[0.04em] text-white/45 leading-tight">
                {greeting}
              </span>
              <span className="hidden xl:block text-[13px] font-normal tracking-[-0.01em] text-white/80 leading-tight mt-0.5">
                {dateStr}
              </span>
            </div>
          </button>

          {/* Primary TV OS Tab Bar (Tablet & Desktop) */}
          <nav
            aria-label="Primary Views"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/[0.06] backdrop-blur-2xl"
          >
            {navItems.map((item) => {
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onViewModeChange(item.id)}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[13px] tracking-[-0.01em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    active
                      ? 'bg-white text-[#0A0D14] font-semibold shadow-[0_2px_12px_rgba(0,0,0,0.35)]'
                      : 'text-white/65 hover:text-white hover:bg-white/[0.06] font-medium'
                  }`}
                >
                  <span className={active ? 'text-[#0A0D14]' : 'text-white/55'}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Playlist Server Switcher (Desktop) */}
          <div
            role="group"
            aria-label="Playlist Server Switcher"
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-white/[0.045] backdrop-blur-2xl"
          >
            {switchingSource && (
              <span className="pl-2.5 pr-1 flex items-center" title="Switching Server...">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white/70" />
              </span>
            )}
            {sourceButtons.map((btn) => {
              const active = activeSourceId === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onSelectSource(btn.id)}
                  disabled={switchingSource}
                  title={btn.title}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] tracking-[-0.01em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    active
                      ? 'bg-white/[0.16] text-white font-semibold'
                      : 'text-white/55 hover:text-white/90 hover:bg-white/[0.05] font-medium'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 transition-opacity ${
                      btn.ok
                        ? active
                          ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]'
                          : 'bg-emerald-400/70'
                        : 'bg-amber-400/75'
                    }`}
                  />
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Ambient TV System Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Active Category / Input Pill */}
          <button
            onClick={onToggleCategoryDrawer}
            className="inline-flex items-center gap-2 h-9 sm:h-10 px-3.5 sm:px-4 rounded-full bg-white/[0.07] hover:bg-white/[0.13] active:scale-[0.98] backdrop-blur-2xl text-[12px] sm:text-[13px] font-medium text-white/90 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            title="Switch Category"
          >
            <Layers className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white/65 shrink-0" />
            <span className="max-w-[82px] sm:max-w-[135px] truncate tracking-[-0.01em]">
              {activeCategory.label}
            </span>
          </button>

          {/* Desktop Expandable Search */}
          <div className="hidden md:flex items-center">
            {searchOpen || searchQuery ? (
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-white/45 absolute left-3.5 pointer-events-none" />
                <input
                  ref={desktopInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search channels, shows..."
                  className="w-60 h-10 rounded-full bg-white/[0.1] focus:bg-white/[0.14] pl-10 pr-9 text-[13px] text-white placeholder:text-white/40 outline-none transition-all duration-200 focus:ring-2 focus:ring-white/30"
                />
                <button
                  onClick={() => {
                    onSearchChange('');
                    setSearchOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 text-white/45 hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setSearchOpen(true);
                  window.setTimeout(() => desktopInputRef.current?.focus(), 20);
                }}
                aria-label="Search Channels (/)"
                title="Search Channels (/)"
                className="w-10 h-10 rounded-full bg-white/[0.07] hover:bg-white/[0.13] active:scale-[0.96] backdrop-blur-2xl flex items-center justify-center text-white/80 hover:text-white transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mobile Search Trigger */}
          <button
            onClick={() => {
              const next = !searchOpen;
              setSearchOpen(next);
              if (next) {
                window.setTimeout(() => mobileInputRef.current?.focus(), 20);
              }
            }}
            aria-label="Search Channels"
            className={`md:hidden w-9 h-9 rounded-full backdrop-blur-2xl flex items-center justify-center transition-all duration-150 ${
              searchOpen || searchQuery
                ? 'bg-white text-[#0A0D14]'
                : 'bg-white/[0.07] text-white/80 hover:bg-white/[0.13]'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Network & Playlist Sync Indicator */}
          <button
            onClick={onRefreshPlaylist}
            disabled={refreshing}
            aria-label="Refresh Playlist & Tokens"
            title={
              refreshing
                ? 'Syncing Playlist...'
                : `${totalChannels.toLocaleString()} Channels${epgReady ? ' · Guide Synced' : ''} (Click to sync)`
            }
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/[0.07] hover:bg-white/[0.13] active:scale-[0.96] backdrop-blur-2xl flex items-center justify-center text-white/80 hover:text-white transition-all duration-150 disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {refreshing ? (
              <RefreshCw className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Wifi className="w-4 h-4" />
            )}
            <span
              className={`absolute top-2 right-2 w-1.5 h-1.5 rounded-full ${
                epgReady ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </button>

          {/* Fullscreen Toggle (Tablet / Desktop) */}
          <button
            onClick={toggleAppFullscreen}
            aria-label="Toggle Fullscreen"
            title="Toggle Fullscreen"
            className="hidden sm:flex w-10 h-10 rounded-full bg-white/[0.07] hover:bg-white/[0.13] active:scale-[0.96] backdrop-blur-2xl items-center justify-center text-white/80 hover:text-white transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {isDocFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>

          {/* System Settings */}
          <button
            onClick={onOpenSettings}
            aria-label="Settings & Reminders"
            title="Settings, Servers & Reminders"
            className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/[0.07] hover:bg-white/[0.13] active:scale-[0.96] backdrop-blur-2xl flex items-center justify-center text-white/80 hover:text-white transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Settings className="w-4 h-4" />
            {reminderCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-white text-[#0A0D14] text-[10px] font-bold tabular-nums flex items-center justify-center shadow-sm">
                {reminderCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Compact Server Strip (< lg) */}
      <div className="lg:hidden px-4 sm:px-7 pb-2.5 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
        <div
          role="group"
          aria-label="Playlist Server Switcher"
          className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.05] backdrop-blur-2xl shrink-0"
        >
          {switchingSource && (
            <span className="pl-2 pr-0.5 flex items-center">
              <Loader2 className="w-3 h-3 animate-spin text-white/70" />
            </span>
          )}
          {sourceButtons.map((btn) => {
            const active = activeSourceId === btn.id;
            return (
              <button
                key={`mob_${btn.id}`}
                type="button"
                onClick={() => onSelectSource(btn.id)}
                disabled={switchingSource}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] transition-all duration-150 ${
                  active
                    ? 'bg-white/[0.18] text-white font-semibold'
                    : 'text-white/55 hover:text-white font-medium'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    btn.ok ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        {totalChannels > 0 && (
          <span className="text-[11px] font-medium text-white/40 tabular-nums shrink-0">
            {totalChannels.toLocaleString()} Channels
          </span>
        )}
      </div>

      {/* Mobile Expandable Search Row */}
      {(searchOpen || searchQuery) && (
        <div className="md:hidden px-4 pb-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-white/45 absolute left-3.5 pointer-events-none" />
            <input
              ref={mobileInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search channels, movies, serials..."
              className="w-full h-10 rounded-full bg-white/[0.09] focus:bg-white/[0.13] pl-10 pr-10 text-[13px] text-white placeholder:text-white/40 outline-none transition-colors"
            />
            <button
              onClick={() => {
                onSearchChange('');
                setSearchOpen(false);
              }}
              aria-label="Close search"
              className="absolute right-2.5 w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};


import React, { useRef, useEffect, useState } from 'react';
import {
  Tv,
  CalendarClock,
  Film,
  Search,
  Settings,
  Maximize,
  Minimize,
  X,
  Layers,
  RefreshCw,
  Loader2,
  ChevronDown,
  Check,
  Server,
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
    weekday: 'short',
  }).format(d);
  const day = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
  }).format(d);
  const month = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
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
  const serverMenuRef = useRef<HTMLDivElement>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [serverMenuOpen, setServerMenuOpen] = useState(false);
  const [isDocFullscreen, setIsDocFullscreen] = useState(false);

  // Sync browser fullscreen state
  useEffect(() => {
    const onFs = () => setIsDocFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Close server dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (serverMenuRef.current && !serverMenuRef.current.contains(e.target as Node)) {
        setServerMenuOpen(false);
      }
    };
    if (serverMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [serverMenuOpen]);

  // Keyboard shortcuts ('/' for search, 'Escape' to close overlays)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        setSearchOpen(true);
        setServerMenuOpen(false);
        window.setTimeout(() => {
          desktopInputRef.current?.focus();
          mobileInputRef.current?.focus();
        }, 20);
      } else if (e.key === 'Escape') {
        if (serverMenuOpen) setServerMenuOpen(false);
        if (searchOpen && !searchQuery) setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, searchQuery, serverMenuOpen]);

  const toggleAppFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if blocked by browser policy
    }
  };

  const navItems: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
    { id: 'live', label: 'Live TV', icon: <Tv className="w-3.5 h-3.5" /> },
    { id: 'guide', label: 'Guide', icon: <CalendarClock className="w-3.5 h-3.5" /> },
    { id: 'discover', label: 'Shows', icon: <Film className="w-3.5 h-3.5" /> },
  ];

  const allSourcesOk = sources.some((s) => s.ok);
  const serverOptions: {
    id: PlaylistSourceId;
    label: string;
    subtitle: string;
    count: number;
    ok: boolean;
  }[] = [
    ...sources.map((s) => ({
      id: s.id as PlaylistSourceId,
      label: s.label,
      subtitle: s.subtitle || s.name,
      count: s.count,
      ok: s.ok,
    })),
    {
      id: 'all',
      label: 'All Servers',
      subtitle: 'Combined playlist',
      count: totalChannels,
      ok: allSourcesOk,
    },
  ];

  const activeServer =
    serverOptions.find((s) => s.id === activeSourceId) || serverOptions[0];

  const greeting = getGreetingIST(nowMs);
  const clockStr = formatTvClockIST(nowMs);
  const dateStr = formatTvDateIST(nowMs);

  // Luminous 2026 Spatial Frosted Glass Tokens
  const glassPill =
    'bg-[#1E242E]/70 hover:bg-[#272F3C]/80 border border-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_28px_-6px_rgba(0,0,0,0.55)] backdrop-blur-2xl';

  return (
    <header className="shrink-0 z-40 w-full select-none bg-gradient-to-b from-[#131822]/90 via-[#131822]/45 to-transparent">
      <div className="max-w-[1920px] mx-auto px-3.5 sm:px-6 lg:px-10 pt-3 pb-2.5 sm:pt-4 sm:pb-3 flex items-center justify-between gap-2 sm:gap-4">
        {/* LEFT: Ambient Clock & Desktop Segmented Navigation */}
        <div className="flex items-center gap-4 lg:gap-7 min-w-0">
          {/* Clock & Date */}
          <button
            type="button"
            onClick={() => onViewModeChange('live')}
            className="flex items-center gap-2.5 sm:gap-3.5 text-left group focus:outline-none shrink-0"
            title={totalChannels > 0 ? `${totalChannels.toLocaleString()} Channels` : 'Live TV'}
          >
            <span className="text-[21px] sm:text-[28px] font-light tracking-[-0.03em] text-white/95 tabular-nums leading-none">
              {clockStr}
            </span>
            <span
              className="hidden sm:block h-5 w-px bg-white/[0.16] shrink-0"
              aria-hidden="true"
            />
            <div className="hidden sm:flex flex-col justify-center">
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-white/45 leading-none">
                {greeting}
              </span>
              <span className="hidden xl:block text-[12px] font-normal tracking-[-0.01em] text-white/80 leading-tight mt-1">
                {dateStr}
              </span>
            </div>
          </button>

          {/* Primary Segmented Pill Navigation (Hidden on Mobile < md to avoid duplicate nav & clutter) */}
          <nav
            aria-label="Primary Views"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[#1E242E]/70 border border-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_28px_-6px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
          >
            {navItems.map((item) => {
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onViewModeChange(item.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] tracking-[-0.01em] transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    active
                      ? 'bg-white text-[#10141D] font-semibold shadow-[0_3px_12px_rgba(255,255,255,0.25)]'
                      : 'text-white/70 hover:text-white hover:bg-white/[0.08] font-medium'
                  }`}
                >
                  <span className={active ? 'text-[#10141D]' : 'text-white/60'}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* RIGHT: Clean, Focused Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Server Dropdown Selector */}
          <div ref={serverMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setServerMenuOpen((prev) => !prev)}
              disabled={switchingSource}
              aria-expanded={serverMenuOpen}
              aria-haspopup="listbox"
              title="Select Playlist Server"
              className={`inline-flex items-center gap-1.5 sm:gap-2 h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full text-[11.5px] sm:text-[12.5px] font-medium text-white/95 transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${glassPill}`}
            >
              {switchingSource ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-white/80 shrink-0" />
              ) : (
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    activeServer?.ok
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                      : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                  }`}
                />
              )}
              <span className="max-w-[78px] sm:max-w-[115px] truncate tracking-[-0.01em]">
                {activeServer?.label || 'Server'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/55 transition-transform duration-200 shrink-0 ${
                  serverMenuOpen ? 'rotate-180 text-white' : ''
                }`}
              />
            </button>

            {/* Luminous Frosted Server Menu */}
            {serverMenuOpen && (
              <div
                role="listbox"
                aria-label="Available Servers"
                className="absolute right-0 mt-2 w-60 p-1.5 rounded-[22px] bg-[#1E242E]/88 border border-white/[0.2] shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_24px_56px_-10px_rgba(0,0,0,0.78)] backdrop-blur-3xl z-50 origin-top-right animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-white/[0.1] mb-1">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-white/50 flex items-center gap-1.5">
                    <Server className="w-3 h-3 text-white/45" />
                    Playlist Server
                  </span>
                  {totalChannels > 0 && (
                    <span className="text-[10.5px] font-medium text-white/50 tabular-nums">
                      {totalChannels.toLocaleString()} ch
                    </span>
                  )}
                </div>

                <div className="space-y-0.5">
                  {serverOptions.map((srv) => {
                    const isSelected = activeSourceId === srv.id;
                    return (
                      <button
                        key={srv.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSelectSource(srv.id);
                          setServerMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-2xl text-left transition-all duration-150 ${
                          isSelected
                            ? 'bg-white/[0.16] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                            : 'text-white/80 hover:bg-white/[0.09] hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              srv.ok
                                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                                : 'bg-amber-400'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-semibold leading-tight truncate">
                              {srv.label}
                            </div>
                            <div className="text-[10.5px] text-white/50 truncate mt-0.5">
                              {srv.subtitle}
                              {srv.count > 0 && srv.id !== 'all'
                                ? ` · ${srv.count.toLocaleString()}`
                                : ''}
                            </div>
                          </div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Category Drawer Pill (Hidden on Mobile < md to keep small screens clean & uncluttered) */}
          <button
            type="button"
            onClick={onToggleCategoryDrawer}
            className={`hidden md:inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12.5px] font-medium text-white/95 transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${glassPill}`}
            title="Switch Category"
          >
            <Layers className="w-3.5 h-3.5 text-white/65 shrink-0" />
            <span className="max-w-[125px] truncate tracking-[-0.01em]">
              {activeCategory.label}
            </span>
          </button>

          {/* Desktop Expandable Search */}
          <div className="hidden md:flex items-center">
            {searchOpen || searchQuery ? (
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-white/50 absolute left-3.5 pointer-events-none" />
                <input
                  ref={desktopInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search channels, shows..."
                  className="w-56 h-9 rounded-full bg-[#1E242E]/85 focus:bg-[#252D3A]/90 border border-white/[0.22] pl-9 pr-8 text-[12.5px] text-white placeholder:text-white/45 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl transition-all duration-200 focus:ring-2 focus:ring-white/30"
                />
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    setSearchOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-white/50 hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  window.setTimeout(() => desktopInputRef.current?.focus(), 20);
                }}
                aria-label="Search Channels (/)"
                title="Search Channels (/)"
                className={`w-9 h-9 rounded-full flex items-center justify-center text-white/85 hover:text-white transition-all duration-150 active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${glassPill}`}
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Mobile Search Trigger */}
          <button
            type="button"
            onClick={() => {
              const next = !searchOpen;
              setSearchOpen(next);
              setServerMenuOpen(false);
              if (next) {
                window.setTimeout(() => mobileInputRef.current?.focus(), 20);
              }
            }}
            aria-label="Search Channels"
            className={`md:hidden w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 active:scale-[0.96] ${
              searchOpen || searchQuery
                ? 'bg-white text-[#10141D] shadow-sm'
                : `${glassPill} text-white/85 hover:text-white`
            }`}
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {/* Sync Playlist & Guide Indicator */}
          <button
            type="button"
            onClick={onRefreshPlaylist}
            disabled={refreshing}
            aria-label="Sync Playlist & Guide"
            title={
              refreshing
                ? 'Syncing...'
                : `${totalChannels.toLocaleString()} Channels${epgReady ? ' · EPG Synced' : ''} (Click to refresh)`
            }
            className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-white/85 hover:text-white transition-all duration-150 active:scale-[0.96] disabled:opacity-45 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${glassPill}`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-white' : ''}`} />
            <span
              className={`absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full ${
                epgReady
                  ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]'
                  : 'bg-amber-400'
              }`}
            />
          </button>

          {/* Fullscreen Toggle (Desktop / Tablet) */}
          <button
            type="button"
            onClick={toggleAppFullscreen}
            aria-label="Toggle Fullscreen"
            title="Toggle Fullscreen"
            className={`hidden sm:flex w-9 h-9 rounded-full items-center justify-center text-white/85 hover:text-white transition-all duration-150 active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${glassPill}`}
          >
            {isDocFullscreen ? (
              <Minimize className="w-3.5 h-3.5" />
            ) : (
              <Maximize className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Settings & Reminders */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings & Reminders"
            title="Settings & Reminders"
            className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-white/85 hover:text-white transition-all duration-150 active:scale-[0.96] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${glassPill}`}
          >
            <Settings className="w-3.5 h-3.5" />
            {reminderCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-white text-[#10141D] text-[9.5px] font-bold tabular-nums flex items-center justify-center shadow-md">
                {reminderCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Expandable Search Row (Only shown when search is actively opened) */}
      {(searchOpen || searchQuery) && (
        <div className="md:hidden px-3.5 pb-3">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-white/50 absolute left-3.5 pointer-events-none" />
            <input
              ref={mobileInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search channels, movies, serials..."
              className="w-full h-9 rounded-full bg-[#1E242E]/88 focus:bg-[#252D3A]/95 border border-white/[0.2] pl-9 pr-9 text-[12.5px] text-white placeholder:text-white/45 outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl transition-colors"
            />
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setSearchOpen(false);
              }}
              aria-label="Close search"
              className="absolute right-2 w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
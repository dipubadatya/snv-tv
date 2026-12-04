
import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Server,
  RefreshCw,
  BellRing,
  Trash2,
  Keyboard,
  Play,
  Activity,
  Tv,
  CalendarClock,
  KeyRound,
  Layers,
} from 'lucide-react';
import { EpgStatus, PlaylistSourceId, PlaylistSourceInfo, Reminder } from '../types';
import { formatTimeIST, formatTokenCountdown } from '../utils/time';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  activeSourceId: PlaylistSourceId;
  sources: PlaylistSourceInfo[];
  onSelectSource: (sourceId: PlaylistSourceId) => void;
  onRefreshPlaylist: () => void;
  refreshing: boolean;
  tokenExpiry: number | null;
  totalChannels: number;
  epgStatus: EpgStatus | null;
  reminders: Reminder[];
  onDeleteReminder: (id: string) => void;
  onWatchChannelId: (channelId: string) => void;
  nowMs: number;
}

type SectionId = 'status' | 'servers' | 'reminders' | 'shortcuts';

const EXIT_MS = 280;
const SPRING_EASE = 'motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]';

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ['Space', 'K'], label: 'Play or pause' },
  { keys: ['M'], label: 'Mute audio' },
  { keys: ['F'], label: 'Fullscreen' },
  { keys: ['↑', '↓'], label: 'Switch channel' },
  { keys: ['/'], label: 'Search' },
  { keys: ['G'], label: 'TV Guide' },
  { keys: ['Esc'], label: 'Close window' },
];

const HINTS: Record<SectionId, string> = {
  status: 'Live diagnostics update automatically while open.',
  servers: 'Selecting a server reloads your channel lineup.',
  reminders: 'Select Play to jump straight to any scheduled broadcast.',
  shortcuts: 'Keyboard controls available during playback.',
};

function formatStartsIn(start: number, nowMs: number): string {
  const diff = start - nowMs;
  if (diff <= 0) return 'On now';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Starts in <1m';
  if (mins < 60) return `Starts in ${mins}m`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) return remMins ? `Starts in ${hours}h ${remMins}m` : `Starts in ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Starts in ${days}d ${hours % 24}h`;
}

/* ------------------------------------------------------------------ */
/* Spatial Glass Building Blocks                                       */
/* ------------------------------------------------------------------ */

const Kbd: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg border border-white/[0.18] bg-white/[0.1] px-2 font-sans text-[10.5px] font-medium text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
    {children}
  </kbd>
);

const GlassGroup: React.FC<{
  children: React.ReactNode;
  role?: React.AriaRole;
  label?: string;
}> = ({ children, role, label }) => (
  <div
    role={role}
    aria-label={label}
    className="divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/[0.14] bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl"
  >
    {children}
  </div>
);

const SectionHeader: React.FC<{ title: string; desc: string }> = ({ title, desc }) => (
  <div className="mb-4">
    <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-white/95">{title}</h3>
    <p className="mt-0.5 text-[12px] text-white/55">{desc}</p>
  </div>
);

const IconBadge: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.14] bg-white/[0.08] text-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
    {children}
  </span>
);

const StatusRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  warn?: boolean;
}> = ({ icon, label, value, warn }) => (
  <div className="flex items-center gap-3.5 px-4 py-3.5">
    <IconBadge>{icon}</IconBadge>
    <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-white/90">{label}</span>
    <span
      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.03em] tabular-nums ${
        warn
          ? 'border-amber-300/25 bg-amber-400/15 text-amber-200'
          : 'border-white/[0.12] bg-white/[0.08] text-white/80'
      }`}
    >
      {value}
    </span>
  </div>
);

const SpatialRadio: React.FC<{ checked: boolean }> = ({ checked }) => (
  <span
    aria-hidden="true"
    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
      checked
        ? 'border-white bg-white shadow-[0_0_12px_rgba(255,255,255,0.5)]'
        : 'border-white/30 bg-white/[0.05]'
    }`}
  >
    {checked && <span className="h-2 w-2 rounded-full bg-[#12161F]" />}
  </span>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  activeSourceId,
  sources,
  onSelectSource,
  onRefreshPlaylist,
  refreshing,
  tokenExpiry,
  totalChannels,
  epgStatus,
  reminders,
  onDeleteReminder,
  onWatchChannelId,
  nowMs,
}) => {
  const [rendered, setRendered] = useState(open);
  const [entered, setEntered] = useState(false);
  const [section, setSection] = useState<SectionId>('status');
  const panelRef = useRef<HTMLDivElement>(null);
  const exitTimer = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      if (exitTimer.current !== null) {
        window.clearTimeout(exitTimer.current);
        exitTimer.current = null;
      }
      setRendered(true);
      return undefined;
    }
    if (!rendered) return undefined;
    setEntered(false);
    exitTimer.current = window.setTimeout(() => {
      setRendered(false);
      exitTimer.current = null;
    }, EXIT_MS);
    return () => {
      if (exitTimer.current !== null) {
        window.clearTimeout(exitTimer.current);
        exitTimer.current = null;
      }
    };
  }, [open, rendered]);

  useEffect(() => {
    if (!rendered || !open || entered) return undefined;
    const el = panelRef.current;
    if (el) void el.offsetWidth;
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [rendered, open, entered]);

  useEffect(() => {
    if (!rendered) return undefined;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [rendered]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!rendered) return null;

  const totalWorkingSources = sources.filter((s) => s.ok).length;
  const allServersOk = sources.length > 0 && totalWorkingSources === sources.length;
  const shows = epgStatus?.totalProgrammes?.toLocaleString() ?? '0';
  const epgChannels = epgStatus?.totalChannelsWithEpg ?? 0;

  const sections: { id: SectionId; label: string; icon: React.ReactNode }[] = [
    { id: 'status', label: 'Status', icon: <Activity className="h-4 w-4" /> },
    { id: 'servers', label: 'Servers', icon: <Server className="h-4 w-4" /> },
    { id: 'reminders', label: 'Reminders', icon: <BellRing className="h-4 w-4" /> },
    { id: 'shortcuts', label: 'Shortcuts', icon: <Keyboard className="h-4 w-4" /> },
  ];

  const renderTabBadge = (id: SectionId, active: boolean) => {
    if (id === 'servers') {
      return (
        <span
          aria-hidden="true"
          className={`ml-auto h-2 w-2 shrink-0 rounded-full ${
            allServersOk
              ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
              : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
          }`}
        />
      );
    }
    if (id === 'reminders' && reminders.length > 0) {
      return (
        <span
          className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
            active ? 'bg-black/15 text-[#0E131B]' : 'bg-white/[0.12] text-white/80'
          }`}
        >
          {reminders.length}
        </span>
      );
    }
    return null;
  };

  const renderServerRow = (opts: {
    key: string;
    selected: boolean;
    tile: React.ReactNode;
    name: string;
    tag: string;
    status: string;
    ok: boolean;
    onSelect: () => void;
  }) => {
    const { key, selected, tile, name, tag, status, ok, onSelect } = opts;
    return (
      <button
        key={key}
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        className={`relative flex w-full cursor-pointer items-center gap-3.5 px-4 py-3.5 text-left transition-all duration-150 focus-visible:bg-white/[0.1] focus-visible:outline-none ${
          selected ? 'bg-white/[0.13]' : 'hover:bg-white/[0.07]'
        }`}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.16] bg-white/[0.09] text-[10.5px] font-bold tracking-wide text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
          {tile}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[13.5px] font-semibold text-white">{name}</span>
            <span className="shrink-0 rounded-full border border-white/[0.12] bg-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-white/70">
              {tag}
            </span>
          </span>
          <span
            className={`mt-0.5 block truncate text-[11.5px] tabular-nums ${
              ok ? 'text-white/55' : 'text-amber-200/90'
            }`}
          >
            {status}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <span
            className={`hidden items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] sm:flex ${
              ok ? 'text-emerald-300' : 'text-amber-200'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                ok
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                  : 'bg-amber-400'
              }`}
            />
            {ok ? 'Online' : 'Offline'}
          </span>
          <SpatialRadio checked={selected} />
        </span>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      {/* Soft Spatial Backdrop Scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-[#0B1018]/45 backdrop-blur-md motion-safe:transition-opacity motion-safe:duration-300 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Luminous Frosted Spatial Window (2026 visionOS Split-Pane Aesthetic) */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        className={`relative flex max-h-[86dvh] w-full max-w-[840px] flex-col overflow-hidden rounded-[28px] border border-white/[0.22] bg-[#1E242E]/72 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_32px_90px_-16px_rgba(0,0,0,0.65)] backdrop-blur-3xl outline-none motion-safe:transition-all motion-safe:duration-300 ${SPRING_EASE} ${
          entered ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-[0.97] opacity-0'
        }`}
      >
        {/* Warm Ambient Lounge Glow (Relaxing, non-harsh luminance in bottom-left) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-amber-300/[0.14] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-sky-300/[0.08] blur-3xl"
        />

        {/* Split-Pane Layout */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col sm:flex-row">
          {/* LEFT TRANSLUCENT SIDEBAR RAIL */}
          <aside className="flex shrink-0 flex-col border-b border-white/[0.1] bg-white/[0.03] sm:w-60 sm:border-b-0 sm:border-r sm:border-white/[0.1]">
            {/* Sidebar Title & Close Orb */}
            <div className="flex items-start justify-between gap-2 px-5 pt-5 pb-3.5">
              <div>
                <h2
                  id="settings-title"
                  className="text-[18px] font-semibold tracking-[-0.02em] text-white"
                >
                  Settings
                </h2>
                <p className="mt-0.5 text-[11.5px] font-normal text-white/50">
                  System &amp; Playback
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.16] bg-white/[0.09] text-white/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-150 hover:bg-white/[0.18] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <nav
              role="tablist"
              aria-label="Settings sections"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-4 pb-3 sm:flex-1 sm:flex-col sm:items-stretch sm:gap-1 sm:overflow-visible sm:px-3.5 sm:py-2"
            >
              {sections.map((s) => {
                const active = section === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSection(s.id)}
                    className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-3 rounded-2xl px-3.5 text-[13.5px] tracking-[-0.01em] transition-all duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                      active
                        ? 'bg-white text-[#10141D] font-semibold shadow-[0_4px_16px_rgba(255,255,255,0.22)]'
                        : 'text-white/75 font-medium hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <span className={`shrink-0 ${active ? 'text-[#10141D]' : 'text-white/60'}`}>
                      {s.icon}
                    </span>
                    <span>{s.label}</span>
                    {renderTabBadge(s.id, active)}
                  </button>
                );
              })}
            </nav>

            {/* Sidebar Sync Action Pill (Desktop) */}
            <div className="hidden sm:block px-4 pb-4 pt-2">
              <button
                type="button"
                onClick={onRefreshPlaylist}
                disabled={refreshing}
                className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/[0.15] bg-white/[0.08] px-3.5 text-[12.5px] font-medium text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-150 hover:bg-white/[0.14] hover:text-white active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{refreshing ? 'Syncing Guide…' : 'Sync Playlist & EPG'}</span>
              </button>
            </div>
          </aside>

          {/* RIGHT CONTENT PANE */}
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Mobile Sync Action Strip */}
            <div className="flex sm:hidden items-center justify-between border-b border-white/[0.08] px-4 py-2.5">
              <span className="text-[11px] text-white/50">Playlist &amp; Guide Sync</span>
              <button
                type="button"
                onClick={onRefreshPlaylist}
                disabled={refreshing}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/[0.15] bg-white/[0.08] px-3 text-[11.5px] font-medium text-white/90"
              >
                <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{refreshing ? 'Syncing…' : 'Sync Now'}</span>
              </button>
            </div>

            {/* Active Section Viewport */}
            <div
              role="tabpanel"
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {section === 'status' && (
                <>
                  <SectionHeader title="System Status" desc="Live stream & guide diagnostics" />
                  <GlassGroup>
                    <StatusRow
                      icon={<Tv className="h-4 w-4" />}
                      label="Available Channels"
                      value={`${totalChannels.toLocaleString()} ${totalChannels === 1 ? 'Channel' : 'Channels'}`}
                    />
                    <StatusRow
                      icon={<CalendarClock className="h-4 w-4" />}
                      label="Program Guide"
                      value={`${shows} Shows · ${epgChannels} Ch`}
                    />
                    <StatusRow
                      icon={<KeyRound className="h-4 w-4" />}
                      label="Session Token"
                      value={formatTokenCountdown(tokenExpiry, nowMs)}
                    />
                    <StatusRow
                      icon={<Server className="h-4 w-4" />}
                      label="Active Servers"
                      value={`${totalWorkingSources} of ${sources.length} Online`}
                      warn={!allServersOk}
                    />
                  </GlassGroup>
                </>
              )}

              {section === 'servers' && (
                <>
                  <SectionHeader
                    title="Playlist Servers"
                    desc={`${totalWorkingSources} of ${sources.length} servers reachable · tap to switch`}
                  />
                  <GlassGroup role="radiogroup" label="Live servers">
                    {sources.map((src) =>
                      renderServerRow({
                        key: src.id,
                        selected: activeSourceId === src.id,
                        tile: src.label === 'Free TV' ? 'FREE' : src.label,
                        name: src.name,
                        tag: src.subtitle,
                        status: src.ok
                          ? src.count > 0
                            ? `${src.count.toLocaleString()} channels`
                            : 'Ready to stream'
                          : src.error || 'Offline right now',
                        ok: src.ok,
                        onSelect: () => onSelectSource(src.id as PlaylistSourceId),
                      }),
                    )}
                    {renderServerRow({
                      key: 'all',
                      selected: activeSourceId === 'all',
                      tile: <Layers className="h-4 w-4" />,
                      name: 'All Servers',
                      tag: 'Combined',
                      status: 'Unified playlist across all working servers',
                      ok: sources.some((s) => s.ok),
                      onSelect: () => onSelectSource('all'),
                    })}
                  </GlassGroup>
                </>
              )}

              {section === 'reminders' && (
                <>
                  <SectionHeader
                    title="Program Reminders"
                    desc={
                      reminders.length > 0
                        ? `${reminders.length} scheduled alert${reminders.length === 1 ? '' : 's'}`
                        : 'Get notified before your favorite shows begin'
                    }
                  />
                  {reminders.length === 0 ? (
                    <div className="rounded-2xl border border-white/[0.12] bg-white/[0.04] px-5 py-10 text-center backdrop-blur-xl">
                      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-white/[0.08] text-white/60">
                        <BellRing className="h-5 w-5" />
                      </div>
                      <p className="text-[13.5px] font-medium text-white/90">No reminders set</p>
                      <p className="mt-1 text-[12px] text-white/50">
                        Browse the TV Guide and tap{' '}
                        <span className="font-medium text-white/80">Remind</span> on any upcoming show.
                      </p>
                    </div>
                  ) : (
                    <GlassGroup>
                      {reminders.map((r) => (
                        <div key={r.id} className="flex items-center gap-3.5 px-4 py-3.5">
                          <span className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-semibold text-white">
                              {r.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11.5px] tabular-nums text-white/55">
                              {r.channelName} · {formatTimeIST(r.start)} ·{' '}
                              <span className="font-medium text-amber-200">
                                {formatStartsIn(r.start, nowMs)}
                              </span>
                            </p>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onWatchChannelId(r.channelId);
                              onClose();
                            }}
                            aria-label={`Watch ${r.channelName} now`}
                            title="Watch channel"
                            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.16] bg-white/[0.1] text-white transition-all duration-150 hover:bg-white hover:text-[#10141D] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                          >
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteReminder(r.id)}
                            aria-label={`Remove reminder for ${r.title}`}
                            title="Remove reminder"
                            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/50 transition-colors duration-150 hover:bg-white/[0.12] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </GlassGroup>
                  )}
                </>
              )}

              {section === 'shortcuts' && (
                <>
                  <SectionHeader title="Remote & Keyboard" desc="Quick controls during playback" />
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {SHORTCUTS.map((s) => (
                      <div
                        key={s.label}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.12] bg-white/[0.06] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                      >
                        <span className="truncate text-[13px] font-medium text-white/85">
                          {s.label}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          {s.keys.map((k) => (
                            <Kbd key={k}>{k}</Kbd>
                          ))}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Subtle Spatial Hint Footer */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.08] bg-white/[0.02] px-5 py-3 text-[11.5px] text-white/50 sm:px-6">
              <span className="truncate">{HINTS[section]}</span>
              <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <Kbd>Esc</Kbd>
                <span>to close</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
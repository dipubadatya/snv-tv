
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

/* ------------------------------------------------------------------ */
/* Tokens                                                              */
/* ------------------------------------------------------------------ */

/** Must match the panel transition so the exit unmounts after the animation. */
const EXIT_MS = 200;
const SHEET_EASE = 'motion-safe:ease-[cubic-bezier(0.32,0.72,0,1)]';

const TAB_BASE =
  'inline-flex h-9 shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40';
const TAB_ON = 'bg-white text-[#080A0F]';
const TAB_OFF = 'text-white/65 hover:bg-white/[0.06] hover:text-white';

const iconBtn = (on = false) =>
  `relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border backdrop-blur-xl transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
    on
      ? 'border-white bg-white text-[#080A0F] hover:bg-white hover:text-[#080A0F]'
      : 'border-white/10 bg-white/[0.06] text-white/80 hover:bg-white/[0.12] hover:text-white'
  }`;

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ['Space', 'K'], label: 'Play or pause' },
  { keys: ['M'], label: 'Mute' },
  { keys: ['F'], label: 'Fullscreen' },
  { keys: ['↑', '↓'], label: 'Change channel' },
  { keys: ['/'], label: 'Search' },
  { keys: ['G'], label: 'TV guide' },
  { keys: ['Esc'], label: 'Close menus' },
];

const HINTS: Record<SectionId, string> = {
  status: 'Times here update on their own while this window is open.',
  servers: 'Changing the server reloads the channel list.',
  reminders: 'Tap play to jump straight to that channel.',
  shortcuts: 'These keys work while you watch.',
};

/** "Starts in 2h 15m" — plain words, no library needed. */
function formatStartsIn(start: number, nowMs: number): string {
  const diff = start - nowMs;
  if (diff <= 0) return 'On now';
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Starts in under a minute';
  if (mins < 60) return `Starts in ${mins} min`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24) return remMins ? `Starts in ${hours}h ${remMins}m` : `Starts in ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Starts in ${days}d ${hours % 24}h`;
}

/* ------------------------------------------------------------------ */
/* Small building blocks — one look for every row in the menu          */
/* ------------------------------------------------------------------ */

const Kbd: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-md border border-white/[0.12] bg-white/[0.06] px-1.5 font-sans text-[10px] font-medium text-white/80">
    {children}
  </kbd>
);

const Group: React.FC<{
  children: React.ReactNode;
  role?: React.AriaRole;
  label?: string;
}> = ({ children, role, label }) => (
  <div
    role={role}
    aria-label={label}
    className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]"
  >
    {children}
  </div>
);

const SectionHead: React.FC<{ title: string; desc: string }> = ({ title, desc }) => (
  <div className="mb-3">
    <h3 className="text-sm font-semibold tracking-tight text-white">{title}</h3>
    <p className="mt-0.5 text-[11px] text-white/45">{desc}</p>
  </div>
);

const IconTile: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-white/70 ring-1 ring-white/10">
    {children}
  </span>
);

const Value: React.FC<{ children: React.ReactNode; warn?: boolean }> = ({ children, warn }) => (
  <span
    className={`shrink-0 text-[11px] font-semibold uppercase tracking-[0.06em] tabular-nums ${
      warn ? 'text-amber-300/90' : 'text-white/55'
    }`}
  >
    {children}
  </span>
);

const StatusRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  warn?: boolean;
}> = ({ icon, label, value, warn }) => (
  <div className="flex items-center gap-3 px-3.5 py-3">
    <IconTile>{icon}</IconTile>
    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-white">{label}</span>
    <Value warn={warn}>{value}</Value>
  </div>
);

const Radio: React.FC<{ checked: boolean }> = ({ checked }) => (
  <span
    aria-hidden="true"
    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
      checked ? 'border-white' : 'border-white/30'
    }`}
  >
    {checked && <span className="h-2 w-2 rounded-full bg-white" />}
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
  // Stay mounted while closing so the panel can animate out, then unmount.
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

  // Flush styles once so the browser has a start state to transition from.
  useEffect(() => {
    if (!rendered || !open || entered) return undefined;
    const el = panelRef.current;
    if (el) void el.offsetWidth;
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [rendered, open, entered]);

  // Scroll lock + focus hand-off while the dialog is on screen.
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
          className={`ml-auto h-1.5 w-1.5 shrink-0 rounded-full ${allServersOk ? 'bg-emerald-400' : 'bg-amber-400'}`}
        />
      );
    }
    if (id === 'reminders' && reminders.length > 0) {
      return (
        <span
          className={`ml-auto shrink-0 rounded-md px-1.5 py-px text-[10px] font-semibold tabular-nums ${
            active ? 'bg-[#080A0F]/10 text-[#080A0F]/70' : 'bg-white/[0.08] text-white/55'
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
        className={`relative flex w-full cursor-pointer items-center gap-3 px-3.5 py-3 text-left transition-colors duration-150 focus-visible:bg-white/[0.06] focus-visible:outline-none ${
          selected ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
        }`}
      >
        {selected && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r-full bg-white"
          />
        )}
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-[10px] font-bold tracking-wide text-white/80 ring-1 ring-white/10">
          {tile}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[13px] font-medium text-white">{name}</span>
            <span className="shrink-0 rounded-full bg-white/[0.07] px-1.5 py-0.5 text-[10px] font-medium text-white/55">
              {tag}
            </span>
          </span>
          <span
            className={`mt-0.5 block truncate text-[11px] tabular-nums ${
              ok ? 'text-white/45' : 'text-amber-300/80'
            }`}
          >
            {status}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2.5">
          <span
            className={`hidden items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] sm:flex ${
              ok ? 'text-emerald-300/80' : 'text-amber-300/80'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            {ok ? 'Online' : 'Offline'}
          </span>
          <Radio checked={selected} />
        </span>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      {/* Scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-black/70 backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-200 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        tabIndex={-1}
        className={`relative flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0B0F18]/95 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.8)] backdrop-blur-2xl outline-none motion-safe:transition-all motion-safe:duration-200 ${SHEET_EASE} ${
          entered ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-3 scale-[0.98] opacity-0'
        }`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2
              id="settings-title"
              className="text-[15px] font-semibold tracking-tight text-white sm:text-base"
            >
              Settings
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-white/45">
              Servers, TV guide, reminders and keys
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onRefreshPlaylist}
              disabled={refreshing}
              aria-label={refreshing ? 'Syncing' : 'Sync now'}
              title="Check servers and the TV guide for updates"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 text-xs font-medium text-white/85 backdrop-blur-xl transition-colors duration-150 hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 disabled:cursor-default"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? 'Syncing…' : 'Sync'}</span>
            </button>
            <button type="button" onClick={onClose} aria-label="Close settings" className={iconBtn()}>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: section rail (top chips on phones, left rail on larger screens) */}
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <div
            role="tablist"
            aria-label="Settings sections"
            className="no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto border-b border-white/[0.08] px-3 py-2.5 sm:w-52 sm:flex-col sm:items-stretch sm:gap-0.5 sm:overflow-visible sm:border-b-0 sm:border-r sm:p-3"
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
                  className={`${TAB_BASE} ${active ? TAB_ON : TAB_OFF}`}
                >
                  <span className={`shrink-0 ${active ? 'text-[#080A0F]' : 'text-white/50'}`}>
                    {s.icon}
                  </span>
                  <span>{s.label}</span>
                  {renderTabBadge(s.id, active)}
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.18)_transparent]"
          >
            {section === 'status' && (
              <>
                <SectionHead title="Status" desc="What is loaded right now" />
                <Group>
                  <StatusRow
                    icon={<Tv className="h-4 w-4" />}
                    label="Channels"
                    value={`${totalChannels.toLocaleString()} ${totalChannels === 1 ? 'channel' : 'channels'}`}
                  />
                  <StatusRow
                    icon={<CalendarClock className="h-4 w-4" />}
                    label="TV guide"
                    value={`${shows} shows · ${epgChannels} channels`}
                  />
                  <StatusRow
                    icon={<KeyRound className="h-4 w-4" />}
                    label="Access token"
                    value={formatTokenCountdown(tokenExpiry, nowMs)}
                  />
                  <StatusRow
                    icon={<Server className="h-4 w-4" />}
                    label="Servers online"
                    value={`${totalWorkingSources} of ${sources.length}`}
                    warn={!allServersOk}
                  />
                </Group>
              </>
            )}

            {section === 'servers' && (
              <>
                <SectionHead
                  title="Servers"
                  desc={`${totalWorkingSources} of ${sources.length} online · tap one to switch`}
                />
                <Group role="radiogroup" label="Live servers">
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
                    name: 'All servers',
                    tag: 'Combined',
                    status: 'Every server in one list',
                    ok: sources.some((s) => s.ok),
                    onSelect: () => onSelectSource('all'),
                  })}
                </Group>
              </>
            )}

            {section === 'reminders' && (
              <>
                <SectionHead
                  title="Reminders"
                  desc={
                    reminders.length > 0
                      ? `${reminders.length} upcoming`
                      : 'Shows you asked to be reminded about'
                  }
                />
                {reminders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/[0.12] px-4 py-8 text-center">
                    <BellRing className="mx-auto mb-2 h-5 w-5 text-white/35" />
                    <p className="text-xs font-medium text-white/80">No reminders yet</p>
                    <p className="mt-1 text-[11px] text-white/45">
                      Open the TV guide and tap{' '}
                      <span className="font-medium text-white/70">Remind</span> on any show.
                    </p>
                  </div>
                ) : (
                  <Group>
                    {reminders.map((r) => (
                      <div key={r.id} className="flex items-center gap-3 px-3.5 py-3">
                        <span className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-white">{r.title}</p>
                          <p className="mt-0.5 truncate text-[11px] tabular-nums text-white/45">
                            {r.channelName} · {formatTimeIST(r.start)} ·{' '}
                            <span className="text-amber-200/90">{formatStartsIn(r.start, nowMs)}</span>
                          </p>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onWatchChannelId(r.channelId);
                            onClose();
                          }}
                          aria-label={`Watch ${r.channelName} now`}
                          title="Watch now"
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.08] text-white/85 transition-colors duration-150 hover:bg-white hover:text-[#080A0F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                        >
                          <Play className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteReminder(r.id)}
                          aria-label={`Remove reminder for ${r.title}`}
                          title="Remove"
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/45 transition-colors duration-150 hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </Group>
                )}
              </>
            )}

            {section === 'shortcuts' && (
              <>
                <SectionHead title="Shortcuts" desc="Keys that work while you watch" />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {SHORTCUTS.map((s) => (
                    <div
                      key={s.label}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5"
                    >
                      <span className="truncate text-xs text-white/75">{s.label}</span>
                      <span className="flex shrink-0 items-center gap-1">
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
        </div>

        {/* Footer hint bar — the TV-menu way of explaining the current screen */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/[0.08] px-4 py-2.5 text-[11px] text-white/40 sm:px-5">
          <span className="truncate">{HINTS[section]}</span>
          <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
            <Kbd>Esc</Kbd>
            <span>Close</span>
          </span>
        </div>
      </div>
    </div>
  );
};

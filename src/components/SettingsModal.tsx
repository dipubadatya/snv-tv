// import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
// import {
//   X,
//   Server,
//   RefreshCw,
//   Bell,
//   Trash2,
//   Keyboard,
//   Play,
//   Gauge,
//   Check,
//   Lock,
// } from 'lucide-react';
// import { EpgStatus, PlaylistSourceId, PlaylistSourceInfo, Reminder } from '../types';
// import { formatTimeIST, formatTokenCountdown } from '../utils/time';
// import { isPaidSource } from '../utils/accessCode';

// interface SettingsModalProps {
//   open: boolean;
//   onClose: () => void;
//   activeSourceId: PlaylistSourceId;
//   sources: PlaylistSourceInfo[];
//   accessUnlocked: boolean;
//   onUnlockWithCode: (code: string) => boolean;
//   onLockAccess: () => void;
//   onSelectSource: (sourceId: PlaylistSourceId) => void;
//   onRefreshPlaylist: () => void;
//   refreshing: boolean;
//   tokenExpiry: number | null;
//   totalChannels: number;
//   epgStatus: EpgStatus | null;
//   reminders: Reminder[];
//   onDeleteReminder: (id: string) => void;
//   onWatchChannelId: (channelId: string) => void;
//   nowMs: number;
// }

// type SectionId = 'status' | 'sources' | 'reminders' | 'shortcuts';

// const EXIT_MS = 220;

// const OK = '#7FC8A0';
// const BAD = '#E0A070';

// const FOCUS =
//   'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80';

// const SHORTCUTS: { keys: string[]; label: string }[] = [
//   { keys: ['OK'], label: 'Play or pause' },
//   { keys: ['M'], label: 'Mute sound' },
//   { keys: ['F'], label: 'Full screen' },
//   { keys: ['▲', '▼'], label: 'Previous or next channel' },
//   { keys: ['/'], label: 'Search channels' },
//   { keys: ['G'], label: 'Open TV guide' },
//   { keys: ['Back'], label: 'Close this window' },
// ];

// const HINTS: Record<SectionId, string> = {
//   status: 'Updates on its own while this window is open.',
//   sources: 'Pick where your channel list comes from.',
//   reminders: 'Shows you asked to be reminded about.',
//   shortcuts: 'Buttons that work while a channel is playing.',
// };

// function formatStartsIn(start: number, nowMs: number): string {
//   const diff = start - nowMs;
//   if (diff <= 0) return 'On now';
//   const mins = Math.floor(diff / 60000);
//   if (mins < 1) return 'Starts in under a minute';
//   if (mins < 60) return `Starts in ${mins} min`;
//   const hours = Math.floor(mins / 60);
//   const remMins = mins % 60;
//   if (hours < 24) return remMins ? `Starts in ${hours} hr ${remMins} min` : `Starts in ${hours} hr`;
//   const days = Math.floor(hours / 24);
//   return `Starts in ${days}d ${hours % 24}h`;
// }

// /* Transparent glass with a solid fallback when blur is unavailable or the
//    viewer asked the system to reduce transparency. Matches the drawer and rail. */
// const GlassStyles: React.FC = () => (
//   <style>{`
// @keyframes stvFade { from { opacity: 0 } to { opacity: 1 } }
// .stv-fade { animation: stvFade .18s ease-out both }

// .stv-panel { background: rgba(21, 24, 28, 0.97); }
// .stv-sunk { background: rgba(255, 255, 255, 0.025); }

// @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
//   .stv-panel {
//     background: rgba(21, 24, 28, 0.80);
//     backdrop-filter: blur(26px) saturate(120%);
//     -webkit-backdrop-filter: blur(26px) saturate(120%);
//   }
// }

// @media (prefers-reduced-transparency: reduce) {
//   .stv-panel {
//     background: rgba(21, 24, 28, 0.98) !important;
//     backdrop-filter: none !important;
//     -webkit-backdrop-filter: none !important;
//   }
// }

// @media (prefers-reduced-motion: reduce) {
//   .stv-fade { animation: none !important }
// }
// `}</style>
// );

// /* --- primitives --- */

// const Kbd: React.FC<{ children: React.ReactNode }> = ({ children }) => (
//   <kbd className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-md border border-white/[0.14] bg-white/[0.07] px-2 font-sans text-[12px] font-medium text-white/85">
//     {children}
//   </kbd>
// );

// const List: React.FC<{ children: React.ReactNode; role?: React.AriaRole; label?: string }> = ({
//   children,
//   role,
//   label,
// }) => (
//   <div
//     role={role}
//     aria-label={label}
//     className="stv-sunk divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08]"
//   >
//     {children}
//   </div>
// );

// const GroupTitle: React.FC<{ title: string; desc: string }> = ({ title, desc }) => (
//   <div className="mb-3">
//     <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-white sm:text-[19px]">
//       {title}
//     </h3>
//     <p className="mt-0.5 text-[13px] leading-snug text-white/52">{desc}</p>
//   </div>
// );

// const Row: React.FC<{
//   label: string;
//   sub?: string;
//   value?: React.ReactNode;
// }> = ({ label, sub, value }) => (
//   <div className="flex min-h-[56px] items-center gap-4 px-4 py-3">
//     <div className="min-w-0 flex-1">
//       <p className="truncate text-[15px] font-medium text-white/90">{label}</p>
//       {sub && <p className="mt-0.5 truncate text-[13px] text-white/48">{sub}</p>}
//     </div>
//     {value && (
//       <div className="shrink-0 text-[15px] font-medium tabular-nums text-white/72">{value}</div>
//     )}
//   </div>
// );

// const Dot: React.FC<{ ok: boolean }> = ({ ok }) => (
//   <span
//     aria-hidden="true"
//     className="inline-block h-[7px] w-[7px] shrink-0 rounded-full align-middle"
//     style={{ background: ok ? OK : BAD }}
//   />
// );

// /* --- component --- */

// export const SettingsModal: React.FC<SettingsModalProps> = ({
//   open,
//   onClose,
//   activeSourceId,
//   sources,
//   accessUnlocked,
//   onUnlockWithCode,
//   onLockAccess,
//   onSelectSource,
//   onRefreshPlaylist,
//   refreshing,
//   tokenExpiry,
//   totalChannels,
//   epgStatus,
//   reminders,
//   onDeleteReminder,
//   onWatchChannelId,
//   nowMs,
// }) => {
//   const [rendered, setRendered] = useState(open);
//   const [entered, setEntered] = useState(false);
//   const [section, setSection] = useState<SectionId>('status');
//   const [accessInput, setAccessInput] = useState('');
//   const [accessError, setAccessError] = useState(false);
//   const panelRef = useRef<HTMLDivElement>(null);
//   const paneRef = useRef<HTMLDivElement>(null);
//   const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
//   const exitTimer = useRef<number | null>(null);

//   const sections = useMemo(
//     () => [
//       { id: 'status' as SectionId, label: 'Status', icon: <Gauge className="h-[17px] w-[17px]" /> },
//       { id: 'sources' as SectionId, label: 'Channel source', icon: <Server className="h-[17px] w-[17px]" /> },
//       { id: 'reminders' as SectionId, label: 'Reminders', icon: <Bell className="h-[17px] w-[17px]" /> },
//       { id: 'shortcuts' as SectionId, label: 'Shortcuts', icon: <Keyboard className="h-[17px] w-[17px]" /> },
//     ],
//     [],
//   );

//   useEffect(() => {
//     if (open) {
//       setAccessInput('');
//       setAccessError(false);
//       if (exitTimer.current !== null) {
//         window.clearTimeout(exitTimer.current);
//         exitTimer.current = null;
//       }
//       setRendered(true);
//       return undefined;
//     }
//     if (!rendered) return undefined;
//     setEntered(false);
//     exitTimer.current = window.setTimeout(() => {
//       setRendered(false);
//       exitTimer.current = null;
//     }, EXIT_MS);
//     return () => {
//       if (exitTimer.current !== null) {
//         window.clearTimeout(exitTimer.current);
//         exitTimer.current = null;
//       }
//     };
//   }, [open, rendered]);

//   useEffect(() => {
//     if (!rendered || !open || entered) return undefined;
//     const el = panelRef.current;
//     if (el) void el.offsetWidth;
//     const id = requestAnimationFrame(() => setEntered(true));
//     return () => cancelAnimationFrame(id);
//   }, [rendered, open, entered]);

//   useEffect(() => {
//     if (!rendered) return undefined;
//     const previous = document.activeElement as HTMLElement | null;
//     const t = window.setTimeout(() => tabRefs.current[0]?.focus({ preventScroll: true }), 50);
//     const prevOverflow = document.body.style.overflow;
//     document.body.style.overflow = 'hidden';
//     return () => {
//       window.clearTimeout(t);
//       document.body.style.overflow = prevOverflow;
//       previous?.focus?.({ preventScroll: true });
//     };
//   }, [rendered]);

//   useEffect(() => {
//     if (!open) return undefined;
//     const onBack = (e: Event) => {
//       e.preventDefault();
//       onClose();
//     };
//     window.addEventListener('snv-tv-back', onBack);
//     return () => window.removeEventListener('snv-tv-back', onBack);
//   }, [open, onClose]);

//   /* D-pad / arrow keys across the tab list */
//   const onTabKeyDown = useCallback(
//     (e: React.KeyboardEvent, index: number) => {
//       if (e.defaultPrevented) return;
//       const last = sections.length - 1;
//       const move = (next: number) => {
//         tabRefs.current[next]?.focus();
//         setSection(sections[next].id);
//       };
//       if (e.key === 'ArrowRight') {
//         const first = paneRef.current?.querySelector<HTMLElement>('button:not([disabled])');
//         if (first) {
//           e.preventDefault();
//           first.focus();
//         }
//         return;
//       }
//       if (e.key === 'ArrowDown') {
//         e.preventDefault();
//         move(index === last ? 0 : index + 1);
//       }
//       if (e.key === 'ArrowUp') {
//         e.preventDefault();
//         move(index === 0 ? last : index - 1);
//       }
//     },
//     [sections],
//   );

//   if (!rendered) return null;

//   const workingSources = sources.filter((s) => s.ok).length;
//   const allOk = sources.length > 0 && workingSources === sources.length;
//   const shows = epgStatus?.totalProgrammes?.toLocaleString() ?? '0';
//   const epgChannels = epgStatus?.totalChannelsWithEpg ?? 0;

//   const renderSourceRow = (opts: {
//     key: string;
//     selected: boolean;
//     name: string;
//     sub: string;
//     ok: boolean;
//     locked?: boolean;
//     onSelect: () => void;
//   }) => {
//     const { key, selected, name, sub, ok, locked = false, onSelect } = opts;
//     return (
//       <button
//         key={key}
//         type="button"
//         role="radio"
//         aria-checked={selected}
//         onClick={onSelect}
//         className={`flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition-colors duration-150 ${
//           selected
//             ? 'bg-white/[0.07]'
//             : locked
//               ? 'opacity-60 hover:bg-white/[0.035] hover:opacity-85'
//               : 'hover:bg-white/[0.045]'
//         } ${FOCUS}`}
//       >
//         <div className="min-w-0 flex-1">
//           <p className="truncate text-[15px] font-medium text-white/90">{name}</p>
//           <p className="mt-1 flex items-center gap-2 truncate text-[13px] text-white/48">
//             {locked ? <Lock className="h-3 w-3 shrink-0 text-white/50" /> : <Dot ok={ok} />}
//             <span className="truncate">{sub}</span>
//           </p>
//         </div>
//         <span className="flex h-6 w-6 shrink-0 items-center justify-center">
//           {locked ? (
//             <Lock className="h-4 w-4 text-white/45" />
//           ) : (
//             selected && <Check className="h-[18px] w-[18px] text-white" strokeWidth={2.5} />
//           )}
//         </span>
//       </button>
//     );
//   };

//   return (
//     <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
//       <GlassStyles />

//       {/* Scrim */}
//       <div
//         aria-hidden="true"
//         onClick={onClose}
//         className={`absolute inset-0 bg-black/55 backdrop-blur-[1.5px] motion-safe:transition-opacity motion-safe:duration-200 ${entered ? 'opacity-100' : 'opacity-0'
//           }`}
//       />

//       {/* Sheet on phones, dialog on everything bigger */}
//       <div
//         ref={panelRef}
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby="settings-title"
//         data-nav-trap="true"
//         tabIndex={-1}
//         className={`stv-panel relative flex max-h-[90dvh] w-full max-w-[860px] flex-col overflow-hidden rounded-t-3xl border border-white/[0.12] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.92)] outline-none motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-out sm:max-h-[86dvh] sm:rounded-3xl ${entered
//           ? 'translate-y-0 opacity-100 sm:scale-100'
//           : 'translate-y-6 opacity-0 sm:translate-y-0 sm:scale-[0.99]'
//           }`}
//       >
//         {/* Top glass edge */}
//         <span
//           aria-hidden="true"
//           className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/20"
//         />

//         {/* Header */}
//         <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-3.5 sm:px-6 sm:py-4">
//           <h2
//             id="settings-title"
//             className="text-[18px] font-semibold tracking-[-0.01em] text-white sm:text-[20px]"
//           >
//             Settings
//           </h2>
//           <button
//             type="button"
//             onClick={onClose}
//             aria-label="Close settings"
//             className={`-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.07] text-white/70 transition-colors duration-150 hover:bg-white/[0.14] hover:text-white ${FOCUS}`}
//           >
//             <X className="h-[18px] w-[18px]" />
//           </button>
//         </div>

//         <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
//           {/* Tabs: a scrollable strip on phones, a list on larger screens */}
//           <nav
//             role="tablist"
//             aria-label="Settings sections"
//             className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-white/[0.07] px-3 py-2 sm:w-[216px] sm:flex-col sm:gap-0.5 sm:overflow-visible sm:border-b-0 sm:border-r sm:px-3 sm:py-3"
//           >
//             {sections.map((s, i) => {
//               const active = section === s.id;
//               return (
//                 <button
//                   key={s.id}
//                   ref={(el) => {
//                     tabRefs.current[i] = el;
//                   }}
//                   type="button"
//                   role="tab"
//                   aria-selected={active}
//                   onClick={() => setSection(s.id)}
//                   onKeyDown={(e) => onTabKeyDown(e, i)}
//                   className={`relative flex h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-[14px] transition-colors duration-150 sm:h-12 sm:w-full sm:text-[15px] ${FOCUS} ${active
//                     ? 'bg-white/[0.10] font-semibold text-white'
//                     : 'font-medium text-white/55 hover:bg-white/[0.05] hover:text-white/85'
//                     }`}
//                 >
//                   {active && (
//                     <span
//                       aria-hidden="true"
//                       className="absolute left-0 top-1/2 hidden h-5 w-[3px] -translate-y-1/2 rounded-r bg-white sm:block"
//                     />
//                   )}
//                   <span className={active ? 'text-white' : 'text-white/45'}>{s.icon}</span>
//                   <span className="whitespace-nowrap">{s.label}</span>
//                   {s.id === 'reminders' && reminders.length > 0 && (
//                     <span className="ml-auto rounded-full bg-white/10 px-1.5 text-[12px] font-medium tabular-nums text-white/70">
//                       {reminders.length}
//                     </span>
//                   )}
//                 </button>
//               );
//             })}
//           </nav>

//           {/* Panel body */}
//           <div className="flex min-h-0 flex-1 flex-col">
//             <div
//               ref={paneRef}
//               role="tabpanel"
//               key={section}
//               className="stv-fade min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
//             >
//               {section === 'status' && (
//                 <>
//                   <GroupTitle title="Status" desc="How your player is doing right now." />
//                   <List>
//                     <Row
//                       label="Channels loaded"
//                       sub="From the source you are using"
//                       value={totalChannels.toLocaleString()}
//                     />
//                     <Row
//                       label="TV guide"
//                       sub={`${epgChannels} channels have programme info`}
//                       value={`${shows} shows`}
//                     />
//                     <Row
//                       label="Login expires in"
//                       sub="Renews by itself, nothing to do"
//                       value={formatTokenCountdown(tokenExpiry, nowMs)}
//                     />
//                     <Row
//                       label="Sources working"
//                       sub={allOk ? 'All sources are reachable' : 'One or more sources are down'}
//                       value={
//                         <span className="flex items-center gap-2">
//                           <Dot ok={allOk} />
//                           {workingSources} of {sources.length}
//                         </span>
//                       }
//                     />
//                   </List>
//                 </>
//               )}

//               {section === 'sources' && (
//                 <>
//                   <GroupTitle
//                     title="Channel source"
//                     desc="Choose which server your channel list loads from."
//                   />
//                   <List role="radiogroup" label="Channel sources">
//                     {sources.map((src) => {
//                       const locked = !accessUnlocked && isPaidSource(src.id);
//                       return renderSourceRow({
//                         key: src.id,
//                         selected: activeSourceId === src.id,
//                         name: `${src.name} · ${src.label}`,
//                         ok: src.ok,
//                         locked,
//                         sub: locked
//                           ? src.subtitle || 'Access code required'
//                           : src.ok
//                             ? src.count > 0
//                               ? `Working · ${src.count.toLocaleString()} channels`
//                               : src.subtitle || 'Working · ready to play'
//                             : src.error || 'Not reachable right now',
//                         onSelect: () => onSelectSource(src.id as PlaylistSourceId),
//                       });
//                     })}
//                     {accessUnlocked &&
//                       renderSourceRow({
//                         key: 'all',
//                         selected: activeSourceId === 'all',
//                         name: 'All sources together',
//                         ok: sources.some((s) => s.ok),
//                         sub: 'Every working server in one channel list',
//                         onSelect: () => onSelectSource('all'),
//                       })}
//                   </List>
//                   <p className="mt-3 px-1 text-[13px] leading-relaxed text-white/42">
//                     Switching a source reloads your channels. Your reminders stay saved.
//                   </p>

//                   <div className="mt-6">
//                     <GroupTitle
//                       title="Access Code"
//                       desc={
//                         accessUnlocked
//                           ? 'Server 1, 2 & 3 are unlocked on this device.'
//                           : 'Enter access code to watch Server 1, 2 & 3.'
//                       }
//                     />
//                     {accessUnlocked ? (
//                       <div className="stv-sunk flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-white/[0.08] px-4 py-3">
//                         <div className="flex min-w-0 items-center gap-2.5">
//                           <Dot ok />
//                           <span className="truncate text-[14px] font-medium text-white/90">
//                             All servers active
//                           </span>
//                         </div>
//                         <button
//                           type="button"
//                           onClick={onLockAccess}
//                           className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.06] px-3.5 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/[0.12] hover:text-white ${FOCUS}`}
//                         >
//                           <Lock className="h-3.5 w-3.5 text-white/70" />
//                           <span>Lock</span>
//                         </button>
//                       </div>
//                     ) : (
//                       <form
//                         onSubmit={(e) => {
//                           e.preventDefault();
//                           const ok = onUnlockWithCode(accessInput);
//                           if (ok) {
//                             setAccessInput('');
//                             setAccessError(false);
//                           } else {
//                             setAccessError(true);
//                           }
//                         }}
//                         className="stv-sunk rounded-2xl border border-white/[0.08] p-3.5"
//                       >
//                         <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
//                           <input
//                             type="password"
//                             value={accessInput}
//                             onChange={(e) => {
//                               setAccessInput(e.target.value);
//                               if (accessError) setAccessError(false);
//                             }}
//                             placeholder="Enter access code"
//                             autoComplete="off"
//                             aria-label="Enter access code"
//                             className={`h-10 min-w-0 flex-1 rounded-xl border bg-white/[0.04] px-3.5 text-[14px] text-white outline-none placeholder:text-white/35 transition-colors ${
//                               accessError
//                                 ? 'border-[#E0A070]/80 focus:border-[#E0A070]'
//                                 : 'border-white/[0.12] focus:border-white/45'
//                             }`}
//                           />
//                           <button
//                             type="submit"
//                             className={`flex h-10 shrink-0 items-center justify-center rounded-xl bg-white px-4 text-[13.5px] font-semibold text-[#1D2025] transition-opacity hover:opacity-90 active:opacity-80 ${FOCUS}`}
//                           >
//                             Unlock
//                           </button>
//                         </div>
//                         {accessError && (
//                           <p role="alert" className="mt-2 text-[12px] font-medium text-[#E0A070]">
//                             Incorrect code
//                           </p>
//                         )}
//                       </form>
//                     )}
//                   </div>
//                 </>
//               )}

//               {section === 'reminders' && (
//                 <>
//                   <GroupTitle
//                     title="Reminders"
//                     desc={
//                       reminders.length > 0
//                         ? 'Shows you will be alerted about before they start.'
//                         : 'You have not set any reminders yet.'
//                     }
//                   />
//                   {reminders.length === 0 ? (
//                     <div className="stv-sunk rounded-2xl border border-white/[0.08] px-5 py-10 text-center">
//                       <Bell className="mx-auto mb-3 h-6 w-6 text-white/30" />
//                       <p className="text-[15px] font-medium text-white/85">Nothing scheduled</p>
//                       <p className="mx-auto mt-1.5 max-w-[300px] text-[13px] leading-relaxed text-white/48">
//                         Open the TV guide, pick a show that has not started, and tap Remind me.
//                       </p>
//                     </div>
//                   ) : (
//                     <List>
//                       {reminders.map((r) => (
//                         <div key={r.id} className="flex min-h-[64px] items-center gap-3 px-4 py-3">
//                           <div className="min-w-0 flex-1">
//                             <p className="truncate text-[15px] font-medium text-white/90">
//                               {r.title}
//                             </p>
//                             <p className="mt-0.5 truncate text-[13px] text-white/48">
//                               {r.channelName} · {formatTimeIST(r.start)} ·{' '}
//                               {formatStartsIn(r.start, nowMs)}
//                             </p>
//                           </div>
//                           <button
//                             type="button"
//                             onClick={() => {
//                               onWatchChannelId(r.channelId);
//                               onClose();
//                             }}
//                             aria-label={`Watch ${r.channelName} now`}
//                             title="Watch this channel"
//                             className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.14] text-white/85 transition-colors duration-150 hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
//                           >
//                             <Play className="ml-0.5 h-[15px] w-[15px] fill-current" />
//                           </button>
//                           <button
//                             type="button"
//                             onClick={() => onDeleteReminder(r.id)}
//                             aria-label={`Remove reminder for ${r.title}`}
//                             title="Remove reminder"
//                             className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/40 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
//                           >
//                             <Trash2 className="h-[16px] w-[16px]" />
//                           </button>
//                         </div>
//                       ))}
//                     </List>
//                   )}
//                 </>
//               )}

//               {section === 'shortcuts' && (
//                 <>
//                   <GroupTitle title="Shortcuts" desc="Keys that work while a channel is playing." />
//                   <List>
//                     {SHORTCUTS.map((s) => (
//                       <div
//                         key={s.label}
//                         className="flex min-h-[52px] items-center justify-between gap-4 px-4 py-2.5"
//                       >
//                         <span className="truncate text-[15px] font-medium text-white/85">
//                           {s.label}
//                         </span>
//                         <span className="flex shrink-0 items-center gap-1.5">
//                           {s.keys.map((k) => (
//                             <Kbd key={k}>{k}</Kbd>
//                           ))}
//                         </span>
//                       </div>
//                     ))}
//                   </List>
//                 </>
//               )}
//             </div>

//             {/* Persistent action bar */}
//             <div
//               className="flex shrink-0 items-center gap-4 border-t border-white/[0.07] bg-black/[0.10] px-4 py-3 sm:px-6"
//               style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
//             >
//               <p className="hidden min-w-0 flex-1 truncate text-[13px] text-white/42 sm:block">
//                 {HINTS[section]}
//               </p>

//               <button
//                 type="button"
//                 onClick={onRefreshPlaylist}
//                 disabled={refreshing}
//                 className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-[14px] font-semibold text-[#1D2025] transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${FOCUS}`}
//               >
//                 <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
//                 <span>{refreshing ? 'Refreshing…' : 'Refresh channels & guide'}</span>
//               </button>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  X,
  Server,
  RefreshCw,
  Bell,
  Trash2,
  Keyboard,
  Play,
  Gauge,
  Check,
  Lock,
  ShieldAlert,
  Mail,
} from "lucide-react";
import {
  EpgStatus,
  PlaylistSourceId,
  PlaylistSourceInfo,
  Reminder,
} from "../types";
import { formatTimeIST, formatTokenCountdown } from "../utils/time";
import { isPaidSource } from "../utils/accessCode";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  activeSourceId: PlaylistSourceId;
  sources: PlaylistSourceInfo[];
  accessUnlocked: boolean;
  onUnlockWithCode: (code: string) => boolean;
  onLockAccess: () => void;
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

type SectionId =
  | "status"
  | "sources"
  | "reminders"
  | "shortcuts"
  | "disclaimer";

const EXIT_MS = 220;

const OK = "#7FC8A0";
const BAD = "#E0A070";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80";

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ["OK"], label: "Play or pause" },
  { keys: ["M"], label: "Mute sound" },
  { keys: ["F"], label: "Full screen" },
  { keys: ["▲", "▼"], label: "Previous or next channel" },
  { keys: ["/"], label: "Search channels" },
  { keys: ["G"], label: "Open TV guide" },
  { keys: ["Back"], label: "Close this window" },
];

const HINTS: Record<SectionId, string> = {
  status: "Updates on its own while this window is open.",
  sources: "Pick where your channel list comes from.",
  reminders: "Shows you asked to be reminded about.",
  shortcuts: "Buttons that work while a channel is playing.",
  disclaimer: "Content source and DMCA policy notice.",
};

function formatStartsIn(start: number, nowMs: number): string {
  const diff = start - nowMs;
  if (diff <= 0) return "On now";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Starts in under a minute";
  if (mins < 60) return `Starts in ${mins} min`;
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  if (hours < 24)
    return remMins
      ? `Starts in ${hours} hr ${remMins} min`
      : `Starts in ${hours} hr`;
  const days = Math.floor(hours / 24);
  return `Starts in ${days}d ${hours % 24}h`;
}

/* Transparent glass with a solid fallback when blur is unavailable or the
   viewer asked the system to reduce transparency. Matches the drawer and rail. */
const GlassStyles: React.FC = () => (
  <style>{`
@keyframes stvFade { from { opacity: 0 } to { opacity: 1 } }
.stv-fade { animation: stvFade .18s ease-out both }

.stv-panel { background: rgba(21, 24, 28, 0.97); }
.stv-sunk { background: rgba(255, 255, 255, 0.025); }

@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .stv-panel {
    background: rgba(21, 24, 28, 0.80);
    backdrop-filter: blur(26px) saturate(120%);
    -webkit-backdrop-filter: blur(26px) saturate(120%);
  }
}

@media (prefers-reduced-transparency: reduce) {
  .stv-panel {
    background: rgba(21, 24, 28, 0.98) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stv-fade { animation: none !important }
}
`}</style>
);

/* --- primitives --- */

const Kbd: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-md border border-white/[0.14] bg-white/[0.07] px-2 font-sans text-[12px] font-medium text-white/85">
    {children}
  </kbd>
);

const List: React.FC<{
  children: React.ReactNode;
  role?: React.AriaRole;
  label?: string;
}> = ({ children, role, label }) => (
  <div
    role={role}
    aria-label={label}
    className="stv-sunk divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08]"
  >
    {children}
  </div>
);

const GroupTitle: React.FC<{ title: string; desc: string }> = ({
  title,
  desc,
}) => (
  <div className="mb-3">
    <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-white sm:text-[19px]">
      {title}
    </h3>
    <p className="mt-0.5 text-[13px] leading-snug text-white/52">{desc}</p>
  </div>
);

const Row: React.FC<{
  label: string;
  sub?: string;
  value?: React.ReactNode;
}> = ({ label, sub, value }) => (
  <div className="flex min-h-[56px] items-center gap-4 px-4 py-3">
    <div className="min-w-0 flex-1">
      <p className="truncate text-[15px] font-medium text-white/90">{label}</p>
      {sub && (
        <p className="mt-0.5 truncate text-[13px] text-white/48">{sub}</p>
      )}
    </div>
    {value && (
      <div className="shrink-0 text-[15px] font-medium tabular-nums text-white/72">
        {value}
      </div>
    )}
  </div>
);

const Dot: React.FC<{ ok: boolean }> = ({ ok }) => (
  <span
    aria-hidden="true"
    className="inline-block h-[7px] w-[7px] shrink-0 rounded-full align-middle"
    style={{ background: ok ? OK : BAD }}
  />
);

/* --- component --- */

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  activeSourceId,
  sources,
  accessUnlocked,
  onUnlockWithCode,
  onLockAccess,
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
  const [section, setSection] = useState<SectionId>("status");
  const [accessInput, setAccessInput] = useState("");
  const [accessError, setAccessError] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const exitTimer = useRef<number | null>(null);

  const sections = useMemo(
    () => [
      {
        id: "status" as SectionId,
        label: "Status",
        icon: <Gauge className="h-[17px] w-[17px]" />,
      },
      {
        id: "sources" as SectionId,
        label: "Channel source",
        icon: <Server className="h-[17px] w-[17px]" />,
      },
      {
        id: "reminders" as SectionId,
        label: "Reminders",
        icon: <Bell className="h-[17px] w-[17px]" />,
      },
      {
        id: "shortcuts" as SectionId,
        label: "Shortcuts",
        icon: <Keyboard className="h-[17px] w-[17px]" />,
      },
      {
        id: "disclaimer" as SectionId,
        label: "Disclaimer",
        icon: <ShieldAlert className="h-[17px] w-[17px]" />,
      },
    ],
    [],
  );

  useEffect(() => {
    if (open) {
      setAccessInput("");
      setAccessError(false);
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
    const t = window.setTimeout(
      () => tabRefs.current[0]?.focus({ preventScroll: true }),
      50,
    );
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [rendered]);

  useEffect(() => {
    if (!open) return undefined;
    const onBack = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener("snv-tv-back", onBack);
    return () => window.removeEventListener("snv-tv-back", onBack);
  }, [open, onClose]);

  /* D-pad / arrow keys across the tab list */
  const onTabKeyDown = useCallback(
    (e: React.KeyboardEvent, index: number) => {
      if (e.defaultPrevented) return;
      const last = sections.length - 1;
      const move = (next: number) => {
        tabRefs.current[next]?.focus();
        setSection(sections[next].id);
      };
      if (e.key === "ArrowRight") {
        const first = paneRef.current?.querySelector<HTMLElement>(
          "button:not([disabled]), a[href]",
        );
        if (first) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        move(index === last ? 0 : index + 1);
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        move(index === 0 ? last : index - 1);
      }
    },
    [sections],
  );

  if (!rendered) return null;

  const workingSources = sources.filter((s) => s.ok).length;
  const allOk = sources.length > 0 && workingSources === sources.length;
  const shows = epgStatus?.totalProgrammes?.toLocaleString() ?? "0";
  const epgChannels = epgStatus?.totalChannelsWithEpg ?? 0;

  const renderSourceRow = (opts: {
    key: string;
    selected: boolean;
    name: string;
    sub: string;
    ok: boolean;
    locked?: boolean;
    onSelect: () => void;
  }) => {
    const { key, selected, name, sub, ok, locked = false, onSelect } = opts;
    return (
      <button
        key={key}
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        className={`flex min-h-[64px] w-full items-center gap-4 px-4 py-3 text-left transition-colors duration-150 ${
          selected
            ? "bg-white/[0.07]"
            : locked
              ? "opacity-60 hover:bg-white/[0.035] hover:opacity-85"
              : "hover:bg-white/[0.045]"
        } ${FOCUS}`}
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-medium text-white/90">
            {name}
          </p>
          <p className="mt-1 flex items-center gap-2 truncate text-[13px] text-white/48">
            {locked ? (
              <Lock className="h-3 w-3 shrink-0 text-white/50" />
            ) : (
              <Dot ok={ok} />
            )}
            <span className="truncate">{sub}</span>
          </p>
        </div>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center">
          {locked ? (
            <Lock className="h-4 w-4 text-white/45" />
          ) : (
            selected && (
              <Check
                className="h-[18px] w-[18px] text-white"
                strokeWidth={2.5}
              />
            )
          )}
        </span>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <GlassStyles />

      {/* Scrim */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`absolute inset-0 bg-black/55 backdrop-blur-[1.5px] motion-safe:transition-opacity motion-safe:duration-200 ${
          entered ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Sheet on phones, dialog on everything bigger */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        data-nav-trap="true"
        tabIndex={-1}
        className={`stv-panel relative flex max-h-[90dvh] w-full max-w-[860px] flex-col overflow-hidden rounded-t-3xl border border-white/[0.12] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.92)] outline-none motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-out sm:max-h-[86dvh] sm:rounded-3xl ${
          entered
            ? "translate-y-0 opacity-100 sm:scale-100"
            : "translate-y-6 opacity-0 sm:translate-y-0 sm:scale-[0.99]"
        }`}
      >
        {/* Top glass edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/20"
        />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-3.5 sm:px-6 sm:py-4">
          <h2
            id="settings-title"
            className="text-[18px] font-semibold tracking-[-0.01em] text-white sm:text-[20px]"
          >
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className={`-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.07] text-white/70 transition-colors duration-150 hover:bg-white/[0.14] hover:text-white ${FOCUS}`}
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          {/* Tabs: a scrollable strip on phones, a list on larger screens */}
          <nav
            role="tablist"
            aria-label="Settings sections"
            className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-white/[0.07] px-3 py-2 sm:w-[216px] sm:flex-col sm:gap-0.5 sm:overflow-visible sm:border-b-0 sm:border-r sm:px-3 sm:py-3"
          >
            {sections.map((s, i) => {
              const active = section === s.id;
              return (
                <button
                  key={s.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSection(s.id)}
                  onKeyDown={(e) => onTabKeyDown(e, i)}
                  className={`relative flex h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-[14px] transition-colors duration-150 sm:h-12 sm:w-full sm:text-[15px] ${FOCUS} ${
                    active
                      ? "bg-white/[0.10] font-semibold text-white"
                      : "font-medium text-white/55 hover:bg-white/[0.05] hover:text-white/85"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 hidden h-5 w-[3px] -translate-y-1/2 rounded-r bg-white sm:block"
                    />
                  )}
                  <span className={active ? "text-white" : "text-white/45"}>
                    {s.icon}
                  </span>
                  <span className="whitespace-nowrap">{s.label}</span>
                  {s.id === "reminders" && reminders.length > 0 && (
                    <span className="ml-auto rounded-full bg-white/10 px-1.5 text-[12px] font-medium tabular-nums text-white/70">
                      {reminders.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Panel body */}
          <div className="flex min-h-0 flex-1 flex-col">
            <div
              ref={paneRef}
              role="tabpanel"
              key={section}
              className="stv-fade min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {section === "status" && (
                <>
                  <GroupTitle
                    title="Status"
                    desc="How your player is doing right now."
                  />
                  <List>
                    <Row
                      label="Channels loaded"
                      sub="From the source you are using"
                      value={totalChannels.toLocaleString()}
                    />
                    <Row
                      label="TV guide"
                      sub={`${epgChannels} channels have programme info`}
                      value={`${shows} shows`}
                    />
                    <Row
                      label="Login expires in"
                      sub="Renews by itself, nothing to do"
                      value={formatTokenCountdown(tokenExpiry, nowMs)}
                    />
                    <Row
                      label="Sources working"
                      sub={
                        allOk
                          ? "All sources are reachable"
                          : "One or more sources are down"
                      }
                      value={
                        <span className="flex items-center gap-2">
                          <Dot ok={allOk} />
                          {workingSources} of {sources.length}
                        </span>
                      }
                    />
                  </List>
                </>
              )}

              {section === "sources" && (
                <>
                  <GroupTitle
                    title="Channel source"
                    desc="Choose which server your channel list loads from."
                  />
                  <List role="radiogroup" label="Channel sources">
                    {sources.map((src) => {
                      const locked = !accessUnlocked && isPaidSource(src.id);
                      return renderSourceRow({
                        key: src.id,
                        selected: activeSourceId === src.id,
                        name: `${src.name} · ${src.label}`,
                        ok: src.ok,
                        locked,
                        sub: locked
                          ? src.subtitle || "Access code required"
                          : src.ok
                            ? src.count > 0
                              ? `Working · ${src.count.toLocaleString()} channels`
                              : src.subtitle || "Working · ready to play"
                            : src.error || "Not reachable right now",
                        onSelect: () =>
                          onSelectSource(src.id as PlaylistSourceId),
                      });
                    })}
                    {accessUnlocked &&
                      renderSourceRow({
                        key: "all",
                        selected: activeSourceId === "all",
                        name: "All sources together",
                        ok: sources.some((s) => s.ok),
                        sub: "Every working server in one channel list",
                        onSelect: () => onSelectSource("all"),
                      })}
                  </List>
                  <p className="mt-3 px-1 text-[13px] leading-relaxed text-white/42">
                    Switching a source reloads your channels. Your reminders
                    stay saved.
                  </p>

                  <div className="mt-6">
                    <GroupTitle
                      title="Access Code"
                      desc={
                        accessUnlocked
                          ? "Server 1, 2 & 3 are unlocked on this device."
                          : "Enter access code to watch Server 1, 2 & 3."
                      }
                    />
                    {accessUnlocked ? (
                      <div className="stv-sunk flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border border-white/[0.08] px-4 py-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Dot ok />
                          <span className="truncate text-[14px] font-medium text-white/90">
                            All servers active
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={onLockAccess}
                          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.06] px-3.5 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/[0.12] hover:text-white ${FOCUS}`}
                        >
                          <Lock className="h-3.5 w-3.5 text-white/70" />
                          <span>Lock</span>
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const ok = onUnlockWithCode(accessInput);
                          if (ok) {
                            setAccessInput("");
                            setAccessError(false);
                          } else {
                            setAccessError(true);
                          }
                        }}
                        className="stv-sunk rounded-2xl border border-white/[0.08] p-3.5"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="password"
                            value={accessInput}
                            onChange={(e) => {
                              setAccessInput(e.target.value);
                              if (accessError) setAccessError(false);
                            }}
                            placeholder="Enter access code"
                            autoComplete="off"
                            aria-label="Enter access code"
                            className={`h-10 min-w-0 flex-1 rounded-xl border bg-white/[0.04] px-3.5 text-[14px] text-white outline-none placeholder:text-white/35 transition-colors ${
                              accessError
                                ? "border-[#E0A070]/80 focus:border-[#E0A070]"
                                : "border-white/[0.12] focus:border-white/45"
                            }`}
                          />
                          <button
                            type="submit"
                            className={`flex h-10 shrink-0 items-center justify-center rounded-xl bg-white px-4 text-[13.5px] font-semibold text-[#1D2025] transition-opacity hover:opacity-90 active:opacity-80 ${FOCUS}`}
                          >
                            Unlock
                          </button>
                        </div>
                        {accessError && (
                          <p
                            role="alert"
                            className="mt-2 text-[12px] font-medium text-[#E0A070]"
                          >
                            Incorrect code
                          </p>
                        )}
                      </form>
                    )}
                  </div>
                </>
              )}

              {section === "reminders" && (
                <>
                  <GroupTitle
                    title="Reminders"
                    desc={
                      reminders.length > 0
                        ? "Shows you will be alerted about before they start."
                        : "You have not set any reminders yet."
                    }
                  />
                  {reminders.length === 0 ? (
                    <div className="stv-sunk rounded-2xl border border-white/[0.08] px-5 py-10 text-center">
                      <Bell className="mx-auto mb-3 h-6 w-6 text-white/30" />
                      <p className="text-[15px] font-medium text-white/85">
                        Nothing scheduled
                      </p>
                      <p className="mx-auto mt-1.5 max-w-[300px] text-[13px] leading-relaxed text-white/48">
                        Open the TV guide, pick a show that has not started, and
                        tap Remind me.
                      </p>
                    </div>
                  ) : (
                    <List>
                      {reminders.map((r) => (
                        <div
                          key={r.id}
                          className="flex min-h-[64px] items-center gap-3 px-4 py-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[15px] font-medium text-white/90">
                              {r.title}
                            </p>
                            <p className="mt-0.5 truncate text-[13px] text-white/48">
                              {r.channelName} · {formatTimeIST(r.start)} ·{" "}
                              {formatStartsIn(r.start, nowMs)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onWatchChannelId(r.channelId);
                              onClose();
                            }}
                            aria-label={`Watch ${r.channelName} now`}
                            title="Watch this channel"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.14] text-white/85 transition-colors duration-150 hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
                          >
                            <Play className="ml-0.5 h-[15px] w-[15px] fill-current" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteReminder(r.id)}
                            aria-label={`Remove reminder for ${r.title}`}
                            title="Remove reminder"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/40 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
                          >
                            <Trash2 className="h-[16px] w-[16px]" />
                          </button>
                        </div>
                      ))}
                    </List>
                  )}
                </>
              )}

              {section === "shortcuts" && (
                <>
                  <GroupTitle
                    title="Shortcuts"
                    desc="Keys that work while a channel is playing."
                  />
                  <List>
                    {SHORTCUTS.map((s) => (
                      <div
                        key={s.label}
                        className="flex min-h-[52px] items-center justify-between gap-4 px-4 py-2.5"
                      >
                        <span className="truncate text-[15px] font-medium text-white/85">
                          {s.label}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          {s.keys.map((k) => (
                            <Kbd key={k}>{k}</Kbd>
                          ))}
                        </span>
                      </div>
                    ))}
                  </List>
                </>
              )}

              {section === "disclaimer" && (
                <>
                  <GroupTitle
                    title="Disclaimer & DMCA Policy"
                    desc="Information about stream sources and copyright inquiries."
                  />
                  <div className="stv-sunk rounded-2xl border border-white/[0.08] p-4 sm:p-5">
                    <p className="text-[14.5px] leading-relaxed text-white/82">
                      SNV-TV is an open-source media player. We do not host or
                      stream any media files. All streams are fetched from
                      publicly available internet sources (like{" "}
                      <a
                        href="https://github.com/iptv-org/iptv"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline font-medium text-white underline decoration-white/35 underline-offset-4 transition-colors duration-150 hover:decoration-white ${FOCUS} rounded`}
                      >
                        iptv-org on GitHub
                      </a>
                      ). If you are a copyright owner and want a channel
                      removed, contact us.
                    </p>

                    <div className="mt-4 border-t border-white/[0.07] pt-4">
                      <a
                        href="mailto:diaryteam.official@gmail.com?subject=SNV-TV%20DMCA%20%2F%20Channel%20Removal%20Request"
                        className={`inline-flex items-center gap-2 rounded-xl border border-white/[0.14] bg-white/[0.06] px-3.5 py-2 text-[13.5px] font-medium text-white/90 transition-colors duration-150 hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
                      >
                        <Mail className="h-4 w-4 shrink-0" />
                        <span>diaryteam.official@gmail.com</span>
                      </a>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Persistent action bar */}
            <div
              className="flex shrink-0 items-center gap-4 border-t border-white/[0.07] bg-black/[0.10] px-4 py-3 sm:px-6"
              style={{
                paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
              }}
            >
              <p className="hidden min-w-0 flex-1 truncate text-[13px] text-white/42 sm:block">
                {HINTS[section]}
              </p>

              <button
                type="button"
                onClick={onRefreshPlaylist}
                disabled={refreshing}
                className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-[14px] font-semibold text-[#1D2025] transition-opacity duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto ${FOCUS}`}
              >
                <RefreshCw
                  className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                />
                <span>
                  {refreshing ? "Refreshing…" : "Refresh channels & guide"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// import React, { useEffect, useState, useMemo, useCallback } from 'react';
// import {
//   Channel,
//   PlaylistResponse,
//   PlaylistSourceId,
//   PlaylistSourceInfo,
//   EpgSummaryEntry,
//   EpgStatus,
//   EpgProgramme,
//   CategorySelection,
//   ViewMode,
//   Reminder,
//   ToastMessage,
// } from './types';
// import { Navbar } from './components/Navbar';
// import { CategorySidebar } from './components/CategorySidebar';
// import { VideoPlayer } from './components/VideoPlayer';
// import { NowNextSchedule } from './components/NowNextSchedule';
// import { ChannelList } from './components/ChannelList';
// import { ChannelLogo } from './components/ChannelLogo';
// import { TVGuideGrid } from './components/TVGuideGrid';
// import { DiscoveryHub } from './components/DiscoveryHub';
// import { SettingsModal } from './components/SettingsModal';
// import { ToastContainer } from './components/ToastContainer';
// import {
//   Loader2,
//   AlertCircle,
//   RefreshCw,
//   Tv,
//   CalendarClock,
//   Film,
//   Layers,
// } from 'lucide-react';
// import { formatTimeIST, formatRemaining, getProgressPercent } from './utils/time';

// const LS_FAVS = 'jiostb_favorites_v1';
// const LS_RECENT = 'jiostb_recent_v1';
// const LS_REMINDERS = 'jiostb_reminders_v1';
// const LS_LAST_CH = 'jiostb_last_ch_v1';
// const LS_SOURCE_ID = 'jiostb_source_id_v3';

// const DEFAULT_SOURCES_FALLBACK: PlaylistSourceInfo[] = [
//   { id: 's1', label: 'S1', name: 'Server 1', subtitle: 'JioTV+ HD', ok: true, count: 0 },
//   { id: 's2', label: 'S2', name: 'Server 2', subtitle: 'Live Portal', ok: true, count: 0 },
//   { id: 'freetv', label: 'Free TV', name: 'Free TV', subtitle: 'Free IPTV', ok: true, count: 0 },
// ];

// function loadJson<T>(key: string, fallback: T): T {
//   try {
//     const raw = localStorage.getItem(key);
//     return raw ? (JSON.parse(raw) as T) : fallback;
//   } catch {
//     return fallback;
//   }
// }

// function loadInitialSourceId(): PlaylistSourceId {
//   try {
//     // Clear any legacy browser M3U URL overrides so only server-configured sources are used
//     localStorage.removeItem('jiostb_m3u_url_v1');
//     localStorage.removeItem('jiostb_m3u_urls_v2');
//     const saved = localStorage.getItem(LS_SOURCE_ID);
//     if (saved === 's1' || saved === 's2' || saved === 'freetv' || saved === 'all') {
//       return saved;
//     }
//   } catch {
//     // ignore
//   }
//   return 's1';
// }

// export default function App() {
//   const [activeSourceId, setActiveSourceId] = useState<PlaylistSourceId>(loadInitialSourceId);
//   const [playlist, setPlaylist] = useState<PlaylistResponse | null>(null);
//   const [loadingPlaylist, setLoadingPlaylist] = useState(true);
//   const [refreshingPlaylist, setRefreshingPlaylist] = useState(false);
//   const [switchingSource, setSwitchingSource] = useState(false);
//   const [playlistError, setPlaylistError] = useState<string | null>(null);

//   const [epgSummary, setEpgSummary] = useState<Record<string, EpgSummaryEntry>>({});
//   const [epgStatus, setEpgStatus] = useState<EpgStatus | null>(null);

//   const [viewMode, setViewMode] = useState<ViewMode>('live');
//   const [mobilePanel, setMobilePanel] = useState<'channels' | 'schedule' | 'dock'>('channels');
//   const [category, setCategory] = useState<CategorySelection>({
//     type: 'language',
//     value: 'Hindi',
//     label: 'Hindi',
//   });
//   const [subFilter, setSubFilter] = useState<string>('All');
//   const [hdOnly, setHdOnly] = useState(false);
//   const [epgOnly, setEpgOnly] = useState(false);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [theaterMode, setTheaterMode] = useState(false);
//   const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
//   const [settingsOpen, setSettingsOpen] = useState(false);

//   const [activeChannelId, setActiveChannelId] = useState<string>(
//     () => localStorage.getItem(LS_LAST_CH) || ''
//   );

//   const [favoritesList, setFavoritesList] = useState<string[]>(() => loadJson(LS_FAVS, []));
//   const [recentList, setRecentList] = useState<string[]>(() => loadJson(LS_RECENT, []));
//   const [reminders, setReminders] = useState<Reminder[]>(() => loadJson(LS_REMINDERS, []));
//   const [toasts, setToasts] = useState<ToastMessage[]>([]);
//   const [nowMs, setNowMs] = useState<number>(() => Date.now());

//   const favoritesSet = useMemo(() => new Set(favoritesList), [favoritesList]);

//   const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
//     const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
//     setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
//     window.setTimeout(() => {
//       setToasts((prev) => prev.filter((t) => t.id !== id));
//     }, 6500);
//   }, []);

//   const dismissToast = useCallback((id: string) => {
//     setToasts((prev) => prev.filter((t) => t.id !== id));
//   }, []);

//   useEffect(() => {
//     try {
//       localStorage.setItem(LS_FAVS, JSON.stringify(favoritesList));
//     } catch {
//       // ignore
//     }
//   }, [favoritesList]);

//   useEffect(() => {
//     try {
//       localStorage.setItem(LS_RECENT, JSON.stringify(recentList));
//     } catch {
//       // ignore
//     }
//   }, [recentList]);

//   useEffect(() => {
//     try {
//       localStorage.setItem(LS_REMINDERS, JSON.stringify(reminders));
//     } catch {
//       // ignore
//     }
//   }, [reminders]);

//   useEffect(() => {
//     const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
//     return () => window.clearInterval(interval);
//   }, []);

//   const [availableSources, setAvailableSources] = useState<PlaylistSourceInfo[]>(
//     DEFAULT_SOURCES_FALLBACK
//   );

//   const loadPlaylist = useCallback(
//     async (
//       targetSource: PlaylistSourceId,
//       opts: {
//         refresh?: boolean;
//         autoFallback?: boolean;
//         isSwitch?: boolean;
//         silent?: boolean;
//       } = {}
//     ) => {
//       const { refresh = false, autoFallback = false, isSwitch = false, silent = false } = opts;
//       if (isSwitch) setSwitchingSource(true);
//       else if (refresh && playlist) setRefreshingPlaylist(true);
//       else setLoadingPlaylist(true);
//       setPlaylistError(null);

//       try {
//         const params = new URLSearchParams({ source: targetSource });
//         if (refresh) params.set('refresh', '1');
//         if (autoFallback) params.set('autoFallback', '1');

//         const res = await fetch(`/api/playlist?${params.toString()}`, { cache: 'no-store' });
//         const body = await res.json().catch(() => ({}));
//         if (Array.isArray(body?.sources)) {
//           setAvailableSources(body.sources);
//         }
//         if (!res.ok) {
//           throw new Error(body.error || `HTTP ${res.status}`);
//         }

//         const data = body as PlaylistResponse;
//         const resolvedId = (data.activeSourceId || targetSource) as PlaylistSourceId;
//         setActiveSourceId(resolvedId);
//         setPlaylist(data);
//         if (Array.isArray(data.sources)) {
//           setAvailableSources(data.sources);
//         }

//         try {
//           localStorage.setItem(LS_SOURCE_ID, resolvedId);
//         } catch {
//           // ignore
//         }

//         setActiveChannelId((prev) => {
//           if (prev && data.channels.some((c) => c.id === prev)) return prev;
//           const prevChannel = playlist?.channels.find((c) => c.id === prev);
//           if (prevChannel) {
//             const normPrev = prevChannel.name.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim();
//             const sameNameMatch = data.channels.find(
//               (c) => c.name.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim() === normPrev
//             );
//             if (sameNameMatch) return sameNameMatch.id;
//           }
//           const preferred =
//             data.channels.find((c) => c.id === '1132') ||
//             data.channels.find((c) => c.id === '144') ||
//             data.channels.find((c) => c.id === '156') ||
//             data.channels.find((c) => c.language === 'Hindi' && c.genre === 'Entertainment') ||
//             data.channels[0];
//           return preferred ? preferred.id : '';
//         });

//         const srcMeta = data.sources?.find((s) => s.id === resolvedId);
//         const srcLabel = resolvedId === 'all' ? 'All Servers' : srcMeta?.name || resolvedId.toUpperCase();

//         if (data.fallbackFrom) {
//           pushToast({
//             title: `Auto-switched to ${srcLabel}`,
//             subtitle: `${data.total.toLocaleString()} live channels ready.`,
//             tone: 'warning',
//           });
//         } else if (isSwitch && !silent) {
//           pushToast({
//             title: `${srcLabel} Active`,
//             subtitle: `${data.total.toLocaleString()} Indian channels loaded.`,
//             tone: 'success',
//           });
//         } else if (refresh && !silent) {
//           pushToast({
//             title: 'Playlist & Tokens Refreshed',
//             subtitle: `${data.total.toLocaleString()} channels synced on ${srcLabel}.`,
//             tone: 'success',
//           });
//         }
//       } catch (err: unknown) {
//         const msg = err instanceof Error ? err.message : 'Unable to fetch playlist';
//         if (isSwitch || !playlist) {
//           setPlaylistError(msg);
//           setActiveSourceId(targetSource);
//         }
//         pushToast({
//           title: `${targetSource.toUpperCase()} Unavailable`,
//           subtitle: msg,
//           tone: 'warning',
//         });
//       } finally {
//         setLoadingPlaylist(false);
//         setRefreshingPlaylist(false);
//         setSwitchingSource(false);
//       }
//     },
//     [playlist, pushToast]
//   );

//   const handleSelectSource = useCallback(
//     (nextSource: PlaylistSourceId) => {
//       if (nextSource === activeSourceId && playlist && !playlistError) return;
//       const srcInfo = availableSources.find((s) => s.id === nextSource);
//       const shouldForce = srcInfo ? !srcInfo.ok : false;
//       loadPlaylist(nextSource, { refresh: shouldForce, isSwitch: true });
//     },
//     [activeSourceId, availableSources, loadPlaylist, playlist, playlistError]
//   );

//   const loadEpgSummary = useCallback(async () => {
//     try {
//       const res = await fetch('/api/epg/summary');
//       if (!res.ok) return;
//       const data = await res.json();
//       if (data.summary) setEpgSummary(data.summary);
//       if (data.status) setEpgStatus(data.status);
//     } catch {
//       // silent retry next cycle
//     }
//   }, []);

//   // Auto-refresh playlist fresh from server code links whenever the user opens the website
//   useEffect(() => {
//     loadPlaylist(activeSourceId, { refresh: true, autoFallback: true, silent: true });
//     loadEpgSummary();
//     const epgInterval = window.setInterval(loadEpgSummary, 2 * 60 * 1000);
//     return () => window.clearInterval(epgInterval);
//     // Run only on initial page mount + EPG polling interval
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   const allChannels = useMemo(() => playlist?.channels || [], [playlist]);

//   const activeChannel = useMemo(
//     () => allChannels.find((c) => c.id === activeChannelId) || allChannels[0] || null,
//     [allChannels, activeChannelId]
//   );

//   const selectChannel = useCallback((ch: Channel) => {
//     setActiveChannelId(ch.id);
//     try {
//       localStorage.setItem(LS_LAST_CH, ch.id);
//     } catch {
//       // ignore
//     }
//     setRecentList((prev) => [ch.id, ...prev.filter((id) => id !== ch.id)].slice(0, 30));
//     setViewMode('live');
//   }, []);

//   useEffect(() => {
//     const now = Date.now();
//     const due = reminders.filter((r) => !r.notified && r.start <= now + 60_000 && r.stop > now);
//     if (due.length === 0) return;

//     for (const rem of due) {
//       const ch = allChannels.find((c) => c.id === rem.channelId);
//       pushToast({
//         title: `Starting Now: ${rem.title}`,
//         subtitle: `On ${rem.channelName}`,
//         tone: 'live',
//         actionLabel: ch ? 'Watch Live' : undefined,
//         onAction: ch ? () => selectChannel(ch) : undefined,
//       });
//     }

//     setReminders((prev) =>
//       prev.map((r) => (due.some((d) => d.id === r.id) ? { ...r, notified: true } : r))
//     );
//   }, [Math.floor(nowMs / 15000), reminders, allChannels, pushToast, selectChannel]);

//   const toggleFavorite = useCallback(
//     (channelId: string) => {
//       const ch = allChannels.find((c) => c.id === channelId);
//       setFavoritesList((prev) => {
//         const exists = prev.includes(channelId);
//         if (exists) {
//           pushToast({
//             title: 'Removed from Favorites',
//             subtitle: ch?.name,
//             tone: 'info',
//           });
//           return prev.filter((id) => id !== channelId);
//         }
//         pushToast({
//           title: 'Added to Favorites',
//           subtitle: ch?.name,
//           tone: 'success',
//         });
//         return [channelId, ...prev];
//       });
//     },
//     [allChannels, pushToast]
//   );

//   const toggleReminder = useCallback(
//     (ch: Channel, prog: EpgProgramme) => {
//       setReminders((prev) => {
//         const exists = prev.some((r) => r.id === prog.id);
//         if (exists) {
//           pushToast({
//             title: 'Reminder Removed',
//             subtitle: prog.title,
//             tone: 'info',
//           });
//           return prev.filter((r) => r.id !== prog.id);
//         }
//         pushToast({
//           title: 'Reminder Set',
//           subtitle: `${prog.title} on ${ch.name}`,
//           tone: 'warning',
//         });
//         return [
//           ...prev,
//           {
//             id: prog.id,
//             channelId: ch.id,
//             channelName: ch.name,
//             channelLogo: ch.logo,
//             title: prog.title,
//             start: prog.start,
//             stop: prog.stop,
//             category: prog.category,
//           },
//         ].sort((a, b) => a.start - b.start);
//       });
//     },
//     [pushToast]
//   );

//   const categoryChannels = useMemo(() => {
//     const q = searchQuery.trim().toLowerCase();

//     let base: Channel[];
//     if (q) {
//       base = allChannels.filter((ch) => {
//         if (
//           ch.name.toLowerCase().includes(q) ||
//           ch.language.toLowerCase().includes(q) ||
//           ch.genre.toLowerCase().includes(q) ||
//           ch.id === q
//         ) {
//           return true;
//         }
//         const epg = epgSummary[ch.id];
//         if (epg?.now?.title.toLowerCase().includes(q)) return true;
//         if (epg?.next?.title.toLowerCase().includes(q)) return true;
//         return false;
//       });
//     } else if (category.type === 'all') {
//       base = allChannels;
//     } else if (category.type === 'favorites') {
//       base = allChannels.filter((c) => favoritesSet.has(c.id));
//     } else if (category.type === 'recent') {
//       base = recentList
//         .map((id) => allChannels.find((c) => c.id === id))
//         .filter((c): c is Channel => Boolean(c));
//     } else if (category.type === 'language') {
//       base = allChannels.filter((c) => c.language === category.value);
//     } else {
//       base = allChannels.filter((c) => c.genre === category.value);
//     }

//     return base;
//   }, [allChannels, category, favoritesSet, recentList, searchQuery, epgSummary]);

//   const handleSelectCategory = useCallback((cat: CategorySelection) => {
//     setCategory(cat);
//     setSubFilter('All');
//     setSearchQuery('');
//     setViewMode('live');
//   }, []);

//   const dockChannels = useMemo(() => {
//     const seen = new Set<string>();
//     const list: Channel[] = [];

//     for (const id of recentList) {
//       const ch = allChannels.find((c) => c.id === id);
//       if (ch && !seen.has(ch.id)) {
//         seen.add(ch.id);
//         list.push(ch);
//       }
//       if (list.length >= 6) break;
//     }

//     const pool = categoryChannels.length > 0 ? categoryChannels : allChannels;
//     for (const ch of pool) {
//       if (!seen.has(ch.id)) {
//         seen.add(ch.id);
//         list.push(ch);
//       }
//       if (list.length >= 8) break;
//     }

//     return list;
//   }, [recentList, allChannels, categoryChannels]);

//   const zapChannel = useCallback(
//     (delta: number) => {
//       const pool = categoryChannels.length > 0 ? categoryChannels : allChannels;
//       if (pool.length === 0) return;
//       const idx = pool.findIndex((c) => c.id === activeChannel?.id);
//       const nextIdx = idx < 0 ? 0 : (idx + delta + pool.length) % pool.length;
//       selectChannel(pool[nextIdx]);
//     },
//     [categoryChannels, allChannels, activeChannel?.id, selectChannel]
//   );

//   useEffect(() => {
//     const onKey = (e: KeyboardEvent) => {
//       const tag = (document.activeElement?.tagName || '').toLowerCase();
//       if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
//       if (e.key === 'ArrowUp' && viewMode === 'live') {
//         e.preventDefault();
//         zapChannel(-1);
//       } else if (e.key === 'ArrowDown' && viewMode === 'live') {
//         e.preventDefault();
//         zapChannel(1);
//       } else if (e.key === 'g' || e.key === 'G') {
//         e.preventDefault();
//         setViewMode((m) => (m === 'guide' ? 'live' : 'guide'));
//       } else if (e.key === 'Escape') {
//         setCategoryDrawerOpen(false);
//         setSettingsOpen(false);
//       }
//     };
//     window.addEventListener('keydown', onKey);
//     return () => window.removeEventListener('keydown', onKey);
//   }, [zapChannel, viewMode]);

//   const handleQuickPlayGlobalTest = () => {
//     const globalCh =
//       allChannels.find((c) => c.id === '151') ||
//       allChannels.find((c) => c.isGlobalPlayable);
//     if (globalCh) {
//       selectChannel(globalCh);
//       pushToast({
//         title: `Switched to ${globalCh.name}`,
//         subtitle: 'Globally playable 1080p MPEG-DASH ClearKey stream.',
//         tone: 'success',
//       });
//     }
//   };

//   const quickCategoryPills: CategorySelection[] = [
//     { type: 'all', value: 'all', label: 'All' },
//     { type: 'language', value: 'Hindi', label: 'Hindi' },
//     { type: 'language', value: 'Odia', label: 'Odia' },
//     { type: 'genre', value: 'Kids', label: 'Kids' },
//     { type: 'genre', value: 'Entertainment', label: 'Entertainment' },
//     { type: 'genre', value: 'Movies', label: 'Movies' },
//     { type: 'genre', value: 'Music', label: 'Music' },
//     { type: 'genre', value: 'Devotional', label: 'Devotional' },
//     { type: 'genre', value: 'Sports', label: 'Sports' },
//     { type: 'genre', value: 'News', label: 'News' },
//     { type: 'favorites', value: 'favorites', label: 'Favorites' },
//   ];

//   const activeEpg = activeChannel ? epgSummary[activeChannel.id] || null : null;
//   const activeNowProg = activeEpg?.now || null;
//   const activeNextProg = activeEpg?.next || null;
//   const activeProgressPct = activeNowProg
//     ? getProgressPercent(activeNowProg.start, activeNowProg.stop, nowMs)
//     : 0;

//   return (
//     <div className="min-h-[100dvh] lg:h-[100dvh] w-full overflow-x-hidden lg:overflow-hidden flex flex-col tv-ambient-bg text-slate-100">
//       <Navbar
//         viewMode={viewMode}
//         onViewModeChange={setViewMode}
//         activeCategory={category}
//         onToggleCategoryDrawer={() => setCategoryDrawerOpen((v) => !v)}
//         searchQuery={searchQuery}
//         onSearchChange={(q) => {
//           setSearchQuery(q);
//           if (q && viewMode !== 'live') setViewMode('live');
//         }}
//         nowMs={nowMs}
//         reminderCount={reminders.filter((r) => r.stop > nowMs).length}
//         onOpenSettings={() => setSettingsOpen(true)}
//         onRefreshPlaylist={() => loadPlaylist(activeSourceId, { refresh: true })}
//         refreshing={refreshingPlaylist || switchingSource}
//         totalChannels={playlist?.total || 0}
//         epgReady={Boolean(epgStatus?.ready)}
//         activeSourceId={activeSourceId}
//         sources={availableSources}
//         onSelectSource={handleSelectSource}
//         switchingSource={switchingSource}
//       />

//       {/* Category / Input Quick-Switcher Drawer */}
//       <CategorySidebar
//         selected={category}
//         onSelect={handleSelectCategory}
//         totalChannels={playlist?.total || 0}
//         favoritesCount={favoritesList.length}
//         recentCount={recentList.length}
//         byLanguage={playlist?.byLanguage || {}}
//         byGenre={playlist?.byGenre || {}}
//         mobileOpen={categoryDrawerOpen}
//         onCloseMobile={() => setCategoryDrawerOpen(false)}
//       />

//       {/* Initial Loading State */}
//       {loadingPlaylist && !playlist ? (
//         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center pb-20 md:pb-6">
//           <div className="w-12 h-12 rounded-2xl glass-surface flex items-center justify-center mb-4">
//             <Loader2 className="w-5 h-5 text-white/80 animate-spin" />
//           </div>
//           <h1 className="text-sm font-semibold text-white">Loading Channel Lineup</h1>
//           <p className="text-xs text-white/50 mt-1 max-w-xs">
//             Refreshing live Indian channels and IST programme schedules...
//           </p>
//         </div>
//       ) : playlistError && !playlist ? (
//         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center pb-20 md:pb-6">
//           <AlertCircle className="w-8 h-8 text-amber-300/80 mb-3" />
//           <h1 className="text-sm font-semibold text-white">Server Temporarily Unavailable</h1>
//           <p className="text-xs text-white/50 mt-1 max-w-md">{playlistError}</p>
//           <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
//             <button
//               onClick={() => loadPlaylist(activeSourceId, { refresh: true })}
//               className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-[#080A0F] hover:bg-white/90 text-xs font-semibold transition-colors"
//             >
//               <RefreshCw className="w-3.5 h-3.5" />
//               Retry
//             </button>
//             {availableSources
//               .filter((s) => s.id !== activeSourceId)
//               .map((s) => (
//                 <button
//                   key={s.id}
//                   onClick={() => handleSelectSource(s.id as PlaylistSourceId)}
//                   className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-xs font-medium text-white transition-colors"
//                 >
//                   <span
//                     className={`w-1.5 h-1.5 rounded-full ${
//                       s.ok ? 'bg-emerald-400' : 'bg-amber-400'
//                     }`}
//                   />
//                   Switch to {s.label}
//                 </button>
//               ))}
//           </div>
//         </div>
//       ) : viewMode === 'guide' ? (
//         <TVGuideGrid
//           allChannels={allChannels}
//           favorites={favoritesSet}
//           nowMs={nowMs}
//           reminders={reminders}
//           onWatchChannel={selectChannel}
//           onToggleReminder={toggleReminder}
//         />
//       ) : viewMode === 'discover' ? (
//         <DiscoveryHub
//           allChannels={allChannels}
//           activeSourceId={activeSourceId}
//           nowMs={nowMs}
//           reminders={reminders}
//           onWatchChannel={selectChannel}
//           onToggleReminder={toggleReminder}
//         />
//       ) : (
//         /* LIVE TV OS SHELL */
//         <div className="flex-1 flex flex-col min-h-0 lg:overflow-hidden pb-16 md:pb-0">
//           {/* Desktop Horizontal Category Pill Bar */}
//           <div className="hidden lg:flex shrink-0 px-6 lg:px-10 pb-3 items-center gap-1.5 overflow-x-auto no-scrollbar">
//             {quickCategoryPills.map((pill) => {
//               const active =
//                 !searchQuery && category.type === pill.type && category.value === pill.value;
//               return (
//                 <button
//                   key={`${pill.type}_${pill.value}`}
//                   onClick={() => handleSelectCategory(pill)}
//                   className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors duration-150 ${
//                     active
//                       ? 'bg-white text-[#080A0F] border-white'
//                       : 'bg-white/[0.04] hover:bg-white/[0.09] text-white/70 hover:text-white border-white/[0.08]'
//                   }`}
//                 >
//                   {pill.label}
//                 </button>
//               );
//             })}
//           </div>

//           {/* Main Content: Mobile Sticky Player + Tabbed DTH Guide | Desktop Split Stage */}
//           <div className="flex-1 flex flex-col xl:flex-row min-h-0 lg:px-10 lg:pb-5 lg:gap-5">
//             <main className="flex-1 flex flex-col min-w-0 xl:overflow-y-auto xl:pr-1">
//               {/* Pinned Top Player on Mobile Portrait (Unsticks automatically in Mobile Landscape) */}
//               <div className="sticky top-0 z-20 bg-[#080A0F] lg:static lg:bg-transparent mobile-sticky-player">
//                 <VideoPlayer
//                   channel={activeChannel}
//                   epgSummary={activeEpg}
//                   allChannels={allChannels}
//                   allEpgSummary={epgSummary}
//                   activeCategory={category}
//                   quickCategories={quickCategoryPills}
//                   favorites={favoritesSet}
//                   recentIds={recentList}
//                   nowMs={nowMs}
//                   isFavorite={activeChannel ? favoritesSet.has(activeChannel.id) : false}
//                   onToggleFavorite={toggleFavorite}
//                   onSelectChannel={selectChannel}
//                   onSelectCategory={handleSelectCategory}
//                   onPrevChannel={() => zapChannel(-1)}
//                   onNextChannel={() => zapChannel(1)}
//                   theaterMode={theaterMode}
//                   onToggleTheater={() => setTheaterMode((t) => !t)}
//                   onRefreshTokens={async () => {
//                     await loadPlaylist(activeSourceId, { refresh: true, silent: true });
//                   }}
//                   onQuickPlayGlobalTest={handleQuickPlayGlobalTest}
//                   activeSourceId={activeSourceId}
//                   sources={availableSources}
//                   onSelectSource={handleSelectSource}
//                 />
//               </div>

//               {/* Mobile Compact Now/Next Info Strip directly under Player */}
//               {activeChannel && (
//                 <div className="sm:hidden px-3.5 py-2.5 bg-gradient-to-r from-emerald-500/[0.06] via-white/[0.03] to-transparent border-b border-white/[0.08]">
//                   <div className="flex items-center justify-between gap-2">
//                     <div className="flex items-center gap-2 min-w-0">
//                       <span className="text-[11px] font-medium text-white/45 tabular-nums shrink-0">
//                         CH {activeChannel.channelNo}
//                       </span>
//                       <span className="text-xs font-semibold tracking-[-0.01em] text-white truncate">
//                         {activeChannel.name}
//                       </span>
//                       {activeChannel.isHD && (
//                         <span className="px-1.5 py-0.2 rounded bg-sky-400/15 text-sky-300 text-[9px] font-medium shrink-0">
//                           HD
//                         </span>
//                       )}
//                     </div>
//                     {activeNowProg && (
//                       <span className="text-[11px] font-medium text-emerald-300/90 tabular-nums shrink-0">
//                         {formatRemaining(activeNowProg.stop, nowMs)}
//                       </span>
//                     )}
//                   </div>

//                   {activeNowProg ? (
//                     <div className="mt-1 space-y-1">
//                       <div className="flex items-center justify-between gap-2 text-xs">
//                         <span className="text-white/90 font-medium truncate">{activeNowProg.title}</span>
//                         <span className="text-[10px] text-white/50 tabular-nums shrink-0">
//                           {formatTimeIST(activeNowProg.start)}
//                         </span>
//                       </div>
//                       <div className="w-full h-[2px] rounded-full bg-white/10 overflow-hidden">
//                         <div
//                           className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400"
//                           style={{ width: `${activeProgressPct}%` }}
//                         />
//                       </div>
//                       {activeNextProg && (
//                         <p className="text-[11px] text-white/50 truncate">
//                           <span className="text-sky-300/80 tabular-nums">Next {formatTimeIST(activeNextProg.start)}</span>{' '}
//                           · <span className="text-white/80">{activeNextProg.title}</span>
//                         </p>
//                       )}
//                     </div>
//                   ) : (
//                     <p className="text-[11px] text-white/50 mt-0.5">
//                       {activeChannel.language} · {activeChannel.genre}
//                     </p>
//                   )}
//                 </div>
//               )}

//               {/* Mobile Scrollable Category Chips */}
//               <div className="flex lg:hidden items-center gap-1.5 px-3.5 py-2.5 overflow-x-auto no-scrollbar border-b border-white/[0.07] bg-[#080A0F]/80">
//                 {quickCategoryPills.map((pill) => {
//                   const active =
//                     !searchQuery && category.type === pill.type && category.value === pill.value;
//                   return (
//                     <button
//                       key={`mob_${pill.type}_${pill.value}`}
//                       onClick={() => handleSelectCategory(pill)}
//                       className={`shrink-0 min-h-[38px] px-3.5 rounded-full text-xs font-medium border transition-colors duration-150 ${
//                         active
//                           ? 'bg-white text-[#080A0F] border-white'
//                           : 'bg-white/[0.05] text-white/75 border-white/10'
//                       }`}
//                     >
//                       {pill.label}
//                     </button>
//                   );
//                 })}
//               </div>

//               {/* Mobile Section Switcher (Channels | Schedule | Quick Zap) */}
//               <div className="xl:hidden px-3.5 pt-3">
//                 <div className="grid grid-cols-3 p-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs">
//                   <button
//                     onClick={() => setMobilePanel('channels')}
//                     className={`min-h-[36px] rounded-full font-medium transition-colors ${
//                       mobilePanel === 'channels'
//                         ? 'bg-white text-[#080A0F]'
//                         : 'text-white/60 hover:text-white'
//                     }`}
//                   >
//                     Channels ({categoryChannels.length})
//                   </button>
//                   <button
//                     onClick={() => setMobilePanel('schedule')}
//                     className={`min-h-[36px] rounded-full font-medium transition-colors ${
//                       mobilePanel === 'schedule'
//                         ? 'bg-white text-[#080A0F]'
//                         : 'text-white/60 hover:text-white'
//                     }`}
//                   >
//                     Schedule
//                   </button>
//                   <button
//                     onClick={() => setMobilePanel('dock')}
//                     className={`min-h-[36px] rounded-full font-medium transition-colors ${
//                       mobilePanel === 'dock'
//                         ? 'bg-white text-[#080A0F]'
//                         : 'text-white/60 hover:text-white'
//                     }`}
//                   >
//                     Quick Zap
//                   </button>
//                 </div>
//               </div>

//               {/* Mobile Panel Views (< xl) */}
//               <div className="xl:hidden px-3.5 pt-3 pb-4">
//                 {mobilePanel === 'channels' && !theaterMode && (
//                   <ChannelList
//                     channels={categoryChannels}
//                     activeChannel={activeChannel}
//                     onSelectChannel={selectChannel}
//                     category={
//                       searchQuery.trim()
//                         ? { type: 'all', value: 'search', label: `Search: "${searchQuery.trim()}"` }
//                         : category
//                     }
//                     subFilter={subFilter}
//                     onSubFilterChange={setSubFilter}
//                     hdOnly={hdOnly}
//                     onHdOnlyChange={setHdOnly}
//                     epgOnly={epgOnly}
//                     onEpgOnlyChange={setEpgOnly}
//                     searchQuery={searchQuery}
//                     onSearchChange={setSearchQuery}
//                     epgSummary={epgSummary}
//                     favorites={favoritesSet}
//                     onToggleFavorite={toggleFavorite}
//                     nowMs={nowMs}
//                   />
//                 )}

//                 {mobilePanel === 'schedule' && (
//                   <NowNextSchedule
//                     channel={activeChannel}
//                     nowMs={nowMs}
//                     reminders={reminders}
//                     onToggleReminder={toggleReminder}
//                     onOpenFullGuide={() => setViewMode('guide')}
//                   />
//                 )}

//                 {mobilePanel === 'dock' && (
//                   <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
//                     {dockChannels.map((ch) => {
//                       const isActive = activeChannel?.id === ch.id;
//                       const epg = epgSummary[ch.id];
//                       const nowProg = epg?.now || null;
//                       const pct = nowProg
//                         ? getProgressPercent(nowProg.start, nowProg.stop, nowMs)
//                         : 0;
//                       return (
//                         <button
//                           key={`mob_dock_${ch.id}`}
//                           onClick={() => selectChannel(ch)}
//                           className={`rounded-2xl p-3 text-left border transition-all duration-150 ${
//                             isActive
//                               ? 'bg-gradient-to-br from-teal-500/[0.16] via-white/[0.08] to-transparent border-white ring-1 ring-white/80'
//                               : 'bg-white/[0.045] border-white/[0.09] hover:bg-white/[0.08] hover:border-white/30'
//                           }`}
//                         >
//                           <div className="flex items-center justify-between gap-2 mb-2">
//                             <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
//                             <div className="flex items-center gap-1.5">
//                               {isActive && (
//                                 <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
//                               )}
//                               <span className="text-[10px] font-medium text-white/50 tabular-nums">
//                                 {ch.channelNo}
//                               </span>
//                             </div>
//                           </div>
//                           <div className="flex items-center gap-1.5">
//                             <p className="text-xs font-semibold tracking-[-0.01em] text-white truncate">
//                               {ch.name}
//                             </p>
//                             {ch.isHD && (
//                               <span className="px-1 py-0.2 rounded bg-sky-400/15 text-sky-300 text-[9px] font-medium shrink-0">
//                                 HD
//                               </span>
//                             )}
//                           </div>
//                           <p
//                             className={`text-[11px] truncate mt-0.5 ${
//                               nowProg ? 'text-teal-200/80' : 'text-white/50'
//                             }`}
//                           >
//                             {nowProg ? nowProg.title : `${ch.language} · ${ch.genre}`}
//                           </p>
//                           {nowProg && (
//                             <div className="w-full h-[2px] rounded-full bg-white/10 overflow-hidden mt-2">
//                               <div
//                                 className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400"
//                                 style={{ width: `${pct}%` }}
//                               />
//                             </div>
//                           )}
//                         </button>
//                       );
//                     })}
//                   </div>
//                 )}
//               </div>

//               {/* Desktop Floating Frosted-Glass Channel Dock (xl+) */}
//               {dockChannels.length > 0 && (
//                 <section className="hidden xl:block mt-4">
//                   <div className="flex items-center justify-between px-1 mb-2">
//                     <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/55">
//                       Quick Zap Dock
//                     </span>
//                     <span className="text-[11px] text-white/45 tabular-nums">
//                       {dockChannels.length} channels
//                     </span>
//                   </div>
//                   <div className="glass-dock rounded-[22px] p-2.5 overflow-x-auto no-scrollbar">
//                     <div className="flex items-center gap-2.5">
//                       {dockChannels.map((ch) => {
//                         const isActive = activeChannel?.id === ch.id;
//                         const epg = epgSummary[ch.id];
//                         const nowProg = epg?.now || null;
//                         const pct = nowProg
//                           ? getProgressPercent(nowProg.start, nowProg.stop, nowMs)
//                           : 0;

//                         return (
//                           <button
//                             key={`dock_${ch.id}`}
//                             onClick={() => selectChannel(ch)}
//                             className={`group shrink-0 w-[152px] rounded-2xl p-2.5 text-left border transition-all duration-150 ease-out ${
//                               isActive
//                                 ? 'bg-gradient-to-br from-teal-500/[0.16] via-white/[0.1] to-transparent border-white ring-1 ring-white/90 scale-[1.03]'
//                                 : 'bg-white/[0.045] border-white/[0.09] hover:bg-white/[0.09] hover:border-white/60 hover:scale-[1.03]'
//                             }`}
//                           >
//                             <div className="flex items-center justify-between gap-2 mb-2">
//                               <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
//                               <div className="flex items-center gap-1.5">
//                                 {isActive && (
//                                   <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
//                                 )}
//                                 <span className="text-[10px] font-medium text-white/50 tabular-nums">
//                                   {ch.channelNo}
//                                 </span>
//                               </div>
//                             </div>
//                             <div className="flex items-center gap-1.5">
//                               <p className="text-xs font-semibold tracking-[-0.01em] text-white truncate">
//                                 {ch.name}
//                               </p>
//                               {ch.isHD && (
//                                 <span className="px-1 py-0.2 rounded bg-sky-400/15 text-sky-300 text-[9px] font-medium shrink-0">
//                                   HD
//                                 </span>
//                               )}
//                             </div>
//                             <p
//                               className={`text-[11px] truncate mt-0.5 ${
//                                 nowProg ? 'text-teal-200/80' : 'text-white/50'
//                               }`}
//                             >
//                               {nowProg ? nowProg.title : `${ch.language} · ${ch.genre}`}
//                             </p>
//                             {nowProg && (
//                               <div className="w-full h-[2px] rounded-full bg-white/10 overflow-hidden mt-2">
//                                 <div
//                                   className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400"
//                                   style={{ width: `${pct}%` }}
//                                 />
//                               </div>
//                             )}
//                           </button>
//                         );
//                       })}
//                     </div>
//                   </div>
//                 </section>
//               )}

//               {/* Desktop Active Channel Now/Next & Schedule (xl+) */}
//               <div className="hidden xl:block mt-4 pb-2">
//                 <NowNextSchedule
//                   channel={activeChannel}
//                   nowMs={nowMs}
//                   reminders={reminders}
//                   onToggleReminder={toggleReminder}
//                   onOpenFullGuide={() => setViewMode('guide')}
//                 />
//               </div>
//             </main>

//             {/* Desktop Right Channel Roster (xl+) */}
//             {!theaterMode && (
//               <div className="hidden xl:flex h-full shrink-0">
//                 <ChannelList
//                   channels={categoryChannels}
//                   activeChannel={activeChannel}
//                   onSelectChannel={selectChannel}
//                   category={
//                     searchQuery.trim()
//                       ? { type: 'all', value: 'search', label: `Search: "${searchQuery.trim()}"` }
//                       : category
//                   }
//                   subFilter={subFilter}
//                   onSubFilterChange={setSubFilter}
//                   hdOnly={hdOnly}
//                   onHdOnlyChange={setHdOnly}
//                   epgOnly={epgOnly}
//                   onEpgOnlyChange={setEpgOnly}
//                   searchQuery={searchQuery}
//                   onSearchChange={setSearchQuery}
//                   epgSummary={epgSummary}
//                   favorites={favoritesSet}
//                   onToggleFavorite={toggleFavorite}
//                   nowMs={nowMs}
//                 />
//               </div>
//             )}
//           </div>
//         </div>
//       )}

//       {/* Thumb-Friendly Mobile Bottom Navigation Bar */}
//       <nav
//         aria-label="Mobile Navigation"
//         className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#080A0F]/95 backdrop-blur-2xl border-t border-white/10 grid grid-cols-4 px-2"
//       >
//         <button
//           onClick={() => setViewMode('live')}
//           className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
//             viewMode === 'live' ? 'text-white' : 'text-white/45'
//           }`}
//         >
//           <Tv className="w-[18px] h-[18px]" />
//           <span>Live TV</span>
//         </button>
//         <button
//           onClick={() => setViewMode('guide')}
//           className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
//             viewMode === 'guide' ? 'text-white' : 'text-white/45'
//           }`}
//         >
//           <CalendarClock className="w-[18px] h-[18px]" />
//           <span>TV Guide</span>
//         </button>
//         <button
//           onClick={() => setViewMode('discover')}
//           className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
//             viewMode === 'discover' ? 'text-white' : 'text-white/45'
//           }`}
//         >
//           <Film className="w-[18px] h-[18px]" />
//           <span>Shows</span>
//         </button>
//         <button
//           onClick={() => setCategoryDrawerOpen(true)}
//           className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
//             categoryDrawerOpen ? 'text-white' : 'text-white/45'
//           }`}
//         >
//           <Layers className="w-[18px] h-[18px]" />
//           <span>Browse</span>
//         </button>
//       </nav>

//       <SettingsModal
//         open={settingsOpen}
//         onClose={() => setSettingsOpen(false)}
//         activeSourceId={activeSourceId}
//         sources={availableSources}
//         onSelectSource={(srcId) => {
//           handleSelectSource(srcId);
//           setSettingsOpen(false);
//         }}
//         onRefreshPlaylist={() => loadPlaylist(activeSourceId, { refresh: true })}
//         refreshing={refreshingPlaylist || switchingSource}
//         tokenExpiry={playlist?.tokenExpiry || null}
//         totalChannels={playlist?.total || 0}
//         epgStatus={epgStatus}
//         reminders={reminders}
//         onDeleteReminder={(id) => setReminders((prev) => prev.filter((r) => r.id !== id))}
//         onWatchChannelId={(chId) => {
//           const ch = allChannels.find((c) => c.id === chId);
//           if (ch) selectChannel(ch);
//         }}
//         nowMs={nowMs}
//       />

//       <ToastContainer toasts={toasts} onDismiss={dismissToast} />
//     </div>
//   );
// }
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Channel,
  PlaylistResponse,
  PlaylistSourceId,
  PlaylistSourceInfo,
  EpgSummaryEntry,
  EpgStatus,
  EpgProgramme,
  CategorySelection,
  ViewMode,
  Reminder,
  ToastMessage,
} from './types';
import { Navbar } from './components/Navbar';
import { CategorySidebar } from './components/CategorySidebar';
import { VideoPlayer } from './components/VideoPlayer';
import { NowNextSchedule } from './components/NowNextSchedule';
import { ChannelList } from './components/ChannelList';
import { ChannelLogo } from './components/ChannelLogo';
import { TVGuideGrid } from './components/TVGuideGrid';
import { DiscoveryHub } from './components/DiscoveryHub';
import { SettingsModal } from './components/SettingsModal';
import { ToastContainer } from './components/ToastContainer';
import {
  Loader2,
  AlertCircle,
  RefreshCw,
  Tv,
  CalendarClock,
  Film,
  Layers,
} from 'lucide-react';
import { formatTimeIST, formatRemaining, getProgressPercent } from './utils/time';

const LS_FAVS = 'jiostb_favorites_v1';
const LS_RECENT = 'jiostb_recent_v1';
const LS_REMINDERS = 'jiostb_reminders_v1';
const LS_LAST_CH = 'jiostb_last_ch_v1';
const LS_SOURCE_ID = 'jiostb_source_id_v3';

const DEFAULT_SOURCES_FALLBACK: PlaylistSourceInfo[] = [
  { id: 's1', label: 'S1', name: 'Server 1', subtitle: 'JioTV+ HD', ok: true, count: 0 },
  { id: 's2', label: 'S2', name: 'Server 2', subtitle: 'Live Portal', ok: true, count: 0 },
  { id: 'freetv', label: 'Free TV', name: 'Free TV', subtitle: 'Free IPTV', ok: true, count: 0 },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function loadInitialSourceId(): PlaylistSourceId {
  try {
    // Clear any legacy browser M3U URL overrides so only server-configured sources are used
    localStorage.removeItem('jiostb_m3u_url_v1');
    localStorage.removeItem('jiostb_m3u_urls_v2');
    const saved = localStorage.getItem(LS_SOURCE_ID);
    if (saved === 's1' || saved === 's2' || saved === 'freetv' || saved === 'all') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 's1';
}

export default function App() {
  const [activeSourceId, setActiveSourceId] = useState<PlaylistSourceId>(loadInitialSourceId);
  const [playlist, setPlaylist] = useState<PlaylistResponse | null>(null);
  const [loadingPlaylist, setLoadingPlaylist] = useState(true);
  const [refreshingPlaylist, setRefreshingPlaylist] = useState(false);
  const [switchingSource, setSwitchingSource] = useState(false);
  const [playlistError, setPlaylistError] = useState<string | null>(null);

  const [epgSummary, setEpgSummary] = useState<Record<string, EpgSummaryEntry>>({});
  const [epgStatus, setEpgStatus] = useState<EpgStatus | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>('live');
  const [mobilePanel, setMobilePanel] = useState<'channels' | 'schedule' | 'dock'>('channels');
  const [category, setCategory] = useState<CategorySelection>({
    type: 'language',
    value: 'Hindi',
    label: 'Hindi',
  });
  const [subFilter, setSubFilter] = useState<string>('All');
  const [hdOnly, setHdOnly] = useState(false);
  const [epgOnly, setEpgOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [theaterMode, setTheaterMode] = useState(false);
  const [categoryDrawerOpen, setCategoryDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [activeChannelId, setActiveChannelId] = useState<string>(
    () => localStorage.getItem(LS_LAST_CH) || ''
  );

  const [favoritesList, setFavoritesList] = useState<string[]>(() => loadJson(LS_FAVS, []));
  const [recentList, setRecentList] = useState<string[]>(() => loadJson(LS_RECENT, []));
  const [reminders, setReminders] = useState<Reminder[]>(() => loadJson(LS_REMINDERS, []));
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const favoritesSet = useMemo(() => new Set(favoritesList), [favoritesList]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LS_FAVS, JSON.stringify(favoritesList));
    } catch {
      // ignore
    }
  }, [favoritesList]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_RECENT, JSON.stringify(recentList));
    } catch {
      // ignore
    }
  }, [recentList]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_REMINDERS, JSON.stringify(reminders));
    } catch {
      // ignore
    }
  }, [reminders]);

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const [availableSources, setAvailableSources] = useState<PlaylistSourceInfo[]>(
    DEFAULT_SOURCES_FALLBACK
  );

  const loadPlaylist = useCallback(
    async (
      targetSource: PlaylistSourceId,
      opts: {
        refresh?: boolean;
        autoFallback?: boolean;
        isSwitch?: boolean;
        silent?: boolean;
      } = {}
    ) => {
      const { refresh = false, autoFallback = false, isSwitch = false, silent = false } = opts;
      if (isSwitch) setSwitchingSource(true);
      else if (refresh && playlist) setRefreshingPlaylist(true);
      else setLoadingPlaylist(true);
      setPlaylistError(null);

      try {
        const params = new URLSearchParams({ source: targetSource });
        if (refresh) params.set('refresh', '1');
        if (autoFallback) params.set('autoFallback', '1');

        const res = await fetch(`/api/playlist?${params.toString()}`, { cache: 'no-store' });
        const body = await res.json().catch(() => ({}));
        if (Array.isArray(body?.sources)) {
          setAvailableSources(body.sources);
        }
        if (!res.ok) {
          throw new Error(body.error || `HTTP ${res.status}`);
        }

        const data = body as PlaylistResponse;
        const resolvedId = (data.activeSourceId || targetSource) as PlaylistSourceId;
        setActiveSourceId(resolvedId);
        setPlaylist(data);
        if (Array.isArray(data.sources)) {
          setAvailableSources(data.sources);
        }

        try {
          localStorage.setItem(LS_SOURCE_ID, resolvedId);
        } catch {
          // ignore
        }

        setActiveChannelId((prev) => {
          if (prev && data.channels.some((c) => c.id === prev)) return prev;
          const prevChannel = playlist?.channels.find((c) => c.id === prev);
          if (prevChannel) {
            const normPrev = prevChannel.name.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim();
            const sameNameMatch = data.channels.find(
              (c) => c.name.toLowerCase().replace(/\s*\(.*?\)\s*/g, '').trim() === normPrev
            );
            if (sameNameMatch) return sameNameMatch.id;
          }
          const preferred =
            data.channels.find((c) => c.id === '1132') ||
            data.channels.find((c) => c.id === '144') ||
            data.channels.find((c) => c.id === '156') ||
            data.channels.find((c) => c.language === 'Hindi' && c.genre === 'Entertainment') ||
            data.channels[0];
          return preferred ? preferred.id : '';
        });

        const srcMeta = data.sources?.find((s) => s.id === resolvedId);
        const srcLabel = resolvedId === 'all' ? 'All Servers' : srcMeta?.name || resolvedId.toUpperCase();

        if (data.fallbackFrom) {
          pushToast({
            title: `Auto-switched to ${srcLabel}`,
            subtitle: `${data.total.toLocaleString()} live channels ready.`,
            tone: 'warning',
          });
        } else if (isSwitch && !silent) {
          pushToast({
            title: `${srcLabel} Active`,
            subtitle: `${data.total.toLocaleString()} Indian channels loaded.`,
            tone: 'success',
          });
        } else if (refresh && !silent) {
          pushToast({
            title: 'Playlist & Tokens Refreshed',
            subtitle: `${data.total.toLocaleString()} channels synced on ${srcLabel}.`,
            tone: 'success',
          });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unable to fetch playlist';
        if (isSwitch || !playlist) {
          setPlaylistError(msg);
          setActiveSourceId(targetSource);
        }
        pushToast({
          title: `${targetSource.toUpperCase()} Unavailable`,
          subtitle: msg,
          tone: 'warning',
        });
      } finally {
        setLoadingPlaylist(false);
        setRefreshingPlaylist(false);
        setSwitchingSource(false);
      }
    },
    [playlist, pushToast]
  );

  const handleSelectSource = useCallback(
    (nextSource: PlaylistSourceId) => {
      if (nextSource === activeSourceId && playlist && !playlistError) return;
      const srcInfo = availableSources.find((s) => s.id === nextSource);
      const shouldForce = srcInfo ? !srcInfo.ok : false;
      loadPlaylist(nextSource, { refresh: shouldForce, isSwitch: true });
    },
    [activeSourceId, availableSources, loadPlaylist, playlist, playlistError]
  );

  const loadEpgSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/epg/summary');
      if (!res.ok) return;
      const data = await res.json();
      if (data.summary) setEpgSummary(data.summary);
      if (data.status) setEpgStatus(data.status);
    } catch {
      // silent retry next cycle
    }
  }, []);

  // Auto-refresh playlist fresh from server code links whenever the user opens the website
  useEffect(() => {
    loadPlaylist(activeSourceId, { refresh: true, autoFallback: true, silent: true });
    loadEpgSummary();
    const epgInterval = window.setInterval(loadEpgSummary, 2 * 60 * 1000);
    return () => window.clearInterval(epgInterval);
    // Run only on initial page mount + EPG polling interval
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allChannels = useMemo(() => playlist?.channels || [], [playlist]);

  const activeChannel = useMemo(
    () => allChannels.find((c) => c.id === activeChannelId) || allChannels[0] || null,
    [allChannels, activeChannelId]
  );

  const selectChannel = useCallback((ch: Channel) => {
    setActiveChannelId(ch.id);
    try {
      localStorage.setItem(LS_LAST_CH, ch.id);
    } catch {
      // ignore
    }
    setRecentList((prev) => [ch.id, ...prev.filter((id) => id !== ch.id)].slice(0, 30));
    setViewMode('live');
  }, []);

  useEffect(() => {
    const now = Date.now();
    const due = reminders.filter((r) => !r.notified && r.start <= now + 60_000 && r.stop > now);
    if (due.length === 0) return;

    for (const rem of due) {
      const ch = allChannels.find((c) => c.id === rem.channelId);
      pushToast({
        title: `Starting Now: ${rem.title}`,
        subtitle: `On ${rem.channelName}`,
        tone: 'live',
        actionLabel: ch ? 'Watch Live' : undefined,
        onAction: ch ? () => selectChannel(ch) : undefined,
      });
    }

    setReminders((prev) =>
      prev.map((r) => (due.some((d) => d.id === r.id) ? { ...r, notified: true } : r))
    );
  }, [Math.floor(nowMs / 15000), reminders, allChannels, pushToast, selectChannel]);

  const toggleFavorite = useCallback(
    (channelId: string) => {
      const ch = allChannels.find((c) => c.id === channelId);
      setFavoritesList((prev) => {
        const exists = prev.includes(channelId);
        if (exists) {
          pushToast({
            title: 'Removed from Favorites',
            subtitle: ch?.name,
            tone: 'info',
          });
          return prev.filter((id) => id !== channelId);
        }
        pushToast({
          title: 'Added to Favorites',
          subtitle: ch?.name,
          tone: 'success',
        });
        return [channelId, ...prev];
      });
    },
    [allChannels, pushToast]
  );

  const toggleReminder = useCallback(
    (ch: Channel, prog: EpgProgramme) => {
      setReminders((prev) => {
        const exists = prev.some((r) => r.id === prog.id);
        if (exists) {
          pushToast({
            title: 'Reminder Removed',
            subtitle: prog.title,
            tone: 'info',
          });
          return prev.filter((r) => r.id !== prog.id);
        }
        pushToast({
          title: 'Reminder Set',
          subtitle: `${prog.title} on ${ch.name}`,
          tone: 'warning',
        });
        return [
          ...prev,
          {
            id: prog.id,
            channelId: ch.id,
            channelName: ch.name,
            channelLogo: ch.logo,
            title: prog.title,
            start: prog.start,
            stop: prog.stop,
            category: prog.category,
          },
        ].sort((a, b) => a.start - b.start);
      });
    },
    [pushToast]
  );

  const categoryChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let base: Channel[];
    if (q) {
      base = allChannels.filter((ch) => {
        if (
          ch.name.toLowerCase().includes(q) ||
          ch.language.toLowerCase().includes(q) ||
          ch.genre.toLowerCase().includes(q) ||
          ch.id === q
        ) {
          return true;
        }
        const epg = epgSummary[ch.id];
        if (epg?.now?.title.toLowerCase().includes(q)) return true;
        if (epg?.next?.title.toLowerCase().includes(q)) return true;
        return false;
      });
    } else if (category.type === 'all') {
      base = allChannels;
    } else if (category.type === 'favorites') {
      base = allChannels.filter((c) => favoritesSet.has(c.id));
    } else if (category.type === 'recent') {
      base = recentList
        .map((id) => allChannels.find((c) => c.id === id))
        .filter((c): c is Channel => Boolean(c));
    } else if (category.type === 'language') {
      base = allChannels.filter((c) => c.language === category.value);
    } else {
      base = allChannels.filter((c) => c.genre === category.value);
    }

    return base;
  }, [allChannels, category, favoritesSet, recentList, searchQuery, epgSummary]);

  const handleSelectCategory = useCallback((cat: CategorySelection) => {
    setCategory(cat);
    setSubFilter('All');
    setSearchQuery('');
    setViewMode('live');
  }, []);

  const dockChannels = useMemo(() => {
    const seen = new Set<string>();
    const list: Channel[] = [];

    for (const id of recentList) {
      const ch = allChannels.find((c) => c.id === id);
      if (ch && !seen.has(ch.id)) {
        seen.add(ch.id);
        list.push(ch);
      }
      if (list.length >= 6) break;
    }

    const pool = categoryChannels.length > 0 ? categoryChannels : allChannels;
    for (const ch of pool) {
      if (!seen.has(ch.id)) {
        seen.add(ch.id);
        list.push(ch);
      }
      if (list.length >= 8) break;
    }

    return list;
  }, [recentList, allChannels, categoryChannels]);

  const zapChannel = useCallback(
    (delta: number) => {
      const pool = categoryChannels.length > 0 ? categoryChannels : allChannels;
      if (pool.length === 0) return;
      const idx = pool.findIndex((c) => c.id === activeChannel?.id);
      const nextIdx = idx < 0 ? 0 : (idx + delta + pool.length) % pool.length;
      selectChannel(pool[nextIdx]);
    },
    [categoryChannels, allChannels, activeChannel?.id, selectChannel]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'ArrowUp' && viewMode === 'live') {
        e.preventDefault();
        zapChannel(-1);
      } else if (e.key === 'ArrowDown' && viewMode === 'live') {
        e.preventDefault();
        zapChannel(1);
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setViewMode((m) => (m === 'guide' ? 'live' : 'guide'));
      } else if (e.key === 'Escape') {
        setCategoryDrawerOpen(false);
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zapChannel, viewMode]);

  const handleQuickPlayGlobalTest = () => {
    const globalCh =
      allChannels.find((c) => c.id === '151') ||
      allChannels.find((c) => c.isGlobalPlayable);
    if (globalCh) {
      selectChannel(globalCh);
      pushToast({
        title: `Switched to ${globalCh.name}`,
        subtitle: 'Globally playable 1080p MPEG-DASH ClearKey stream.',
        tone: 'success',
      });
    }
  };

  const quickCategoryPills: CategorySelection[] = [
    { type: 'all', value: 'all', label: 'All' },
    { type: 'language', value: 'Hindi', label: 'Hindi' },
    { type: 'language', value: 'Odia', label: 'Odia' },
    { type: 'genre', value: 'Kids', label: 'Kids' },
    { type: 'genre', value: 'Entertainment', label: 'Entertainment' },
    { type: 'genre', value: 'Movies', label: 'Movies' },
    { type: 'genre', value: 'Music', label: 'Music' },
    { type: 'genre', value: 'Devotional', label: 'Devotional' },
    { type: 'genre', value: 'Sports', label: 'Sports' },
    { type: 'genre', value: 'News', label: 'News' },
    { type: 'favorites', value: 'favorites', label: 'Favorites' },
  ];

  const activeEpg = activeChannel ? epgSummary[activeChannel.id] || null : null;
  const activeNowProg = activeEpg?.now || null;
  const activeNextProg = activeEpg?.next || null;
  const activeProgressPct = activeNowProg
    ? getProgressPercent(activeNowProg.start, activeNowProg.stop, nowMs)
    : 0;

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] w-full overflow-x-hidden lg:overflow-hidden flex flex-col tv-ambient-bg text-slate-100">
      <Navbar
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        activeCategory={category}
        onToggleCategoryDrawer={() => setCategoryDrawerOpen((v) => !v)}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q && viewMode !== 'live') setViewMode('live');
        }}
        nowMs={nowMs}
        reminderCount={reminders.filter((r) => r.stop > nowMs).length}
        onOpenSettings={() => setSettingsOpen(true)}
        onRefreshPlaylist={() => loadPlaylist(activeSourceId, { refresh: true })}
        refreshing={refreshingPlaylist || switchingSource}
        totalChannels={playlist?.total || 0}
        epgReady={Boolean(epgStatus?.ready)}
        activeSourceId={activeSourceId}
        sources={availableSources}
        onSelectSource={handleSelectSource}
        switchingSource={switchingSource}
      />

      {/* Category / Input Quick-Switcher Drawer */}
      <CategorySidebar
        selected={category}
        onSelect={handleSelectCategory}
        totalChannels={playlist?.total || 0}
        favoritesCount={favoritesList.length}
        recentCount={recentList.length}
        byLanguage={playlist?.byLanguage || {}}
        byGenre={playlist?.byGenre || {}}
        mobileOpen={categoryDrawerOpen}
        onCloseMobile={() => setCategoryDrawerOpen(false)}
      />

      {/* Initial Loading State */}
      {loadingPlaylist && !playlist ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center pb-20 md:pb-6">
          <div className="w-12 h-12 rounded-2xl bg-white/[0.06] backdrop-blur-2xl flex items-center justify-center mb-4 shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
            <Loader2 className="w-5 h-5 text-white/85 animate-spin" />
          </div>
          <h1 className="text-[15px] font-medium tracking-[-0.015em] text-white/95">
            Loading Channel Lineup
          </h1>
          <p className="text-xs text-white/50 mt-1.5 max-w-xs leading-relaxed">
            Refreshing live Indian channels and IST programme schedules...
          </p>
        </div>
      ) : playlistError && !playlist ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center pb-20 md:pb-6">
          <div className="w-12 h-12 rounded-2xl bg-white/[0.05] flex items-center justify-center mb-3.5">
            <AlertCircle className="w-6 h-6 text-amber-300/85" />
          </div>
          <h1 className="text-[15px] font-medium tracking-[-0.015em] text-white/95">
            Server Temporarily Unavailable
          </h1>
          <p className="text-xs text-white/50 mt-1.5 max-w-md leading-relaxed">{playlistError}</p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => loadPlaylist(activeSourceId, { refresh: true })}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-white/90 text-[#090B10] text-xs font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
            {availableSources
              .filter((s) => s.id !== activeSourceId)
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSource(s.id as PlaylistSourceId)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.07] hover:bg-white/[0.13] text-xs font-medium text-white/90 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      s.ok ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  Switch to {s.label}
                </button>
              ))}
          </div>
        </div>
      ) : viewMode === 'guide' ? (
        <TVGuideGrid
          allChannels={allChannels}
          favorites={favoritesSet}
          nowMs={nowMs}
          reminders={reminders}
          onWatchChannel={selectChannel}
          onToggleReminder={toggleReminder}
        />
      ) : viewMode === 'discover' ? (
        <DiscoveryHub
          allChannels={allChannels}
          activeSourceId={activeSourceId}
          nowMs={nowMs}
          reminders={reminders}
          onWatchChannel={selectChannel}
          onToggleReminder={toggleReminder}
        />
      ) : (
        /* LIVE TV OS SHELL */
        <div className="flex-1 flex flex-col min-h-0 lg:overflow-hidden pb-16 md:pb-0">
          {/* Desktop Horizontal Category Pill Bar */}
          <div className="hidden lg:flex shrink-0 px-7 lg:px-11 pb-3.5 items-center gap-1.5 overflow-x-auto no-scrollbar">
            {quickCategoryPills.map((pill) => {
              const active =
                !searchQuery && category.type === pill.type && category.value === pill.value;
              return (
                <button
                  key={`${pill.type}_${pill.value}`}
                  type="button"
                  onClick={() => handleSelectCategory(pill)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-[12px] tracking-[-0.01em] transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                    active
                      ? 'bg-white text-[#090B10] font-semibold shadow-[0_2px_10px_rgba(0,0,0,0.3)]'
                      : 'bg-white/[0.045] hover:bg-white/[0.1] text-white/65 hover:text-white font-medium'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Main Content: Mobile Sticky Player + Tabbed DTH Guide | Desktop Split Stage */}
          <div className="flex-1 flex flex-col xl:flex-row min-h-0 lg:px-11 lg:pb-6 lg:gap-6">
            <main className="flex-1 flex flex-col min-w-0 xl:overflow-y-auto xl:pr-1">
              {/* Pinned Top Player on Mobile Portrait (Unsticks automatically in Mobile Landscape) */}
              <div className="sticky top-0 z-20 bg-[#090B10] lg:static lg:bg-transparent mobile-sticky-player">
                <VideoPlayer
                  channel={activeChannel}
                  epgSummary={activeEpg}
                  allChannels={allChannels}
                  allEpgSummary={epgSummary}
                  activeCategory={category}
                  quickCategories={quickCategoryPills}
                  favorites={favoritesSet}
                  recentIds={recentList}
                  nowMs={nowMs}
                  isFavorite={activeChannel ? favoritesSet.has(activeChannel.id) : false}
                  onToggleFavorite={toggleFavorite}
                  onSelectChannel={selectChannel}
                  onSelectCategory={handleSelectCategory}
                  onPrevChannel={() => zapChannel(-1)}
                  onNextChannel={() => zapChannel(1)}
                  theaterMode={theaterMode}
                  onToggleTheater={() => setTheaterMode((t) => !t)}
                  onRefreshTokens={async () => {
                    await loadPlaylist(activeSourceId, { refresh: true, silent: true });
                  }}
                  onQuickPlayGlobalTest={handleQuickPlayGlobalTest}
                  activeSourceId={activeSourceId}
                  sources={availableSources}
                  onSelectSource={handleSelectSource}
                />
              </div>

              {/* Mobile Compact Now/Next Info Strip directly under Player */}
              {activeChannel && (
                <div className="sm:hidden px-4 py-3 bg-white/[0.03] backdrop-blur-xl">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[11px] font-medium text-white/45 tabular-nums shrink-0">
                        CH {activeChannel.channelNo}
                      </span>
                      <span className="text-[13px] font-medium tracking-[-0.01em] text-white/95 truncate">
                        {activeChannel.name}
                      </span>
                      {activeChannel.isHD && (
                        <span className="px-1.5 py-0.5 rounded bg-white/[0.08] text-white/75 text-[9px] font-semibold shrink-0">
                          HD
                        </span>
                      )}
                    </div>
                    {activeNowProg && (
                      <span className="text-[11px] font-medium text-emerald-400 tabular-nums shrink-0">
                        {formatRemaining(activeNowProg.stop, nowMs)}
                      </span>
                    )}
                  </div>

                  {activeNowProg ? (
                    <div className="mt-1.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-white/90 font-medium truncate">
                          {activeNowProg.title}
                        </span>
                        <span className="text-[10px] text-white/45 tabular-nums shrink-0">
                          {formatTimeIST(activeNowProg.start)}
                        </span>
                      </div>
                      <div className="w-full h-[2px] rounded-full bg-white/[0.12] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-white/90"
                          style={{ width: `${activeProgressPct}%` }}
                        />
                      </div>
                      {activeNextProg && (
                        <p className="text-[11px] text-white/45 truncate">
                          <span className="text-white/65 tabular-nums">
                            Next {formatTimeIST(activeNextProg.start)}
                          </span>{' '}
                          · <span className="text-white/80">{activeNextProg.title}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-[11px] text-white/45 mt-1">
                      {activeChannel.language} · {activeChannel.genre}
                    </p>
                  )}
                </div>
              )}

              {/* Mobile Scrollable Category Chips */}
              <div className="flex lg:hidden items-center gap-1.5 px-4 py-2.5 overflow-x-auto no-scrollbar bg-[#090B10]/85">
                {quickCategoryPills.map((pill) => {
                  const active =
                    !searchQuery && category.type === pill.type && category.value === pill.value;
                  return (
                    <button
                      key={`mob_${pill.type}_${pill.value}`}
                      type="button"
                      onClick={() => handleSelectCategory(pill)}
                      className={`shrink-0 min-h-[36px] px-3.5 rounded-full text-xs transition-all duration-150 ${
                        active
                          ? 'bg-white text-[#090B10] font-semibold'
                          : 'bg-white/[0.05] text-white/70 hover:text-white font-medium'
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>

              {/* Mobile Section Switcher (Channels | Schedule | Quick Zap) */}
              <div className="xl:hidden px-4 pt-3">
                <div className="grid grid-cols-3 p-1 rounded-full bg-white/[0.05] text-xs">
                  <button
                    type="button"
                    onClick={() => setMobilePanel('channels')}
                    className={`min-h-[36px] rounded-full transition-all duration-150 ${
                      mobilePanel === 'channels'
                        ? 'bg-white text-[#090B10] font-semibold'
                        : 'text-white/60 hover:text-white font-medium'
                    }`}
                  >
                    Channels ({categoryChannels.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobilePanel('schedule')}
                    className={`min-h-[36px] rounded-full transition-all duration-150 ${
                      mobilePanel === 'schedule'
                        ? 'bg-white text-[#090B10] font-semibold'
                        : 'text-white/60 hover:text-white font-medium'
                    }`}
                  >
                    Schedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobilePanel('dock')}
                    className={`min-h-[36px] rounded-full transition-all duration-150 ${
                      mobilePanel === 'dock'
                        ? 'bg-white text-[#090B10] font-semibold'
                        : 'text-white/60 hover:text-white font-medium'
                    }`}
                  >
                    Quick Zap
                  </button>
                </div>
              </div>

              {/* Mobile Panel Views (< xl) */}
              <div className="xl:hidden px-4 pt-3.5 pb-4">
                {mobilePanel === 'channels' && !theaterMode && (
                  <ChannelList
                    channels={categoryChannels}
                    activeChannel={activeChannel}
                    onSelectChannel={selectChannel}
                    category={
                      searchQuery.trim()
                        ? { type: 'all', value: 'search', label: `Search: "${searchQuery.trim()}"` }
                        : category
                    }
                    subFilter={subFilter}
                    onSubFilterChange={setSubFilter}
                    hdOnly={hdOnly}
                    onHdOnlyChange={setHdOnly}
                    epgOnly={epgOnly}
                    onEpgOnlyChange={setEpgOnly}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    epgSummary={epgSummary}
                    favorites={favoritesSet}
                    onToggleFavorite={toggleFavorite}
                    nowMs={nowMs}
                  />
                )}

                {mobilePanel === 'schedule' && (
                  <NowNextSchedule
                    channel={activeChannel}
                    nowMs={nowMs}
                    reminders={reminders}
                    onToggleReminder={toggleReminder}
                    onOpenFullGuide={() => setViewMode('guide')}
                  />
                )}

                {mobilePanel === 'dock' && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {dockChannels.map((ch) => {
                      const isActive = activeChannel?.id === ch.id;
                      const epg = epgSummary[ch.id];
                      const nowProg = epg?.now || null;
                      const pct = nowProg
                        ? getProgressPercent(nowProg.start, nowProg.stop, nowMs)
                        : 0;
                      return (
                        <button
                          key={`mob_dock_${ch.id}`}
                          type="button"
                          onClick={() => selectChannel(ch)}
                          className={`rounded-2xl p-3.5 text-left transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                            isActive
                              ? 'bg-white/[0.11] ring-1 ring-inset ring-white/75'
                              : 'bg-white/[0.04] hover:bg-white/[0.075]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
                            <div className="flex items-center gap-1.5">
                              {isActive && (
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              )}
                              <span className="text-[10px] font-medium text-white/45 tabular-nums">
                                {ch.channelNo}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-medium tracking-[-0.01em] text-white/95 truncate">
                              {ch.name}
                            </p>
                            {ch.isHD && (
                              <span className="px-1.5 py-0.5 rounded bg-white/[0.08] text-white/70 text-[9px] font-semibold shrink-0">
                                HD
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[11px] truncate mt-0.5 ${
                              nowProg ? 'text-white/65' : 'text-white/45'
                            }`}
                          >
                            {nowProg ? nowProg.title : `${ch.language} · ${ch.genre}`}
                          </p>
                          {nowProg && (
                            <div className="w-full h-[2px] rounded-full bg-white/[0.12] overflow-hidden mt-2.5">
                              <div
                                className="h-full rounded-full bg-white/90"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Desktop Floating Frosted-Glass Channel Dock (xl+) */}
              {dockChannels.length > 0 && (
                <section className="hidden xl:block mt-5">
                  <div className="flex items-center justify-between px-1 mb-2.5">
                    <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/50">
                      Quick Zap Dock
                    </span>
                    <span className="text-[11px] font-medium text-white/40 tabular-nums">
                      {dockChannels.length} channels
                    </span>
                  </div>
                  <div className="rounded-3xl bg-white/[0.03] backdrop-blur-2xl p-3 overflow-x-auto no-scrollbar">
                    <div className="flex items-center gap-3">
                      {dockChannels.map((ch) => {
                        const isActive = activeChannel?.id === ch.id;
                        const epg = epgSummary[ch.id];
                        const nowProg = epg?.now || null;
                        const pct = nowProg
                          ? getProgressPercent(nowProg.start, nowProg.stop, nowMs)
                          : 0;

                        return (
                          <button
                            key={`dock_${ch.id}`}
                            type="button"
                            onClick={() => selectChannel(ch)}
                            className={`group shrink-0 w-[160px] rounded-2xl p-3 text-left transition-all duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-white/65 ${
                              isActive
                                ? 'bg-white/[0.12] ring-1 ring-inset ring-white/80 scale-[1.02]'
                                : 'bg-white/[0.04] hover:bg-white/[0.08] hover:scale-[1.02]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-2.5">
                              <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
                              <div className="flex items-center gap-1.5">
                                {isActive && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                )}
                                <span className="text-[10px] font-medium text-white/45 tabular-nums">
                                  {ch.channelNo}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-medium tracking-[-0.01em] text-white/95 truncate">
                                {ch.name}
                              </p>
                              {ch.isHD && (
                                <span className="px-1.5 py-0.5 rounded bg-white/[0.08] text-white/70 text-[9px] font-semibold shrink-0">
                                  HD
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-[11px] truncate mt-0.5 ${
                                nowProg ? 'text-white/65' : 'text-white/45'
                              }`}
                            >
                              {nowProg ? nowProg.title : `${ch.language} · ${ch.genre}`}
                            </p>
                            {nowProg && (
                              <div className="w-full h-[2px] rounded-full bg-white/[0.12] overflow-hidden mt-2.5">
                                <div
                                  className="h-full rounded-full bg-white/90"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              )}

              {/* Desktop Active Channel Now/Next & Schedule (xl+) */}
              <div className="hidden xl:block mt-5 pb-2">
                <NowNextSchedule
                  channel={activeChannel}
                  nowMs={nowMs}
                  reminders={reminders}
                  onToggleReminder={toggleReminder}
                  onOpenFullGuide={() => setViewMode('guide')}
                />
              </div>
            </main>

            {/* Desktop Right Channel Roster (xl+) */}
            {!theaterMode && (
              <div className="hidden xl:flex h-full shrink-0">
                <ChannelList
                  channels={categoryChannels}
                  activeChannel={activeChannel}
                  onSelectChannel={selectChannel}
                  category={
                    searchQuery.trim()
                      ? { type: 'all', value: 'search', label: `Search: "${searchQuery.trim()}"` }
                      : category
                  }
                  subFilter={subFilter}
                  onSubFilterChange={setSubFilter}
                  hdOnly={hdOnly}
                  onHdOnlyChange={setHdOnly}
                  epgOnly={epgOnly}
                  onEpgOnlyChange={setEpgOnly}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  epgSummary={epgSummary}
                  favorites={favoritesSet}
                  onToggleFavorite={toggleFavorite}
                  nowMs={nowMs}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Thumb-Friendly Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#090B10]/90 backdrop-blur-2xl grid grid-cols-4 px-2 shadow-[0_-8px_24px_rgba(0,0,0,0.45)]"
      >
        <button
          type="button"
          onClick={() => setViewMode('live')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            viewMode === 'live' ? 'text-white font-semibold' : 'text-white/45 hover:text-white/80'
          }`}
        >
          <Tv className="w-[18px] h-[18px]" />
          <span>Live TV</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('guide')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            viewMode === 'guide' ? 'text-white font-semibold' : 'text-white/45 hover:text-white/80'
          }`}
        >
          <CalendarClock className="w-[18px] h-[18px]" />
          <span>TV Guide</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('discover')}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            viewMode === 'discover' ? 'text-white font-semibold' : 'text-white/45 hover:text-white/80'
          }`}
        >
          <Film className="w-[18px] h-[18px]" />
          <span>Shows</span>
        </button>
        <button
          type="button"
          onClick={() => setCategoryDrawerOpen(true)}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
            categoryDrawerOpen ? 'text-white font-semibold' : 'text-white/45 hover:text-white/80'
          }`}
        >
          <Layers className="w-[18px] h-[18px]" />
          <span>Browse</span>
        </button>
      </nav>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        activeSourceId={activeSourceId}
        sources={availableSources}
        onSelectSource={(srcId) => {
          handleSelectSource(srcId);
          setSettingsOpen(false);
        }}
        onRefreshPlaylist={() => loadPlaylist(activeSourceId, { refresh: true })}
        refreshing={refreshingPlaylist || switchingSource}
        tokenExpiry={playlist?.tokenExpiry || null}
        totalChannels={playlist?.total || 0}
        epgStatus={epgStatus}
        reminders={reminders}
        onDeleteReminder={(id) => setReminders((prev) => prev.filter((r) => r.id !== id))}
        onWatchChannelId={(chId) => {
          const ch = allChannels.find((c) => c.id === chId);
          if (ch) selectChannel(ch);
        }}
        nowMs={nowMs}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
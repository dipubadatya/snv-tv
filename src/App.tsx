
// import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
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
// import { fetchAndParseClientFallback } from './utils/playlistFetcher';
// import { useTVNavigation } from './utils/tvNavigation';

// const LS_FAVS = 'jiostb_favorites_v1';
// const LS_RECENT = 'jiostb_recent_v1';
// const LS_REMINDERS = 'jiostb_reminders_v1';
// const LS_LAST_CH = 'jiostb_last_ch_v1';
// const LS_SOURCE_ID = 'jiostb_source_id_v3';

// const DEFAULT_SOURCES_FALLBACK: PlaylistSourceInfo[] = [
//   { id: 's1', label: 'S1', name: 'Server 1', subtitle: 'SNV-Prime+', ok: true, count: 0 },
//   { id: 's2', label: 'S2', name: 'Server 2', subtitle: 'SNV-Ultra', ok: true, count: 0 },
//   { id: 's3', label: 'S3', name: 'Server 3', subtitle: 'Auto-Master', ok: true, count: 0 },
//   { id: 'f1', label: 'FREE 1', name: 'Free TV', subtitle: 'India FTA', ok: true, count: 0 },
//   { id: 'f2', label: 'FREE 2', name: 'Free TV+', subtitle: 'Hindi Live', ok: true, count: 0 },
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
//     localStorage.removeItem('jiostb_m3u_url_v1');
//     localStorage.removeItem('jiostb_m3u_urls_v2');
//     const saved = localStorage.getItem(LS_SOURCE_ID);
//     if (saved === 'freetv') return 'f1';
//     if (
//       saved === 's1' ||
//       saved === 's2' ||
//       saved === 's3' ||
//       saved === 'f1' ||
//       saved === 'f2' ||
//       saved === 'all'
//     ) {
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
//         let data: PlaylistResponse;
//         if (!res.ok) {
//           try {
//             data = await fetchAndParseClientFallback(targetSource);
//             if (!data.channels.length) throw new Error(body.error || `HTTP ${res.status}`);
//           } catch {
//             throw new Error(body.error || `HTTP ${res.status}`);
//           }
//         } else {
//           data = body as PlaylistResponse;
//         }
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

//   useEffect(() => {
//     loadPlaylist(activeSourceId, { refresh: false, autoFallback: true, silent: true });
//     const epgInterval = window.setInterval(loadEpgSummary, 2 * 60 * 1000);
//     return () => window.clearInterval(epgInterval);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, []);

//   useEffect(() => {
//     if (playlist?.channels?.length) {
//       loadEpgSummary();
//     }
//   }, [playlist?.activeSourceId, playlist?.fetchedAt, playlist?.channels?.length, loadEpgSummary]);

//   const allChannels = useMemo(() => {
//     const raw = playlist?.channels || [];
//     const used = new Set<number>();
//     for (const ch of raw) {
//       if (typeof ch.channelNumber === 'number' && ch.channelNumber > 0) {
//         used.add(ch.channelNumber);
//       }
//     }
//     return raw.map((ch, idx) => {
//       if (typeof ch.channelNumber === 'number' && ch.channelNumber > 0) {
//         return ch.channelNo === ch.channelNumber ? ch : { ...ch, channelNo: ch.channelNumber };
//       }
//       let fallback = idx + 1;
//       while (used.has(fallback)) fallback++;
//       used.add(fallback);
//       return { ...ch, channelNumber: fallback, channelNo: fallback };
//     });
//   }, [playlist]);

//   const channelByNumberMap = useMemo(() => {
//     const map = new Map<number, Channel>();
//     for (const ch of allChannels) {
//       const n = ch.channelNumber;
//       if (n > 0 && !map.has(n)) {
//         map.set(n, ch);
//       }
//     }
//     return map;
//   }, [allChannels]);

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

//   const [dialBuffer, setDialBuffer] = useState<string>('');
//   const [dialStatus, setDialStatus] = useState<'typing' | 'not_found'>('typing');
//   const dialBufferRef = useRef<string>('');
//   const dialTimerRef = useRef<number | null>(null);
//   const dialClearTimerRef = useRef<number | null>(null);

//   const clearDialTimers = useCallback(() => {
//     if (dialTimerRef.current !== null) {
//       window.clearTimeout(dialTimerRef.current);
//       dialTimerRef.current = null;
//     }
//     if (dialClearTimerRef.current !== null) {
//       window.clearTimeout(dialClearTimerRef.current);
//       dialClearTimerRef.current = null;
//     }
//   }, []);

//   useEffect(() => {
//     return () => clearDialTimers();
//   }, [clearDialTimers]);

//   const commitNumericDial = useCallback(
//     (raw: string) => {
//       clearDialTimers();
//       if (!raw) return;
//       const num = parseInt(raw, 10);
//       const matched = num > 0 ? channelByNumberMap.get(num) || null : null;
//       if (matched) {
//         dialBufferRef.current = '';
//         setDialBuffer('');
//         setDialStatus('typing');
//         selectChannel(matched);
//       } else {
//         setDialStatus('not_found');
//         dialClearTimerRef.current = window.setTimeout(() => {
//           dialBufferRef.current = '';
//           setDialBuffer('');
//           setDialStatus('typing');
//         }, 1500);
//       }
//     },
//     [clearDialTimers, channelByNumberMap, selectChannel]
//   );

//   const handleDigitInput = useCallback(
//     (digit: string) => {
//       if (dialClearTimerRef.current !== null) {
//         window.clearTimeout(dialClearTimerRef.current);
//         dialClearTimerRef.current = null;
//       }
//       if (dialTimerRef.current !== null) {
//         window.clearTimeout(dialTimerRef.current);
//         dialTimerRef.current = null;
//       }

//       const prev = dialStatus === 'not_found' ? '' : dialBufferRef.current;
//       const next = prev.length >= 4 ? prev : prev + digit;
//       dialBufferRef.current = next;
//       setDialBuffer(next);
//       setDialStatus('typing');

//       dialTimerRef.current = window.setTimeout(() => {
//         commitNumericDial(dialBufferRef.current);
//       }, 1800);
//     },
//     [commitNumericDial, dialStatus]
//   );

//   const handleConfirmNumericDial = useCallback(() => {
//     if (!dialBufferRef.current) return;
//     commitNumericDial(dialBufferRef.current);
//   }, [commitNumericDial]);

//   const handleCancelNumericDial = useCallback(
//     (mode: 'backspace' | 'cancel') => {
//       clearDialTimers();
//       if (mode === 'cancel' || dialStatus === 'not_found' || dialBufferRef.current.length <= 1) {
//         dialBufferRef.current = '';
//         setDialBuffer('');
//         setDialStatus('typing');
//         return;
//       }
//       const next = dialBufferRef.current.slice(0, -1);
//       dialBufferRef.current = next;
//       setDialBuffer(next);
//       setDialStatus('typing');
//       dialTimerRef.current = window.setTimeout(() => {
//         commitNumericDial(dialBufferRef.current);
//       }, 1800);
//     },
//     [clearDialTimers, commitNumericDial, dialStatus]
//   );

//   const handleRemoteBack = useCallback(() => {
//     const backEvent = new CustomEvent('snv-tv-back', { cancelable: true });
//     window.dispatchEvent(backEvent);
//     if (backEvent.defaultPrevented) return;

//     if (settingsOpen) {
//       setSettingsOpen(false);
//       return;
//     }
//     if (categoryDrawerOpen) {
//       setCategoryDrawerOpen(false);
//       return;
//     }
//     if (viewMode !== 'live') {
//       setViewMode('live');
//     }
//   }, [settingsOpen, categoryDrawerOpen, viewMode]);

//   useTVNavigation({
//     onBack: handleRemoteBack,
//     onChannelSurf: zapChannel,
//     onToggleGuide: () => setViewMode((m) => (m === 'guide' ? 'live' : 'guide')),
//     onDigitInput: handleDigitInput,
//     isNumericDialActive: () => dialBufferRef.current.length > 0,
//     onConfirmNumericDial: handleConfirmNumericDial,
//     onCancelNumericDial: handleCancelNumericDial,
//   });

//   const dialNum = dialBuffer ? parseInt(dialBuffer, 10) : 0;
//   const dialPreviewChannel = dialNum > 0 ? channelByNumberMap.get(dialNum) || null : null;
//   const dialIsInvalid = Boolean(dialBuffer) && (dialStatus === 'not_found' || !dialPreviewChannel);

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
//     { type: 'language', value: 'Telugu', label: 'Telugu' },
//     { type: 'genre', value: 'Kids', label: 'Kids' },
//     { type: 'genre', value: 'Entertainment', label: 'Entertainment' },
//     { type: 'genre', value: 'Movies', label: 'Movies' },
//     { type: 'genre', value: 'Music', label: 'Music' },
//     { type: 'genre', value: 'Infotainment', label: 'Infotainment' },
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
//         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center pb-24 md:pb-6">
//           <div className="w-13 h-13 rounded-2xl border border-white/[0.16] bg-[#222120]/70 backdrop-blur-2xl flex items-center justify-center mb-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_32px_rgba(0,0,0,0.5)]">
//             <Loader2 className="w-5 h-5 text-white/90 animate-spin" />
//           </div>
//           <h1 className="text-[15.5px] font-semibold tracking-[-0.015em] text-white/95">
//             Loading Channel Lineup
//           </h1>
//           <p className="text-[12.5px] text-white/55 mt-1.5 max-w-xs leading-relaxed">
//             Syncing live Indian channels and IST programme schedules...
//           </p>
//         </div>
//       ) : playlistError && !playlist ? (
//         <div className="flex-1 flex flex-col items-center justify-center p-6 text-center pb-24 md:pb-6">
//           <div className="w-13 h-13 rounded-2xl border border-amber-300/20 bg-[#222120]/75 backdrop-blur-2xl flex items-center justify-center mb-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
//             <AlertCircle className="w-6 h-6 text-amber-300" />
//           </div>
//           <h1 className="text-[15.5px] font-semibold tracking-[-0.015em] text-white/95">
//             Server Temporarily Unavailable
//           </h1>
//           <p className="text-[12.5px] text-white/55 mt-1.5 max-w-md leading-relaxed">{playlistError}</p>
//           <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
//             <button
//               type="button"
//               onClick={() => loadPlaylist(activeSourceId, { refresh: true })}
//               className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white hover:bg-white/90 text-[#141312] text-xs font-semibold shadow-[0_4px_16px_rgba(255,255,255,0.22)] transition-all duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
//             >
//               <RefreshCw className="w-3.5 h-3.5" />
//               Retry
//             </button>
//             {availableSources
//               .filter((s) => s.id !== activeSourceId)
//               .map((s) => (
//                 <button
//                   key={s.id}
//                   type="button"
//                   onClick={() => handleSelectSource(s.id as PlaylistSourceId)}
//                   className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/[0.15] bg-[#222120]/70 hover:bg-white/[0.14] text-xs font-medium text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl transition-all duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
//                 >
//                   <span
//                     className={`w-1.5 h-1.5 rounded-full ${s.ok
//                       ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
//                       : 'bg-amber-400'
//                       }`}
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
//         /* LIVE TV CINEMA SHELL */
//         <div className="flex-1 flex flex-col min-h-0 lg:overflow-hidden pb-20 md:pb-0">
//           {/* Desktop Horizontal Category Pill Bar */}
//           <div
//             data-nav-zone="categories"
//             className="hidden lg:flex shrink-0 max-w-[1920px] w-full mx-auto px-6 lg:px-10 pb-3.5 items-center gap-1.5 overflow-x-auto no-scrollbar"
//           >
//             {quickCategoryPills.map((pill) => {
//               const active =
//                 !searchQuery && category.type === pill.type && category.value === pill.value;
//               return (
//                 <button
//                   key={`${pill.type}_${pill.value}`}
//                   type="button"
//                   onClick={() => handleSelectCategory(pill)}
//                   className={`shrink-0 px-4 py-1.5 rounded-full text-[12px] tracking-[-0.01em] transition-all duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${active
//                     ? 'bg-white text-[#141312] font-semibold shadow-[0_3px_14px_rgba(255,255,255,0.25)]'
//                     : 'border border-white/[0.1] bg-[#222120]/55 hover:bg-white/[0.12] hover:border-white/[0.18] text-white/70 hover:text-white font-medium backdrop-blur-xl'
//                     }`}
//                 >
//                   {pill.label}
//                 </button>
//               );
//             })}
//           </div>

//           {/* Main Content: Mobile Sticky Player + Tabbed Guide | Desktop Split Stage */}
//           <div className="flex-1 flex flex-col xl:flex-row min-h-0 max-w-[1920px] w-full mx-auto lg:px-10 lg:pb-6 lg:gap-6">
//             <main className="flex-1 flex flex-col min-w-0 xl:overflow-y-auto xl:pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
//               {/* Pinned Top Player on Mobile Portrait (Unsticks automatically in Mobile Landscape) */}
//               <div className="sticky top-0 z-20 bg-[#141312] lg:static lg:bg-transparent mobile-sticky-player">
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
//                 <div className="sm:hidden px-4 py-3 border-b border-white/[0.08] bg-[#222120]/65 backdrop-blur-2xl">
//                   <div className="flex items-center justify-between gap-2">
//                     <div className="flex items-center gap-2 min-w-0">
//                       <span className="text-[11px] font-semibold text-white/45 tabular-nums shrink-0">
//                         CH {activeChannel.channelNo}
//                       </span>
//                       <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-white/95 truncate">
//                         {activeChannel.name}
//                       </span>
//                       {activeChannel.isHD && (
//                         <span className="px-1.5 py-0.5 rounded-md border border-white/[0.15] bg-white/[0.08] text-white/85 text-[9px] font-semibold shrink-0">
//                           HD
//                         </span>
//                       )}
//                     </div>
//                     {activeNowProg && (
//                       <span className="text-[11px] font-semibold text-emerald-400 tabular-nums shrink-0">
//                         {formatRemaining(activeNowProg.stop, nowMs)}
//                       </span>
//                     )}
//                   </div>

//                   {activeNowProg ? (
//                     <div className="mt-1.5 space-y-1.5">
//                       <div className="flex items-center justify-between gap-2 text-xs">
//                         <span className="text-white/90 font-medium truncate">
//                           {activeNowProg.title}
//                         </span>
//                         <span className="text-[10.5px] text-white/45 tabular-nums shrink-0">
//                           {formatTimeIST(activeNowProg.start)}
//                         </span>
//                       </div>
//                       <div className="w-full h-[2.5px] rounded-full bg-white/[0.12] overflow-hidden">
//                         <div
//                           className="h-full rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)]"
//                           style={{ width: `${activeProgressPct}%` }}
//                         />
//                       </div>
//                       {activeNextProg && (
//                         <p className="text-[11px] text-white/50 truncate">
//                           <span className="text-white/70 font-medium tabular-nums">
//                             Next {formatTimeIST(activeNextProg.start)}
//                           </span>{' '}
//                           · <span className="text-white/85">{activeNextProg.title}</span>
//                         </p>
//                       )}
//                     </div>
//                   ) : (
//                     <p className="text-[11px] text-white/50 mt-1">
//                       {activeChannel.language} · {activeChannel.genre}
//                     </p>
//                   )}
//                 </div>
//               )}

//               {/* Mobile Scrollable Category Chips */}
//               <div
//                 data-nav-zone="categories"
//                 className="flex lg:hidden items-center gap-1.5 px-3.5 py-2.5 overflow-x-auto no-scrollbar border-b border-white/[0.06] bg-[#141312]/60 backdrop-blur-xl"
//               >
//                 {quickCategoryPills.map((pill) => {
//                   const active =
//                     !searchQuery && category.type === pill.type && category.value === pill.value;
//                   return (
//                     <button
//                       key={`mob_${pill.type}_${pill.value}`}
//                       type="button"
//                       onClick={() => handleSelectCategory(pill)}
//                       className={`shrink-0 h-8 px-3.5 rounded-full text-[11.5px] tracking-[-0.01em] transition-all duration-150 active:scale-95 ${active
//                         ? 'bg-white text-[#141312] font-semibold shadow-[0_2px_10px_rgba(255,255,255,0.2)]'
//                         : 'border border-white/[0.1] bg-[#222120]/65 text-white/75 hover:text-white font-medium'
//                         }`}
//                     >
//                       {pill.label}
//                     </button>
//                   );
//                 })}
//               </div>

//               {/* Mobile Section Switcher (Channels | Schedule | Quick Zap) */}
//               <div className="xl:hidden px-3.5 pt-3">
//                 <div className="grid grid-cols-3 p-1 rounded-full border border-white/[0.12] bg-[#222120]/70 backdrop-blur-2xl text-[11.5px] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
//                   <button
//                     type="button"
//                     onClick={() => setMobilePanel('channels')}
//                     className={`h-8 rounded-full transition-all duration-150 ${mobilePanel === 'channels'
//                       ? 'bg-white text-[#141312] font-semibold shadow-sm'
//                       : 'text-white/65 hover:text-white font-medium'
//                       }`}
//                   >
//                     Channels ({categoryChannels.length})
//                   </button>
//                   <button
//                     type="button"
//                     onClick={() => setMobilePanel('schedule')}
//                     className={`h-8 rounded-full transition-all duration-150 ${mobilePanel === 'schedule'
//                       ? 'bg-white text-[#141312] font-semibold shadow-sm'
//                       : 'text-white/65 hover:text-white font-medium'
//                       }`}
//                   >
//                     Schedule
//                   </button>
//                   <button
//                     type="button"
//                     onClick={() => setMobilePanel('dock')}
//                     className={`h-8 rounded-full transition-all duration-150 ${mobilePanel === 'dock'
//                       ? 'bg-white text-[#141312] font-semibold shadow-sm'
//                       : 'text-white/65 hover:text-white font-medium'
//                       }`}
//                   >
//                     Quick Zap
//                   </button>
//                 </div>
//               </div>

//               {/* Mobile Panel Views (< xl) */}
//               <div className="xl:hidden px-3.5 pt-3.5 pb-4">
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
//                   <div
//                     data-nav-zone="dock"
//                     className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3"
//                   >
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
//                           type="button"
//                           onClick={() => selectChannel(ch)}
//                           className={`rounded-2xl p-3.5 text-left border transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${isActive
//                             ? 'currently-playing border-white/75 bg-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-6px_rgba(0,0,0,0.5)]'
//                             : 'border-white/[0.1] bg-[#222120]/60 hover:bg-white/[0.1] hover:border-white/[0.18]'
//                             }`}
//                         >
//                           <div className="flex items-center justify-between gap-2 mb-2.5">
//                             <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
//                             <div className="flex items-center gap-1.5">
//                               {isActive && (
//                                 <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
//                               )}
//                               <span className="text-[10.5px] font-semibold text-white/45 tabular-nums">
//                                 {ch.channelNumber ?? ch.channelNo}
//                               </span>
//                             </div>
//                           </div>
//                           <div className="flex items-center gap-1.5">
//                             <p className="text-[12.5px] font-semibold tracking-[-0.01em] text-white/95 truncate">
//                               {ch.name}
//                             </p>
//                             {ch.isHD && (
//                               <span className="px-1.5 py-0.5 rounded-md border border-white/[0.14] bg-white/[0.08] text-white/80 text-[9px] font-semibold shrink-0">
//                                 HD
//                               </span>
//                             )}
//                           </div>
//                           <p
//                             className={`text-[11px] truncate mt-0.5 ${nowProg ? 'text-white/70' : 'text-white/45'
//                               }`}
//                           >
//                             {nowProg ? nowProg.title : `${ch.language} · ${ch.genre}`}
//                           </p>
//                           {nowProg && (
//                             <div className="w-full h-[2.5px] rounded-full bg-white/[0.12] overflow-hidden mt-2.5">
//                               <div
//                                 className="h-full rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)]"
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
//                 <section data-nav-zone="dock" className="hidden xl:block mt-5">
//                   <div className="flex items-center justify-between px-1 mb-2.5">
//                     <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/50">
//                       Quick Zap Dock
//                     </span>
//                     <span className="text-[11px] font-medium text-white/45 tabular-nums">
//                       {dockChannels.length} channels
//                     </span>
//                   </div>
//                   <div className="rounded-[24px] border border-white/[0.13] bg-[#222120]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_14px_34px_-10px_rgba(0,0,0,0.5)] backdrop-blur-3xl p-3 overflow-x-auto no-scrollbar">
//                     <div className="flex items-center gap-3">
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
//                             type="button"
//                             onClick={() => selectChannel(ch)}
//                             className={`group shrink-0 w-[166px] rounded-2xl p-3 text-left border transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/65 ${isActive
//                               ? 'currently-playing border-white/80 bg-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_10px_24px_-6px_rgba(0,0,0,0.5)] scale-[1.02]'
//                               : 'border-white/[0.09] bg-white/[0.04] hover:bg-white/[0.1] hover:border-white/[0.18] hover:scale-[1.02]'
//                               }`}
//                           >
//                             <div className="flex items-center justify-between gap-2 mb-2.5">
//                               <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
//                               <div className="flex items-center gap-1.5">
//                                 {isActive && (
//                                   <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
//                                 )}
//                                 <span className="text-[10.5px] font-semibold text-white/45 tabular-nums">
//                                   {ch.channelNumber ?? ch.channelNo}
//                                 </span>
//                               </div>
//                             </div>
//                             <div className="flex items-center gap-1.5">
//                               <p className="text-[12.5px] font-semibold tracking-[-0.01em] text-white/95 truncate">
//                                 {ch.name}
//                               </p>
//                               {ch.isHD && (
//                                 <span className="px-1.5 py-0.5 rounded-md border border-white/[0.14] bg-white/[0.08] text-white/80 text-[9px] font-semibold shrink-0">
//                                   HD
//                                 </span>
//                               )}
//                             </div>
//                             <p
//                               className={`text-[11px] truncate mt-0.5 ${nowProg ? 'text-white/70' : 'text-white/45'
//                                 }`}
//                             >
//                               {nowProg ? nowProg.title : `${ch.language} · ${ch.genre}`}
//                             </p>
//                             {nowProg && (
//                               <div className="w-full h-[2.5px] rounded-full bg-white/[0.12] overflow-hidden mt-2.5">
//                                 <div
//                                   className="h-full rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.75)]"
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
//               <div data-nav-zone="dock" className="hidden xl:block mt-5 pb-2">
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

//       {/* Floating Glass Mobile Bottom Navigation Dock */}
//       <nav
//         aria-label="Mobile Navigation"
//         className="md:hidden fixed bottom-3 inset-x-3 z-40 h-14 rounded-full border border-white/[0.18] bg-[#222120]/82 backdrop-blur-3xl grid grid-cols-4 px-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_14px_36px_rgba(0,0,0,0.65)]"
//       >
//         <button
//           type="button"
//           onClick={() => setViewMode('live')}
//           className={`flex flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] transition-all duration-150 ${viewMode === 'live'
//             ? 'text-white font-semibold'
//             : 'text-white/50 hover:text-white/85 font-medium'
//             }`}
//         >
//           <Tv className={`w-[17px] h-[17px] ${viewMode === 'live' ? 'text-white' : ''}`} />
//           <span>Live TV</span>
//         </button>
//         <button
//           type="button"
//           onClick={() => setViewMode('guide')}
//           className={`flex flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] transition-all duration-150 ${viewMode === 'guide'
//             ? 'text-white font-semibold'
//             : 'text-white/50 hover:text-white/85 font-medium'
//             }`}
//         >
//           <CalendarClock className={`w-[17px] h-[17px] ${viewMode === 'guide' ? 'text-white' : ''}`} />
//           <span>Guide</span>
//         </button>
//         <button
//           type="button"
//           onClick={() => setViewMode('discover')}
//           className={`flex flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] transition-all duration-150 ${viewMode === 'discover'
//             ? 'text-white font-semibold'
//             : 'text-white/50 hover:text-white/85 font-medium'
//             }`}
//         >
//           <Film className={`w-[17px] h-[17px] ${viewMode === 'discover' ? 'text-white' : ''}`} />
//           <span>Shows</span>
//         </button>
//         <button
//           type="button"
//           onClick={() => setCategoryDrawerOpen(true)}
//           className={`flex flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] transition-all duration-150 ${categoryDrawerOpen
//             ? 'text-white font-semibold'
//             : 'text-white/50 hover:text-white/85 font-medium'
//             }`}
//         >
//           <Layers className={`w-[17px] h-[17px] ${categoryDrawerOpen ? 'text-white' : ''}`} />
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

//       {/* Numeric Remote Channel Dial OSD Overlay */}
//       {dialBuffer && (
//         <div
//           role="status"
//           aria-live="polite"
//           className={`pointer-events-none fixed top-20 right-4 sm:right-6 lg:right-10 z-50 min-w-[230px] max-w-[320px] rounded-2xl border px-4 py-3 backdrop-blur-2xl shadow-[0_18px_48px_-10px_rgba(0,0,0,0.85)] transition-all duration-150 ${
//             dialIsInvalid
//               ? 'border-amber-400/60 bg-[#2a1914]/92 shadow-[0_0_24px_rgba(251,191,36,0.22)]'
//               : 'border-[#00ff88]/55 bg-[#121715]/92 shadow-[0_0_24px_rgba(0,255,136,0.22)]'
//           }`}
//         >
//           <div className="flex items-center justify-between gap-3">
//             <span
//               className={`font-mono text-2xl sm:text-3xl font-bold tracking-wider tabular-nums ${
//                 dialIsInvalid
//                   ? 'text-amber-300'
//                   : 'text-[#00ff88] drop-shadow-[0_0_10px_rgba(0,255,136,0.55)]'
//               }`}
//             >
//               #{dialBuffer}
//             </span>
//             <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-white/45">
//               {dialIsInvalid ? 'Invalid' : 'Enter · Tune'}
//             </span>
//           </div>

//           {dialPreviewChannel ? (
//             <div className="mt-2.5 flex items-center gap-2.5 border-t border-white/[0.08] pt-2.5">
//               <ChannelLogo
//                 src={dialPreviewChannel.logo}
//                 name={dialPreviewChannel.name}
//                 size="sm"
//               />
//               <div className="min-w-0 flex-1">
//                 <p className="truncate text-[13.5px] font-semibold text-white">
//                   {dialPreviewChannel.name}
//                 </p>
//                 <p className="truncate text-[11px] text-white/55">
//                   {epgSummary[dialPreviewChannel.id]?.now?.title ||
//                     `${dialPreviewChannel.language} · ${dialPreviewChannel.genre}`}
//                 </p>
//               </div>
//             </div>
//           ) : (
//             <div className="mt-2 flex items-center gap-2 border-t border-white/[0.1] pt-2 text-amber-200">
//               <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
//               <div className="min-w-0">
//                 <p className="text-xs font-semibold">Channel #{dialBuffer} Not Found</p>
//                 <p className="text-[10.5px] text-amber-200/70">
//                   {allChannels.length > 0
//                     ? 'No matching channel number'
//                     : 'No channels loaded'}
//                 </p>
//               </div>
//             </div>
//           )}
//         </div>
//       )}

//       <ToastContainer toasts={toasts} onDismiss={dismissToast} />
//     </div>
//   );
// }
import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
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
import { fetchAndParseClientFallback } from './utils/playlistFetcher';
import { useTVNavigation } from './utils/tvNavigation';

const LS_FAVS = 'jiostb_favorites_v1';
const LS_RECENT = 'jiostb_recent_v1';
const LS_REMINDERS = 'jiostb_reminders_v1';
const LS_LAST_CH = 'jiostb_last_ch_v1';
const LS_SOURCE_ID = 'jiostb_source_id_v3';

/* One palette, shared with every panel in the app */
const NAV_BG = '#14161A';
const SURFACE = '#1D2025';
const SUNK = '#191C20';
const OK = '#7FC8A0';
const WARN = '#E0A070';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#171817]';

const DEFAULT_SOURCES_FALLBACK: PlaylistSourceInfo[] = [
  { id: 's1', label: 'S1', name: 'Server 1', subtitle: 'SNV-Prime+', ok: true, count: 0 },
  { id: 's2', label: 'S2', name: 'Server 2', subtitle: 'SNV-Ultra', ok: true, count: 0 },
  { id: 's3', label: 'S3', name: 'Server 3', subtitle: 'Auto-Master', ok: true, count: 0 },
  { id: 'f1', label: 'FREE 1', name: 'Free TV', subtitle: 'India FTA', ok: true, count: 0 },
  { id: 'f2', label: 'FREE 2', name: 'Free TV+', subtitle: 'Hindi Live', ok: true, count: 0 },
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
    localStorage.removeItem('jiostb_m3u_url_v1');
    localStorage.removeItem('jiostb_m3u_urls_v2');
    const saved = localStorage.getItem(LS_SOURCE_ID);
    if (saved === 'freetv') return 'f1';
    if (
      saved === 's1' ||
      saved === 's2' ||
      saved === 's3' ||
      saved === 'f1' ||
      saved === 'f2' ||
      saved === 'all'
    ) {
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
  const [mobilePanel, setMobilePanel] = useState<'channels' | 'schedule'>('channels');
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
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const lastToastRef = useRef<{ key: string; at: number } | null>(null);

  const favoritesSet = useMemo(() => new Set(favoritesList), [favoritesList]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timerId = toastTimersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const dedupeKey = `${toast.tone ?? 'info'}::${toast.title}::${toast.subtitle ?? ''}`;
      const now = Date.now();
      if (
        lastToastRef.current &&
        lastToastRef.current.key === dedupeKey &&
        now - lastToastRef.current.at < 1500
      ) {
        return;
      }
      lastToastRef.current = { key: dedupeKey, at: now };

      const id = `${now}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => {
        const filtered = prev.filter((existing) => {
          const existingKey = `${existing.tone ?? 'info'}::${existing.title}::${existing.subtitle ?? ''}`;
          if (existingKey !== dedupeKey) return true;
          const oldTimer = toastTimersRef.current.get(existing.id);
          if (oldTimer !== undefined) {
            window.clearTimeout(oldTimer);
            toastTimersRef.current.delete(existing.id);
          }
          return false;
        });
        return [...filtered.slice(-3), { ...toast, id }];
      });

      const timerId = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 6500);
      toastTimersRef.current.set(id, timerId);
    },
    []
  );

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
        let data: PlaylistResponse;
        if (!res.ok) {
          try {
            data = await fetchAndParseClientFallback(targetSource);
            if (!data.channels.length) throw new Error(body.error || `HTTP ${res.status}`);
          } catch {
            throw new Error(body.error || `HTTP ${res.status}`);
          }
        } else {
          data = body as PlaylistResponse;
        }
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
        const srcLabel =
          resolvedId === 'all' ? 'All servers' : srcMeta?.name || resolvedId.toUpperCase();

        if (data.fallbackFrom) {
          pushToast({
            title: `Switched to ${srcLabel}`,
            subtitle: `${data.total.toLocaleString()} channels are ready to watch.`,
            tone: 'warning',
          });
        } else if (isSwitch && !silent) {
          pushToast({
            title: `Now using ${srcLabel}`,
            subtitle: `${data.total.toLocaleString()} channels loaded.`,
            tone: 'success',
          });
        } else if (refresh && !silent) {
          pushToast({
            title: 'Channels refreshed',
            subtitle: `${data.total.toLocaleString()} channels updated on ${srcLabel}.`,
            tone: 'success',
          });
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unable to load the channel list';
        if (isSwitch || !playlist) {
          setPlaylistError(msg);
          setActiveSourceId(targetSource);
        }
        pushToast({
          title: `${targetSource.toUpperCase()} is not reachable`,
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

  useEffect(() => {
    loadPlaylist(activeSourceId, { refresh: false, autoFallback: true, silent: true });
    const epgInterval = window.setInterval(loadEpgSummary, 2 * 60 * 1000);
    return () => window.clearInterval(epgInterval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (playlist?.channels?.length) {
      loadEpgSummary();
    }
  }, [playlist?.activeSourceId, playlist?.fetchedAt, playlist?.channels?.length, loadEpgSummary]);

  const allChannels = useMemo(() => {
    const raw = playlist?.channels || [];
    const used = new Set<number>();
    for (const ch of raw) {
      if (typeof ch.channelNumber === 'number' && ch.channelNumber > 0) {
        used.add(ch.channelNumber);
      }
    }
    return raw.map((ch, idx) => {
      if (typeof ch.channelNumber === 'number' && ch.channelNumber > 0) {
        return ch.channelNo === ch.channelNumber ? ch : { ...ch, channelNo: ch.channelNumber };
      }
      let fallback = idx + 1;
      while (used.has(fallback)) fallback++;
      used.add(fallback);
      return { ...ch, channelNumber: fallback, channelNo: fallback };
    });
  }, [playlist]);

  const channelByNumberMap = useMemo(() => {
    const map = new Map<number, Channel>();
    for (const ch of allChannels) {
      const n = ch.channelNumber;
      if (n > 0 && !map.has(n)) {
        map.set(n, ch);
      }
    }
    return map;
  }, [allChannels]);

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
        title: `Starting now: ${rem.title}`,
        subtitle: `On ${rem.channelName}`,
        tone: 'live',
        actionLabel: ch ? 'Watch now' : undefined,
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
      const exists = favoritesSet.has(channelId);

      setFavoritesList((prev) =>
        exists
          ? prev.filter((id) => id !== channelId)
          : prev.includes(channelId)
            ? prev
            : [channelId, ...prev]
      );

      if (exists) {
        pushToast({
          title: 'Removed from favourites',
          subtitle: ch?.name,
          tone: 'info',
        });
      } else {
        pushToast({
          title: 'Added to favourites',
          subtitle: ch?.name,
          tone: 'success',
        });
      }
    },
    [allChannels, favoritesSet, pushToast]
  );

  const toggleReminder = useCallback(
    (ch: Channel, prog: EpgProgramme) => {
      const exists = reminders.some((r) => r.id === prog.id);

      setReminders((prev) => {
        if (exists) {
          return prev.filter((r) => r.id !== prog.id);
        }
        if (prev.some((r) => r.id === prog.id)) {
          return prev;
        }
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

      if (exists) {
        pushToast({
          title: 'Reminder removed',
          subtitle: prog.title,
          tone: 'info',
        });
      } else {
        pushToast({
          title: 'Reminder set',
          subtitle: `${prog.title} on ${ch.name}`,
          tone: 'success',
        });
      }
    },
    [reminders, pushToast]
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
          ch.id === q ||
          String(ch.channelNumber ?? ch.channelNo) === q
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

  const [dialBuffer, setDialBuffer] = useState<string>('');
  const [dialStatus, setDialStatus] = useState<'typing' | 'not_found'>('typing');
  const dialBufferRef = useRef<string>('');
  const dialTimerRef = useRef<number | null>(null);
  const dialClearTimerRef = useRef<number | null>(null);

  const clearDialTimers = useCallback(() => {
    if (dialTimerRef.current !== null) {
      window.clearTimeout(dialTimerRef.current);
      dialTimerRef.current = null;
    }
    if (dialClearTimerRef.current !== null) {
      window.clearTimeout(dialClearTimerRef.current);
      dialClearTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearDialTimers();
  }, [clearDialTimers]);

  const commitNumericDial = useCallback(
    (raw: string) => {
      clearDialTimers();
      if (!raw) return;
      const num = parseInt(raw, 10);
      const matched = num > 0 ? channelByNumberMap.get(num) || null : null;
      if (matched) {
        dialBufferRef.current = '';
        setDialBuffer('');
        setDialStatus('typing');
        selectChannel(matched);
      } else {
        setDialStatus('not_found');
        dialClearTimerRef.current = window.setTimeout(() => {
          dialBufferRef.current = '';
          setDialBuffer('');
          setDialStatus('typing');
        }, 1500);
      }
    },
    [clearDialTimers, channelByNumberMap, selectChannel]
  );

  const handleDigitInput = useCallback(
    (digit: string) => {
      if (dialClearTimerRef.current !== null) {
        window.clearTimeout(dialClearTimerRef.current);
        dialClearTimerRef.current = null;
      }
      if (dialTimerRef.current !== null) {
        window.clearTimeout(dialTimerRef.current);
        dialTimerRef.current = null;
      }

      const prev = dialStatus === 'not_found' ? '' : dialBufferRef.current;
      const next = prev.length >= 4 ? prev : prev + digit;
      dialBufferRef.current = next;
      setDialBuffer(next);
      setDialStatus('typing');

      dialTimerRef.current = window.setTimeout(() => {
        commitNumericDial(dialBufferRef.current);
      }, 1800);
    },
    [commitNumericDial, dialStatus]
  );

  const handleConfirmNumericDial = useCallback(() => {
    if (!dialBufferRef.current) return;
    commitNumericDial(dialBufferRef.current);
  }, [commitNumericDial]);

  const handleCancelNumericDial = useCallback(
    (mode: 'backspace' | 'cancel') => {
      clearDialTimers();
      if (mode === 'cancel' || dialStatus === 'not_found' || dialBufferRef.current.length <= 1) {
        dialBufferRef.current = '';
        setDialBuffer('');
        setDialStatus('typing');
        return;
      }
      const next = dialBufferRef.current.slice(0, -1);
      dialBufferRef.current = next;
      setDialBuffer(next);
      setDialStatus('typing');
      dialTimerRef.current = window.setTimeout(() => {
        commitNumericDial(dialBufferRef.current);
      }, 1800);
    },
    [clearDialTimers, commitNumericDial, dialStatus]
  );

  const handleRemoteBack = useCallback(() => {
    const backEvent = new CustomEvent('snv-tv-back', { cancelable: true });
    window.dispatchEvent(backEvent);
    if (backEvent.defaultPrevented) return;

    if (settingsOpen) {
      setSettingsOpen(false);
      return;
    }
    if (categoryDrawerOpen) {
      setCategoryDrawerOpen(false);
      return;
    }
    if (viewMode !== 'live') {
      setViewMode('live');
    }
  }, [settingsOpen, categoryDrawerOpen, viewMode]);

  useTVNavigation({
    onBack: handleRemoteBack,
    onChannelSurf: zapChannel,
    onToggleGuide: () => setViewMode((m) => (m === 'guide' ? 'live' : 'guide')),
    onDigitInput: handleDigitInput,
    isNumericDialActive: () => dialBufferRef.current.length > 0,
    onConfirmNumericDial: handleConfirmNumericDial,
    onCancelNumericDial: handleCancelNumericDial,
  });

  const dialNum = dialBuffer ? parseInt(dialBuffer, 10) : 0;
  const dialPreviewChannel = dialNum > 0 ? channelByNumberMap.get(dialNum) || null : null;
  const dialIsInvalid = Boolean(dialBuffer) && (dialStatus === 'not_found' || !dialPreviewChannel);

  const handleQuickPlayGlobalTest = () => {
    const globalCh =
      allChannels.find((c) => c.id === '151') || allChannels.find((c) => c.isGlobalPlayable);
    if (globalCh) {
      selectChannel(globalCh);
      pushToast({
        title: `Switched to ${globalCh.name}`,
        subtitle: 'A stream that plays anywhere in the world.',
        tone: 'success',
      });
    }
  };

  const quickCategoryPills: CategorySelection[] = [
    { type: 'all', value: 'all', label: 'All' },
    { type: 'language', value: 'Hindi', label: 'Hindi' },
    { type: 'language', value: 'Odia', label: 'Odia' },
    { type: 'language', value: 'Telugu', label: 'Telugu' },
    { type: 'genre', value: 'Kids', label: 'Kids' },
    { type: 'genre', value: 'Entertainment', label: 'Entertainment' },
    { type: 'genre', value: 'Movies', label: 'Movies' },
    { type: 'genre', value: 'Music', label: 'Music' },
    { type: 'genre', value: 'Infotainment', label: 'Infotainment' },
    { type: 'genre', value: 'Devotional', label: 'Devotional' },
    { type: 'genre', value: 'Sports', label: 'Sports' },
    { type: 'genre', value: 'News', label: 'News' },
    { type: 'favorites', value: 'favorites', label: 'Favourites' },
  ];

  const activeEpg = activeChannel ? epgSummary[activeChannel.id] || null : null;
  const activeNowProg = activeEpg?.now || null;
  const activeNextProg = activeEpg?.next || null;
  const activeProgressPct = activeNowProg
    ? getProgressPercent(activeNowProg.start, activeNowProg.stop, nowMs)
    : 0;

  const searchCategory: CategorySelection = searchQuery.trim()
    ? { type: 'all', value: 'search', label: `Search: ${searchQuery.trim()}` }
    : category;

  const pillClass = (active: boolean) =>
    `h-9 shrink-0 rounded-full border px-3.5 text-[13px] transition-colors duration-150 ${FOCUS} ${active
      ? 'border-white bg-white font-semibold text-[#1D2025]'
      : 'border-white/[0.10] bg-white/[0.035] font-medium text-white/68 hover:bg-white/[0.08] hover:text-white'
    }`;

  const navItems: { id: ViewMode | 'browse'; label: string; icon: React.ReactNode }[] = [
    { id: 'live', label: 'Live TV', icon: <Tv className="h-[18px] w-[18px]" /> },
    { id: 'guide', label: 'Guide', icon: <CalendarClock className="h-[18px] w-[18px]" /> },
    { id: 'discover', label: 'Shows', icon: <Film className="h-[18px] w-[18px]" /> },
    { id: 'browse', label: 'Browse', icon: <Layers className="h-[18px] w-[18px]" /> },
  ];

  return (
    <div className="tv-ambient-bg flex min-h-[100dvh] w-full flex-col overflow-x-hidden text-white lg:h-[100dvh] lg:overflow-hidden">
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

      {loadingPlaylist && !playlist ? (
        /* First load */
        <div className="flex flex-1 flex-col items-center justify-center p-6 pb-24 text-center md:pb-6">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.10]"
            style={{ background: SURFACE }}
          >
            <Loader2 className="h-5 w-5 animate-spin text-white/85" />
          </div>
          <h1 className="text-[16px] font-semibold tracking-[-0.015em] text-white">
            Loading your channels
          </h1>
          <p className="mt-1.5 max-w-[300px] text-[13px] leading-relaxed text-white/48">
            Getting the channel list and today&apos;s show timings.
          </p>
        </div>
      ) : playlistError && !playlist ? (
        /* Load failed */
        <div className="flex flex-1 flex-col items-center justify-center p-6 pb-24 text-center md:pb-6">
          <div
            className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/[0.10]"
            style={{ background: SURFACE }}
          >
            <AlertCircle className="h-6 w-6" style={{ color: WARN }} />
          </div>
          <h1 className="text-[16px] font-semibold tracking-[-0.015em] text-white">
            This server is not responding
          </h1>
          <p className="mt-1.5 max-w-[380px] text-[13px] leading-relaxed text-white/48">
            {playlistError}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => loadPlaylist(activeSourceId, { refresh: true })}
              className={`inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-[#1D2025] transition-opacity hover:opacity-90 ${FOCUS}`}
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>

            {availableSources
              .filter((s) => s.id !== activeSourceId)
              .map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSource(s.id as PlaylistSourceId)}
                  className={`inline-flex h-10 items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.045] px-4 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/[0.10] hover:text-white ${FOCUS}`}
                >
                  <span
                    className="h-[7px] w-[7px] rounded-full"
                    style={{ background: s.ok ? OK : WARN }}
                  />
                  Use {s.name || s.label}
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
        /* LIVE TV */
        <div className="flex min-h-0 flex-1 flex-col pb-24 md:pb-0 lg:overflow-hidden">
          {/* Desktop category pills */}
          <div
            data-nav-zone="categories"
            className="mx-auto hidden w-full max-w-[1920px] shrink-0 items-center gap-2 overflow-x-auto px-6 pb-3.5 lg:flex lg:px-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {quickCategoryPills.map((pill) => {
              const active =
                !searchQuery && category.type === pill.type && category.value === pill.value;
              return (
                <button
                  key={`${pill.type}_${pill.value}`}
                  type="button"
                  onClick={() => handleSelectCategory(pill)}
                  aria-pressed={active}
                  className={pillClass(active)}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="mx-auto flex w-full max-w-[1920px] min-h-0 flex-1 flex-col lg:gap-6 lg:px-10 lg:pb-6 xl:flex-row">
            <main className="flex min-w-0 flex-1 flex-col xl:overflow-y-auto xl:pr-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {/* Player */}
              <div
                className="mobile-sticky-player sticky top-0 z-20 lg:static lg:bg-transparent"
                style={{ background: NAV_BG }}
              >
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

              {/* Mobile now / next strip */}
              {activeChannel && (
                <div
                  className="border-b border-white/[0.07] px-4 py-3 sm:hidden"
                  style={{ background: SURFACE }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="shrink-0 text-[12px] font-medium tabular-nums text-white/40">
                        CH {activeChannel.channelNumber ?? activeChannel.channelNo}
                      </span>
                      <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-white">
                        {activeChannel.name}
                      </span>
                      {activeChannel.isHD && (
                        <span className="shrink-0 rounded border border-white/[0.16] px-1 text-[10px] font-semibold leading-[15px] text-white/60">
                          HD
                        </span>
                      )}
                    </div>

                    {activeNowProg && (
                      <span
                        className="shrink-0 text-[12px] font-medium tabular-nums"
                        style={{ color: OK }}
                      >
                        {formatRemaining(activeNowProg.stop, nowMs)} left
                      </span>
                    )}
                  </div>

                  {activeNowProg ? (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-medium text-white/85">
                          {activeNowProg.title}
                        </span>
                        <span className="shrink-0 text-[12px] tabular-nums text-white/40">
                          {formatTimeIST(activeNowProg.start)}
                        </span>
                      </div>

                      <span
                        aria-hidden="true"
                        className="block h-[2px] w-full overflow-hidden rounded-full bg-white/10"
                      >
                        <span
                          className="block h-full rounded-full bg-white transition-[width] duration-1000 ease-linear"
                          style={{ width: `${activeProgressPct}%` }}
                        />
                      </span>

                      {activeNextProg && (
                        <p className="truncate text-[12px] text-white/42">
                          Next {formatTimeIST(activeNextProg.start)} · {activeNextProg.title}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-[12.5px] text-white/42">
                      {activeChannel.language} · {activeChannel.genre}
                    </p>
                  )}
                </div>
              )}

              {/* Mobile category pills */}
              <div
                data-nav-zone="categories"
                className="flex items-center gap-2 overflow-x-auto border-b border-white/[0.06] px-3.5 py-2.5 lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{ background: SUNK }}
              >
                {quickCategoryPills.map((pill) => {
                  const active =
                    !searchQuery && category.type === pill.type && category.value === pill.value;
                  return (
                    <button
                      key={`mob_${pill.type}_${pill.value}`}
                      type="button"
                      onClick={() => handleSelectCategory(pill)}
                      aria-pressed={active}
                      className={pillClass(active)}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>

              {/* Mobile: Channels / Schedule */}
              <div className="px-3.5 pt-3 xl:hidden">
                <div
                  role="tablist"
                  aria-label="Channels or schedule"
                  className="grid grid-cols-2 rounded-full border border-white/[0.10] p-1"
                  style={{ background: SUNK }}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mobilePanel === 'channels'}
                    onClick={() => setMobilePanel('channels')}
                    className={`h-9 rounded-full text-[13px] transition-colors duration-150 ${FOCUS} ${mobilePanel === 'channels'
                        ? 'bg-white font-semibold text-[#1D2025]'
                        : 'font-medium text-white/60 hover:text-white'
                      }`}
                  >
                    Channels ({categoryChannels.length})
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={mobilePanel === 'schedule'}
                    onClick={() => setMobilePanel('schedule')}
                    className={`h-9 rounded-full text-[13px] transition-colors duration-150 ${FOCUS} ${mobilePanel === 'schedule'
                        ? 'bg-white font-semibold text-[#1D2025]'
                        : 'font-medium text-white/60 hover:text-white'
                      }`}
                  >
                    Schedule
                  </button>
                </div>
              </div>

              <div className="px-3.5 pb-4 pt-3.5 xl:hidden">
                {mobilePanel === 'channels' ? (
                  <ChannelList
                    channels={categoryChannels}
                    activeChannel={activeChannel}
                    onSelectChannel={selectChannel}
                    category={searchCategory}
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
                ) : (
                  <NowNextSchedule
                    channel={activeChannel}
                    nowMs={nowMs}
                    reminders={reminders}
                    onToggleReminder={toggleReminder}
                    onOpenFullGuide={() => setViewMode('guide')}
                  />
                )}
              </div>

              {/* Desktop: jump back in */}
              {dockChannels.length > 0 && (
                <section data-nav-zone="dock" className="mt-5 hidden xl:block">
                  <div className="mb-2 flex items-end justify-between gap-4 px-1">
                    <div className="min-w-0">
                      <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-white">
                        Jump back in
                      </h2>
                      <p className="text-[12.5px] text-white/45">
                        Channels you watched recently
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {dockChannels.map((ch) => {
                      const isActive = activeChannel?.id === ch.id;
                      const nowProg = epgSummary[ch.id]?.now || null;
                      const pct = nowProg
                        ? getProgressPercent(nowProg.start, nowProg.stop, nowMs)
                        : 0;

                      return (
                        <button
                          key={`dock_${ch.id}`}
                          type="button"
                          onClick={() => selectChannel(ch)}
                          aria-current={isActive ? 'true' : undefined}
                          className={`group relative w-[172px] shrink-0 rounded-2xl border p-3 text-left transition-colors duration-150 ${FOCUS} ${isActive
                              ? 'currently-playing border-white/[0.20] bg-white/[0.09]'
                              : 'border-white/[0.08] bg-white/[0.025] hover:border-white/[0.16] hover:bg-white/[0.06]'
                            }`}
                        >
                          <div className="mb-2.5 flex items-center justify-between gap-2">
                            <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
                            <span className="text-[12px] font-medium tabular-nums text-white/38">
                              {ch.channelNumber ?? ch.channelNo}
                            </span>
                          </div>

                          <div className="flex min-w-0 items-center gap-1.5">
                            <p className="truncate text-[13.5px] font-semibold tracking-[-0.01em] text-white">
                              {ch.name}
                            </p>
                            {ch.isHD && (
                              <span className="shrink-0 rounded border border-white/[0.16] px-1 text-[10px] font-semibold leading-[15px] text-white/55">
                                HD
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-white/45">
                            {isActive && (
                              <span
                                className="h-[6px] w-[6px] shrink-0 rounded-full"
                                style={{ background: OK }}
                              />
                            )}
                            <span className="truncate">
                              {nowProg ? nowProg.title : `${ch.language} · ${ch.genre}`}
                            </span>
                          </p>

                          {nowProg && (
                            <span
                              aria-hidden="true"
                              className="mt-2 block h-[2px] w-full overflow-hidden rounded-full bg-white/10"
                            >
                              <span
                                className={`block h-full rounded-full ${isActive ? 'bg-white' : 'bg-white/42'
                                  }`}
                                style={{ width: `${pct}%` }}
                              />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Desktop schedule */}
              <div data-nav-zone="dock" className="mt-5 hidden pb-2 xl:block">
                <NowNextSchedule
                  channel={activeChannel}
                  nowMs={nowMs}
                  reminders={reminders}
                  onToggleReminder={toggleReminder}
                  onOpenFullGuide={() => setViewMode('guide')}
                />
              </div>
            </main>

            {/* Desktop channel list */}
            {!theaterMode && (
              <div className="hidden h-full shrink-0 xl:flex">
                <ChannelList
                  channels={categoryChannels}
                  activeChannel={activeChannel}
                  onSelectChannel={selectChannel}
                  category={searchCategory}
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

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="fixed inset-x-3 bottom-3 z-40 grid h-[60px] grid-cols-4 rounded-2xl border border-white/[0.11] px-1 shadow-[0_18px_46px_-20px_rgba(0,0,0,0.92)] md:hidden"
        style={{
          background: 'rgba(29,32,37,0.97)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {navItems.map((item) => {
          const active =
            item.id === 'browse' ? categoryDrawerOpen : !categoryDrawerOpen && viewMode === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                if (item.id === 'browse') {
                  setCategoryDrawerOpen(true);
                  return;
                }
                setCategoryDrawerOpen(false);
                setViewMode(item.id as ViewMode);
              }}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] transition-colors duration-150 ${FOCUS} ${active ? 'font-semibold text-white' : 'font-medium text-white/45 hover:text-white/80'
                }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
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

      {/* Channel number entry */}
      {dialBuffer && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed right-4 top-[88px] z-50 w-[250px] overflow-hidden rounded-2xl border border-white/[0.12] shadow-[0_22px_60px_-24px_rgba(0,0,0,0.95)] sm:right-6 lg:right-10"
          style={{ background: 'rgba(29,32,37,0.97)' }}
        >
          <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-3">
            <span className="text-[30px] font-semibold leading-none tabular-nums tracking-[0.02em] text-white">
              {dialBuffer}
            </span>
            <span className="text-[11px] font-medium text-white/42">
              {dialIsInvalid ? 'Not found' : 'OK to watch'}
            </span>
          </div>

          {dialPreviewChannel ? (
            <div className="flex items-center gap-2.5 border-t border-white/[0.07] px-4 py-2.5">
              <ChannelLogo
                src={dialPreviewChannel.logo}
                name={dialPreviewChannel.name}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-semibold text-white">
                  {dialPreviewChannel.name}
                </p>
                <p className="truncate text-[12px] text-white/45">
                  {epgSummary[dialPreviewChannel.id]?.now?.title ||
                    `${dialPreviewChannel.language} · ${dialPreviewChannel.genre}`}
                </p>
              </div>
            </div>
          ) : (
            <div className="border-t border-white/[0.07] px-4 py-2.5">
              <p className="text-[13px] font-medium" style={{ color: WARN }}>
                No channel on {dialBuffer}
              </p>
              <p className="mt-0.5 text-[12px] text-white/42">
                {allChannels.length > 0 ? 'Try another number' : 'Channels are still loading'}
              </p>
            </div>
          )}
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

// // import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
// // import Hls from 'hls.js';
// // import shaka from 'shaka-player';
// // import {
// //   Play,
// //   Pause,
// //   Volume2,
// //   VolumeX,
// //   Maximize,
// //   Minimize,
// //   PictureInPicture2,
// //   Star,
// //   ChevronUp,
// //   ChevronDown,
// //   SlidersHorizontal,
// //   Languages,
// //   RefreshCw,
// //   AlertCircle,
// //   Copy,
// //   Check,
// //   Tv,
// //   RectangleHorizontal,
// //   Loader2,
// //   ListVideo,
// //   X,
// //   Search,
// //   SkipForward,
// //   Radio,
// // } from 'lucide-react';
// // import {
// //   CategorySelection,
// //   Channel,
// //   EpgSummaryEntry,
// //   PlaylistSourceId,
// //   PlaylistSourceInfo,
// // } from '../types';
// // import { ChannelLogo } from './ChannelLogo';
// // import { formatTimeIST, formatRemaining, getProgressPercent } from '../utils/time';

// // interface VideoPlayerProps {
// //   channel: Channel | null;
// //   epgSummary: EpgSummaryEntry | null;
// //   allChannels: Channel[];
// //   allEpgSummary: Record<string, EpgSummaryEntry>;
// //   activeCategory: CategorySelection;
// //   quickCategories: CategorySelection[];
// //   favorites: Set<string>;
// //   recentIds: string[];
// //   nowMs: number;
// //   isFavorite: boolean;
// //   onToggleFavorite: (channelId: string) => void;
// //   onSelectChannel: (ch: Channel) => void;
// //   onSelectCategory: (cat: CategorySelection) => void;
// //   onPrevChannel: () => void;
// //   onNextChannel: () => void;
// //   theaterMode: boolean;
// //   onToggleTheater: () => void;
// //   onRefreshTokens: () => Promise<void>;
// //   onQuickPlayGlobalTest?: () => void;
// //   activeSourceId?: PlaylistSourceId;
// //   sources?: PlaylistSourceInfo[];
// //   onSelectSource?: (sourceId: PlaylistSourceId) => void;
// // }

// // interface QualityTrack {
// //   id: number;
// //   height: number;
// //   bandwidth: number;
// //   active: boolean;
// // }

// // interface AudioTrackOption {
// //   code: string;
// //   label: string;
// // }

// // interface StreamErrorState {
// //   code?: number;
// //   httpStatus?: number;
// //   title: string;
// //   message: string;
// // }

// // interface BrowserMediaCapabilities {
// //   isBrowserSupported: boolean;
// //   hasMediaSource: boolean;
// //   isSecureContext: boolean;
// //   h264Supported: boolean;
// //   aacSupported: boolean;
// //   hevcSupported: boolean;
// //   ac3Supported: boolean;
// //   eac3Supported: boolean;
// //   dashSupported: boolean;
// //   hlsSupported: boolean;
// //   clearKeySupported: boolean;
// // }

// // const LANG_NAMES: Record<string, string> = {
// //   hi: 'Hindi',
// //   hin: 'Hindi',
// //   hindi: 'Hindi',
// //   en: 'English',
// //   eng: 'English',
// //   english: 'English',
// //   ta: 'Tamil',
// //   tam: 'Tamil',
// //   tamil: 'Tamil',
// //   te: 'Telugu',
// //   tel: 'Telugu',
// //   telugu: 'Telugu',
// //   or: 'Odia',
// //   ori: 'Odia',
// //   odia: 'Odia',
// //   oriya: 'Odia',
// //   bn: 'Bengali',
// //   ben: 'Bengali',
// //   bengali: 'Bengali',
// //   mr: 'Marathi',
// //   mar: 'Marathi',
// //   marathi: 'Marathi',
// //   gu: 'Gujarati',
// //   guj: 'Gujarati',
// //   gujarati: 'Gujarati',
// //   kn: 'Kannada',
// //   kan: 'Kannada',
// //   kannada: 'Kannada',
// //   ml: 'Malayalam',
// //   mal: 'Malayalam',
// //   malayalam: 'Malayalam',
// //   pa: 'Punjabi',
// //   pan: 'Punjabi',
// //   punjabi: 'Punjabi',
// //   bho: 'Bhojpuri',
// //   ur: 'Urdu',
// //   urd: 'Urdu',
// //   und: 'Default',
// // };

// // function formatAudioLabel(code: string): string {
// //   const clean = code.trim().toLowerCase();
// //   const base = clean.split('-')[0];
// //   if (LANG_NAMES[clean]) return LANG_NAMES[clean];
// //   if (LANG_NAMES[base]) return LANG_NAMES[base];
// //   try {
// //     const display = new Intl.DisplayNames(['en'], { type: 'language' }).of(base);
// //     if (display && display.toLowerCase() !== base) {
// //       return display.charAt(0).toUpperCase() + display.slice(1);
// //     }
// //   } catch {
// //     // ignore
// //   }
// //   return code.toUpperCase();
// // }

// // function isHindiCode(code: string): boolean {
// //   const c = code.trim().toLowerCase();
// //   return c === 'hi' || c === 'hin' || c === 'hindi' || c.startsWith('hi-');
// // }

// // let polyfillInstalled = false;
// // let cachedCapabilitiesPromise: Promise<BrowserMediaCapabilities> | null = null;

// // function isMediaTypeSupported(mimeType: string): boolean {
// //   if (typeof MediaSource === 'undefined' || typeof MediaSource.isTypeSupported !== 'function') {
// //     return false;
// //   }
// //   try {
// //     return MediaSource.isTypeSupported(mimeType);
// //   } catch {
// //     return false;
// //   }
// // }

// // async function detectClearKeySupport(shakaDrmSupport?: shaka.extern.DrmSupportType | null): Promise<boolean> {
// //   if (typeof navigator === 'undefined' || typeof navigator.requestMediaKeySystemAccess !== 'function') {
// //     return Boolean(shakaDrmSupport);
// //   }
// //   const configs: MediaKeySystemConfiguration[] = [
// //     {
// //       initDataTypes: ['cenc', 'keyids', 'webm'],
// //       videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.4D401F"' }],
// //       audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }],
// //     },
// //     {
// //       initDataTypes: ['keyids', 'cenc'],
// //       videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }],
// //     },
// //   ];
// //   try {
// //     await navigator.requestMediaKeySystemAccess('org.w3.clearkey', configs);
// //     return true;
// //   } catch {
// //     return Boolean(shakaDrmSupport);
// //   }
// // }

// // function detectBrowserCapabilities(): Promise<BrowserMediaCapabilities> {
// //   if (cachedCapabilitiesPromise) return cachedCapabilitiesPromise;
// //   cachedCapabilitiesPromise = (async () => {
// //     const isBrowserSupported = shaka.Player.isBrowserSupported();
// //     const hasMediaSource =
// //       typeof MediaSource !== 'undefined' && typeof MediaSource.isTypeSupported === 'function';
// //     const isSecureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
// //     const h264Supported = isMediaTypeSupported('video/mp4; codecs="avc1.4D401F"');
// //     const aacSupported = isMediaTypeSupported('audio/mp4; codecs="mp4a.40.2"');
// //     const hevcSupported =
// //       isMediaTypeSupported('video/mp4; codecs="hvc1.1.6.L93.B0"') ||
// //       isMediaTypeSupported('video/mp4; codecs="hev1.1.6.L93.B0"');
// //     const ac3Supported = isMediaTypeSupported('audio/mp4; codecs="ac-3"');
// //     const eac3Supported = isMediaTypeSupported('audio/mp4; codecs="ec-3"');
// //     let dashSupported = hasMediaSource;
// //     let hlsSupported = hasMediaSource;
// //     let clearKeyFromProbe: shaka.extern.DrmSupportType | null | undefined;
// //     try {
// //       const support = await shaka.Player.probeSupport();
// //       dashSupported = Boolean(support.manifest?.['application/dash+xml'] ?? hasMediaSource);
// //       hlsSupported = Boolean(
// //         support.manifest?.['application/x-mpegurl'] ||
// //           support.manifest?.['application/vnd.apple.mpegurl'] ||
// //           hasMediaSource
// //       );
// //       clearKeyFromProbe = support.drm?.['org.w3.clearkey'];
// //     } catch {
// //       // ignore
// //     }
// //     const clearKeySupported = await detectClearKeySupport(clearKeyFromProbe);
// //     return {
// //       isBrowserSupported,
// //       hasMediaSource,
// //       isSecureContext,
// //       h264Supported,
// //       aacSupported,
// //       hevcSupported,
// //       ac3Supported,
// //       eac3Supported,
// //       dashSupported,
// //       hlsSupported,
// //       clearKeySupported,
// //     };
// //   })();
// //   return cachedCapabilitiesPromise;
// // }

// // function mergeChannelClearKeys(channel: Channel): Record<string, string> {
// //   const merged: Record<string, string> = { ...(channel.clearKeys || {}) };
// //   if (channel.drm?.type === 'clearkey' && channel.drm.keyId && channel.drm.key) {
// //     merged[channel.drm.keyId] = channel.drm.key;
// //   }
// //   return merged;
// // }

// // type PlaybackEngine = 'hls' | 'shaka' | 'native';
// // type StreamProxyMode = 'direct' | 'relay' | 'corsproxy';

// // function choosePlaybackEngine(channel: Channel, hasClearKey: boolean): PlaybackEngine {
// //   const targetUrl = channel.innerUrl || channel.streamUrl || '';
// //   const isDash = channel.manifestType === 'mpd' || /\.mpd(\?|#|$)/i.test(targetUrl);
// //   if (isDash || hasClearKey) {
// //     return 'shaka';
// //   }
// //   const isDirectVideo =
// //     channel.manifestType === 'direct' || /\.(mp4|mkv|webm|mov|avi|flv)(\?|#|$)/i.test(targetUrl);
// //   if (!isDirectVideo && Hls.isSupported()) {
// //     return 'hls';
// //   }
// //   return 'native';
// // }

// // function canPlayDirectWithQueryToken(channel: Channel): boolean {
// //   const target = channel.innerUrl || channel.streamUrl || '';
// //   const isHttpsPage =
// //     typeof window !== 'undefined' && window.location.protocol === 'https:';
// //   const isHttpStream = /^http:\/\//i.test(target);
// //   if (isHttpsPage && isHttpStream) return false;
// //   if (!/^https?:\/\//i.test(target)) return false;
// //   if (!channel.cookie || !channel.cookie.includes('__hdnea__=')) return false;
// //   // JioTV / VGCDN / SFlex CDNs send ACAO: * and accept ?__hdnea__=... directly from Indian browsers
// //   return (
// //     target.includes('cdn.jio.com') ||
// //     target.includes('vgcdn.net') ||
// //     target.includes('sflex.fun')
// //   );
// // }

// // function getInitialProxyMode(channel: Channel): StreamProxyMode {
// //   if (canPlayDirectWithQueryToken(channel)) {
// //     return 'direct';
// //   }
// //   const target = channel.innerUrl || channel.streamUrl || '';
// //   const isHttpsPage =
// //     typeof window !== 'undefined' && window.location.protocol === 'https:';
// //   const isHttpStream = /^http:\/\//i.test(target);
// //   const needsAuthOrCustomHeaders = Boolean(
// //     channel.cookie ||
// //       channel.userAgent ||
// //       channel.referrer ||
// //       channel.proxyBase ||
// //       (channel.headers && Object.keys(channel.headers).length > 0)
// //   );
// //   if ((isHttpsPage && isHttpStream) || needsAuthOrCustomHeaders) {
// //     return 'relay';
// //   }
// //   return 'direct';
// // }

// // function rewriteUriForProxyMode(
// //   uri: string,
// //   channel: Channel,
// //   mode: StreamProxyMode,
// //   appendCookieQuery: boolean,
// //   sourceId?: string
// // ): string {
// //   if (!/^https?:\/\//i.test(uri)) return uri;
// //   if (uri.includes('/api/stream-proxy?') || uri.includes('/api/stream?')) return uri;
// //   if (mode === 'relay' && typeof window !== 'undefined') {
// //     const srcParam = sourceId ? `&src=${encodeURIComponent(sourceId)}` : '';
// //     return `${window.location.origin}/api/stream-proxy?ch=${encodeURIComponent(
// //       channel.id
// //     )}${srcParam}&url=${encodeURIComponent(uri)}`;
// //   }
// //   if (mode === 'corsproxy') {
// //     if (uri.startsWith('https://corsproxy.io/?')) return uri;
// //     return `https://corsproxy.io/?url=${encodeURIComponent(uri)}`;
// //   }

// //   let target = uri;
// //   if (
// //     appendCookieQuery &&
// //     channel.cookie &&
// //     !target.includes('__hdnea__=') &&
// //     (target.includes('cdn.jio.com') || target.includes('vgcdn.net') || target.includes('sflex.fun'))
// //   ) {
// //     target += (target.includes('?') ? '&' : '?') + channel.cookie;
// //   }

// //   if (channel.proxyBase && !target.startsWith(channel.proxyBase)) {
// //     return `${channel.proxyBase}${encodeURIComponent(target)}`;
// //   }
// //   return target;
// // }

// // export const VideoPlayer: React.FC<VideoPlayerProps> = ({
// //   channel,
// //   epgSummary,
// //   allChannels,
// //   allEpgSummary,
// //   activeCategory,
// //   quickCategories,
// //   favorites,
// //   recentIds,
// //   nowMs,
// //   isFavorite,
// //   onToggleFavorite,
// //   onSelectChannel,
// //   onSelectCategory,
// //   onPrevChannel,
// //   onNextChannel,
// //   theaterMode,
// //   onToggleTheater,
// //   onRefreshTokens,
// //   activeSourceId,
// //   sources,
// //   onSelectSource,
// // }) => {
// //   const containerRef = useRef<HTMLDivElement>(null);
// //   const videoRef = useRef<HTMLVideoElement>(null);
// //   const playerRef = useRef<shaka.Player | null>(null);
// //   const hlsRef = useRef<Hls | null>(null);
// //   const activeEngineRef = useRef<PlaybackEngine | null>(null);
// //   const shakaAttachedRef = useRef(false);
// //   const capabilitiesRef = useRef<BrowserMediaCapabilities | null>(null);
// //   const hideTimerRef = useRef<number | null>(null);
// //   const bufferingDebounceTimerRef = useRef<number | null>(null);

// //   // Recovery & Watchdog Trackers
// //   const autoAttemptsRef = useRef(0);
// //   const hlsMediaRecoveryCountRef = useRef(0);
// //   const lastVideoTimeRef = useRef(0);
// //   const lastTimeProgressAtRef = useRef(Date.now());
// //   const stuckNudgeCountRef = useRef(0);
// //   const forceAvcOnlyRef = useRef(false);
// //   const userPausedRef = useRef(false);
// //   const hindiAppliedForChRef = useRef<string>('');
// //   const channelRef = useRef<Channel | null>(channel);
// //   channelRef.current = channel;
// //   const onRefreshTokensRef = useRef(onRefreshTokens);
// //   onRefreshTokensRef.current = onRefreshTokens;

// //   const [playerReady, setPlayerReady] = useState(false);
// //   const [isPlaying, setIsPlaying] = useState(false);
// //   const [isBuffering, setIsBuffering] = useState(false);
// //   const [isReconnecting, setIsReconnecting] = useState(false);
// //   const [isMuted, setIsMuted] = useState(false);
// //   const [autoplayMutedHint, setAutoplayMutedHint] = useState(false);
// //   const [volume, setVolume] = useState(0.85);
// //   const [isFullscreen, setIsFullscreen] = useState(false);
// //   const [showControls, setShowControls] = useState(true);
// //   const [activeMenu, setActiveMenu] = useState<'none' | 'quality' | 'audio'>('none');
// //   const [guideDrawerOpen, setGuideDrawerOpen] = useState(false);
// //   const [drawerFilter, setDrawerFilter] = useState('');
// //   const [qualities, setQualities] = useState<QualityTrack[]>([]);
// //   const [autoQuality, setAutoQuality] = useState(true);
// //   const [currentResolution, setCurrentResolution] = useState<string>('');
// //   const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
// //   const [activeAudioLang, setActiveAudioLang] = useState<string>('');
// //   const [streamError, setStreamError] = useState<StreamErrorState | null>(null);
// //   const [retryCount, setRetryCount] = useState(0);
// //   const [copiedUrl, setCopiedUrl] = useState(false);
// //   const [refreshingTokens, setRefreshingTokens] = useState(false);

// //   // Smooth buffering debouncer: avoids flickering during micro chunk-swaps
// //   const setBufferingDebounced = useCallback((buffering: boolean, delay = 600) => {
// //     if (bufferingDebounceTimerRef.current) {
// //       window.clearTimeout(bufferingDebounceTimerRef.current);
// //       bufferingDebounceTimerRef.current = null;
// //     }
// //     if (buffering) {
// //       bufferingDebounceTimerRef.current = window.setTimeout(() => {
// //         setIsBuffering(true);
// //       }, delay);
// //     } else {
// //       setIsBuffering(false);
// //     }
// //   }, []);

// //   // Clean trackers on channel change
// //   useEffect(() => {
// //     autoAttemptsRef.current = 0;
// //     hlsMediaRecoveryCountRef.current = 0;
// //     stuckNudgeCountRef.current = 0;
// //     lastVideoTimeRef.current = 0;
// //     lastTimeProgressAtRef.current = Date.now();
// //     forceAvcOnlyRef.current = false;
// //     userPausedRef.current = false;
// //     hindiAppliedForChRef.current = '';
// //     setIsReconnecting(false);
// //     setBufferingDebounced(false, 0);
// //   }, [channel?.id, channel?.streamUrl, setBufferingDebounced]);

// //   const scheduleHideControls = useCallback(() => {
// //     setShowControls(true);
// //     if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
// //     hideTimerRef.current = window.setTimeout(() => {
// //       setActiveMenu('none');
// //       setShowControls(false);
// //     }, 3800);
// //   }, []);

// //   useEffect(() => {
// //     if (channel?.id) {
// //       scheduleHideControls();
// //     }
// //   }, [channel?.id, scheduleHideControls]);

// //   useEffect(() => {
// //     return () => {
// //       if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
// //       if (bufferingDebounceTimerRef.current) window.clearTimeout(bufferingDebounceTimerRef.current);
// //     };
// //   }, []);

// //   // Inspect tracks for active engine
// //   const refreshTracksInfo = useCallback(() => {
// //     const engine = activeEngineRef.current;
// //     const video = videoRef.current;
// //     if (engine === 'hls') {
// //       const hls = hlsRef.current;
// //       if (!hls) return;
// //       try {
// //         const seenQualities = new Map<number, QualityTrack>();
// //         hls.levels.forEach((lvl, idx) => {
// //           if (!lvl.height) return;
// //           const existing = seenQualities.get(lvl.height);
// //           const bw = lvl.bitrate || 0;
// //           if (!existing || bw > existing.bandwidth) {
// //             seenQualities.set(lvl.height, {
// //               id: idx,
// //               height: lvl.height,
// //               bandwidth: bw,
// //               active: idx === hls.currentLevel || (hls.autoLevelEnabled && idx === hls.loadLevel),
// //             });
// //           }
// //         });
// //         setQualities(Array.from(seenQualities.values()).sort((a, b) => b.height - a.height));
// //         const activeIdx = hls.currentLevel >= 0 ? hls.currentLevel : hls.loadLevel;
// //         const activeLvl = hls.levels[activeIdx];
// //         if (activeLvl?.height) {
// //           const mbps = ((activeLvl.bitrate || 0) / 1_000_000).toFixed(1);
// //           setCurrentResolution(`${activeLvl.height}p · ${mbps}M`);
// //         }
// //         const audioCodeMap = new Map<string, AudioTrackOption>();
// //         hls.audioTracks.forEach((t, idx) => {
// //           const code = (t.lang || t.name || `trk-${idx}`).trim();
// //           if (!audioCodeMap.has(code)) {
// //             audioCodeMap.set(code, {
// //               code,
// //               label: t.name && !LANG_NAMES[code.toLowerCase()] ? t.name : formatAudioLabel(code),
// //             });
// //           }
// //         });
// //         const mappedAudio = Array.from(audioCodeMap.values()).sort((a, b) => {
// //           if (isHindiCode(a.code) && !isHindiCode(b.code)) return -1;
// //           if (!isHindiCode(a.code) && isHindiCode(b.code)) return 1;
// //           return a.label.localeCompare(b.label);
// //         });
// //         setAudioTracks(mappedAudio);
// //         const chId = channelRef.current?.id || '';
// //         const hindiIdx = hls.audioTracks.findIndex((t) => isHindiCode(t.lang || t.name || ''));
// //         if (hindiIdx >= 0 && chId && hindiAppliedForChRef.current !== chId) {
// //           hindiAppliedForChRef.current = chId;
// //           if (hls.audioTrack !== hindiIdx) {
// //             hls.audioTrack = hindiIdx;
// //           }
// //           setActiveAudioLang(hls.audioTracks[hindiIdx].lang || hls.audioTracks[hindiIdx].name || '');
// //           return;
// //         }
// //         const activeHlsAudio = hls.audioTracks[hls.audioTrack];
// //         if (activeHlsAudio) {
// //           setActiveAudioLang(activeHlsAudio.lang || activeHlsAudio.name || '');
// //         } else if (mappedAudio.length > 0) {
// //           setActiveAudioLang(mappedAudio[0].code);
// //         }
// //       } catch {
// //         // ignore
// //       }
// //       return;
// //     }
// //     const player = playerRef.current;
// //     if (!player || engine !== 'shaka') return;
// //     try {
// //       const variants = player.getVariantTracks();
// //       const activeTrack = variants.find((v) => v.active);
// //       if (
// //         activeTrack &&
// //         (activeTrack.videoCodec || '').toLowerCase().match(/^(hvc1|hev1)/) &&
// //         video &&
// //         video.readyState >= 2 &&
// //         video.videoWidth === 0
// //       ) {
// //         const avcFallback = variants.find((t) =>
// //           (t.videoCodec || '').toLowerCase().startsWith('avc')
// //         );
// //         if (avcFallback) {
// //           forceAvcOnlyRef.current = true;
// //           player.selectVariantTrack(avcFallback, true);
// //           return;
// //         }
// //       }
// //       const seenQualities = new Map<number, QualityTrack>();
// //       for (const v of variants) {
// //         if (!v.height) continue;
// //         const existing = seenQualities.get(v.height);
// //         if (!existing || v.bandwidth > existing.bandwidth) {
// //           seenQualities.set(v.height, {
// //             id: v.id,
// //             height: v.height,
// //             bandwidth: v.bandwidth,
// //             active: v.active,
// //           });
// //         }
// //       }
// //       const sorted = Array.from(seenQualities.values()).sort((a, b) => b.height - a.height);
// //       setQualities(sorted);
// //       if (activeTrack && activeTrack.height) {
// //         const mbps = (activeTrack.bandwidth / 1_000_000).toFixed(1);
// //         setCurrentResolution(`${activeTrack.height}p · ${mbps}M`);
// //       }
// //       const rawLangs = Array.from(new Set(player.getAudioLanguages().filter(Boolean)));
// //       const mappedAudio: AudioTrackOption[] = rawLangs.map((code) => ({
// //         code,
// //         label: formatAudioLabel(code),
// //       }));
// //       mappedAudio.sort((a, b) => {
// //         if (isHindiCode(a.code) && !isHindiCode(b.code)) return -1;
// //         if (!isHindiCode(a.code) && isHindiCode(b.code)) return 1;
// //         return a.label.localeCompare(b.label);
// //       });
// //       setAudioTracks(mappedAudio);
// //       const chId = channelRef.current?.id || '';
// //       const hindiOption = mappedAudio.find((a) => isHindiCode(a.code));
// //       if (hindiOption && chId && hindiAppliedForChRef.current !== chId) {
// //         hindiAppliedForChRef.current = chId;
// //         if (activeTrack?.language !== hindiOption.code) {
// //           player.selectAudioLanguage(hindiOption.code);
// //           setActiveAudioLang(hindiOption.code);
// //           return;
// //         }
// //       }
// //       if (activeTrack?.language) {
// //         setActiveAudioLang(activeTrack.language);
// //       } else if (mappedAudio.length > 0) {
// //         setActiveAudioLang(mappedAudio[0].code);
// //       }
// //     } catch {
// //       // ignore
// //     }
// //   }, []);

// //   // Initialize Shaka Player instance & HTML5 video telemetry
// //   useEffect(() => {
// //     if (!polyfillInstalled) {
// //       shaka.polyfill.installAll();
// //       polyfillInstalled = true;
// //     }
// //     const video = videoRef.current;
// //     if (!video) return;
// //     const player = new shaka.Player();
// //     playerRef.current = player;
// //     let mounted = true;
// //     setPlayerReady(true);

// //     const triggerSilentRecovery = (reasonHttp?: number, isCodecIssue = false) => {
// //       if (!mounted) return;
// //       if (isCodecIssue) {
// //         forceAvcOnlyRef.current = true;
// //       }
// //       if (autoAttemptsRef.current < 3) {
// //         autoAttemptsRef.current += 1;
// //         const attempt = autoAttemptsRef.current;
// //         setIsReconnecting(true);
// //         setBufferingDebounced(true, 0);
// //         setStreamError(null);
// //         const activeCh = channelRef.current;
// //         const needsTokenRefresh =
// //           Boolean(activeCh?.cookie) &&
// //           (reasonHttp === 403 || reasonHttp === 401 || attempt === 2);
// //         window.setTimeout(() => {
// //           if (!mounted) return;
// //           if (needsTokenRefresh) {
// //             onRefreshTokensRef
// //               .current()
// //               .catch(() => {})
// //               .finally(() => {
// //                 if (mounted) setRetryCount((c) => c + 1);
// //               });
// //           } else {
// //             setRetryCount((c) => c + 1);
// //           }
// //         }, attempt * 500);
// //         return;
// //       }
// //       setBufferingDebounced(false, 0);
// //       setIsReconnecting(false);
// //       setStreamError({
// //         httpStatus: reasonHttp,
// //         title: 'Stream Paused',
// //         message: 'Live stream temporarily interrupted. Reconnecting shortly.',
// //       });
// //     };

// //     const onErrorEvent = (event: Event) => {
// //       if (!mounted || activeEngineRef.current !== 'shaka') return;
// //       const detail = (event as CustomEvent).detail as {
// //         severity?: number;
// //         code?: number;
// //         data?: unknown[];
// //       };
// //       const httpStatus =
// //         detail?.code === 1001 && Array.isArray(detail.data)
// //           ? Number(detail.data[1])
// //           : undefined;
// //       if (detail?.code === 3016) {
// //         try {
// //           const variants = player.getVariantTracks();
// //           const avcTrack = variants.find((t) =>
// //             (t.videoCodec || '').toLowerCase().startsWith('avc')
// //           );
// //           if (avcTrack && !forceAvcOnlyRef.current) {
// //             forceAvcOnlyRef.current = true;
// //             player.configure({ preferredVideoCodecs: ['avc1'] });
// //             player.selectVariantTrack(avcTrack, true);
// //             video.play().catch(() => {});
// //             return;
// //           }
// //         } catch {
// //           // ignore
// //         }
// //         triggerSilentRecovery(httpStatus, true);
// //         return;
// //       }
// //       if (detail && detail.severity === shaka.util.Error.Severity.CRITICAL) {
// //         triggerSilentRecovery(httpStatus, false);
// //       }
// //     };

// //     const onBuffering = (event: Event) => {
// //       if (!mounted || activeEngineRef.current !== 'shaka') return;
// //       const detail = (event as CustomEvent).detail;
// //       const buffering = Boolean(detail?.buffering);
// //       setBufferingDebounced(buffering, buffering ? 600 : 0);
// //       if (!buffering) {
// //         setIsReconnecting(false);
// //       }
// //     };

// //     const onAdaptation = () => {
// //       if (mounted && activeEngineRef.current === 'shaka') refreshTracksInfo();
// //     };

// //     player.addEventListener('error', onErrorEvent);
// //     player.addEventListener('buffering', onBuffering);
// //     player.addEventListener('adaptation', onAdaptation);
// //     player.addEventListener('trackschanged', onAdaptation);

// //     const onPlay = () => {
// //       if (!mounted) return;
// //       setIsPlaying(true);
// //       setIsReconnecting(false);
// //       lastTimeProgressAtRef.current = Date.now();
// //     };

// //     const onPlaying = () => {
// //       if (!mounted) return;
// //       setIsPlaying(true);
// //       setBufferingDebounced(false, 0);
// //       setIsReconnecting(false);
// //       lastTimeProgressAtRef.current = Date.now();
// //       stuckNudgeCountRef.current = 0;
// //     };

// //     const onTimeUpdate = () => {
// //       if (!mounted || !video) return;
// //       if (Math.abs(video.currentTime - lastVideoTimeRef.current) > 0.05) {
// //         lastVideoTimeRef.current = video.currentTime;
// //         lastTimeProgressAtRef.current = Date.now();
// //         stuckNudgeCountRef.current = 0;
// //         setBufferingDebounced(false, 0);
// //       }
// //     };

// //     const onPause = () => {
// //       if (!mounted) return;
// //       setIsPlaying(false);
// //     };

// //     const onStalledOrWaiting = () => {
// //       if (!mounted || userPausedRef.current) return;
// //       setBufferingDebounced(true, 800);
// //     };

// //     const onLoadedMetadata = () => {
// //       if (!mounted || !video) return;
// //       window.setTimeout(() => {
// //         if (!mounted || !videoRef.current) return;
// //         if (
// //           videoRef.current.readyState >= 2 &&
// //           videoRef.current.videoWidth === 0 &&
// //           !forceAvcOnlyRef.current
// //         ) {
// //           if (activeEngineRef.current === 'hls' && hlsRef.current) {
// //             hlsRef.current.swapAudioCodec();
// //             hlsRef.current.recoverMediaError();
// //           } else {
// //             triggerSilentRecovery(undefined, true);
// //           }
// //         }
// //       }, 1600);
// //     };

// //     const onVolumeChange = () => {
// //       if (!mounted || !video) return;
// //       setIsMuted(video.muted);
// //       setVolume(video.volume);
// //     };

// //     const onVideoError = () => {
// //       if (!mounted) return;
// //       if (activeEngineRef.current === 'hls' && hlsRef.current && hlsMediaRecoveryCountRef.current < 2) {
// //         hlsMediaRecoveryCountRef.current += 1;
// //         if (hlsMediaRecoveryCountRef.current === 2) {
// //           hlsRef.current.swapAudioCodec();
// //         }
// //         hlsRef.current.recoverMediaError();
// //         return;
// //       }
// //       triggerSilentRecovery(undefined, true);
// //     };

// //     video.addEventListener('play', onPlay);
// //     video.addEventListener('playing', onPlaying);
// //     video.addEventListener('timeupdate', onTimeUpdate);
// //     video.addEventListener('pause', onPause);
// //     video.addEventListener('waiting', onStalledOrWaiting);
// //     video.addEventListener('stalled', onStalledOrWaiting);
// //     video.addEventListener('loadedmetadata', onLoadedMetadata);
// //     video.addEventListener('volumechange', onVolumeChange);
// //     video.addEventListener('error', onVideoError);

// //     return () => {
// //       mounted = false;
// //       video.removeEventListener('play', onPlay);
// //       video.removeEventListener('playing', onPlaying);
// //       video.removeEventListener('timeupdate', onTimeUpdate);
// //       video.removeEventListener('pause', onPause);
// //       video.removeEventListener('waiting', onStalledOrWaiting);
// //       video.removeEventListener('stalled', onStalledOrWaiting);
// //       video.removeEventListener('loadedmetadata', onLoadedMetadata);
// //       video.removeEventListener('volumechange', onVolumeChange);
// //       video.removeEventListener('error', onVideoError);
// //       player.removeEventListener('error', onErrorEvent);
// //       player.removeEventListener('buffering', onBuffering);
// //       player.removeEventListener('adaptation', onAdaptation);
// //       player.removeEventListener('trackschanged', onAdaptation);
// //       if (hlsRef.current) {
// //         hlsRef.current.destroy();
// //         hlsRef.current = null;
// //       }
// //       shakaAttachedRef.current = false;
// //       player.destroy().catch(() => {});
// //       playerRef.current = null;
// //     };
// //   }, [refreshTracksInfo, setBufferingDebounced]);

// //   // Gentle Anti-Freeze Watchdog (8s)
// //   useEffect(() => {
// //     const interval = window.setInterval(() => {
// //       const video = videoRef.current;
// //       const engine = activeEngineRef.current;
// //       if (!video || !channel || streamError || userPausedRef.current || !engine) return;
// //       const now = Date.now();
// //       const stuckMs = now - lastTimeProgressAtRef.current;
// //       if (stuckMs > 8000 && !video.paused) {
// //         lastTimeProgressAtRef.current = now;
// //         stuckNudgeCountRef.current += 1;
// //         if (engine === 'hls' && hlsRef.current) {
// //           try {
// //             const current = video.currentTime;
// //             let hasBufferAhead = false;
// //             for (let i = 0; i < video.buffered.length; i++) {
// //               if (video.buffered.start(i) <= current && current < video.buffered.end(i) - 0.2) {
// //                 hasBufferAhead = true;
// //                 break;
// //               }
// //             }
// //             if (!hasBufferAhead && hlsRef.current.liveSyncPosition) {
// //               video.currentTime = hlsRef.current.liveSyncPosition;
// //             }
// //             hlsRef.current.startLoad();
// //           } catch {
// //             // ignore
// //           }
// //         } else if (engine === 'shaka' && playerRef.current) {
// //           try {
// //             const range = playerRef.current.seekRange();
// //             if (range.end > 0 && range.end - video.currentTime > 15) {
// //               video.currentTime = Math.max(range.start, range.end - 3);
// //             }
// //           } catch {
// //             // ignore
// //           }
// //         }
// //         video.play().catch(() => {});
// //       }
// //     }, 1500);
// //     return () => window.clearInterval(interval);
// //   }, [channel, streamError]);

// //   // Load Channel Stream (Dual Engine: Hls.js & Shaka)
// //   useEffect(() => {
// //     const shakaPlayer = playerRef.current;
// //     const video = videoRef.current;
// //     if (!playerReady || !shakaPlayer || !video || !channel) return;
// //     if (!channel.streamUrl) {
// //       setBufferingDebounced(false, 0);
// //       setStreamError({
// //         title: 'Channel Offline',
// //         message: 'No stream source configured for this channel.',
// //       });
// //       return;
// //     }
// //     let cancelled = false;
// //     setStreamError(null);
// //     setBufferingDebounced(true, 300);
// //     setQualities([]);
// //     setCurrentResolution('');
// //     setAudioTracks([]);
// //     setAutoQuality(true);
// //     setActiveMenu('none');
// //     setAutoplayMutedHint(false);
// //     lastTimeProgressAtRef.current = Date.now();
// //     stuckNudgeCountRef.current = 0;
// //     hlsMediaRecoveryCountRef.current = 0;

// //     const activeChannel: Channel = channel;
// //     const clearKeys = mergeChannelClearKeys(activeChannel);
// //     const hasClearKey = Object.keys(clearKeys).length > 0;
// //     const targetEngine = choosePlaybackEngine(activeChannel, hasClearKey);

// //     const tearDownActiveEngines = async () => {
// //       if (hlsRef.current) {
// //         try {
// //           hlsRef.current.destroy();
// //         } catch {
// //           // ignore
// //         }
// //         hlsRef.current = null;
// //       }
// //       if (shakaAttachedRef.current) {
// //         try {
// //           await shakaPlayer.unload();
// //         } catch {
// //           // ignore
// //         }
// //       }
// //     };

// //     const attemptAutoplay = async () => {
// //       if (cancelled || userPausedRef.current) return;
// //       video.volume = volume;
// //       try {
// //         video.muted = false;
// //         await video.play();
// //         setAutoplayMutedHint(false);
// //       } catch {
// //         try {
// //           video.muted = true;
// //           await video.play();
// //           setIsMuted(true);
// //           setAutoplayMutedHint(true);
// //         } catch {
// //           // ignore autoplay restrictions
// //         }
// //       }
// //     };

// //     const triedModes = new Set<StreamProxyMode>();

// //     const getNextProxyMode = (currentMode: StreamProxyMode): StreamProxyMode | null => {
// //       if (currentMode === 'direct') {
// //         if (!triedModes.has('relay')) return 'relay';
// //         if (!triedModes.has('corsproxy')) return 'corsproxy';
// //         return null;
// //       }
// //       if (currentMode === 'relay') {
// //         if (canPlayDirectWithQueryToken(activeChannel) && !triedModes.has('direct')) return 'direct';
// //         if (!triedModes.has('corsproxy')) return 'corsproxy';
// //         return null;
// //       }
// //       return null;
// //     };

// //     const handleLoadFailure = async (
// //       proxyMode: StreamProxyMode,
// //       httpStatus?: number,
// //       shakaCode?: number
// //     ) => {
// //       if (cancelled) return;
// //       const nextProxy = getNextProxyMode(proxyMode);
// //       if (nextProxy) {
// //         const useQueryCookie = nextProxy === 'direct' && canPlayDirectWithQueryToken(activeChannel);
// //         await loadWithEngine(useQueryCookie, nextProxy);
// //         return;
// //       }
// //       if (autoAttemptsRef.current < 3) {
// //         autoAttemptsRef.current += 1;
// //         const attempt = autoAttemptsRef.current;
// //         setIsReconnecting(true);
// //         if (channel.cookie && (httpStatus === 403 || httpStatus === 401 || attempt === 2)) {
// //           await onRefreshTokensRef.current().catch(() => {});
// //         }
// //         if (!cancelled) {
// //           window.setTimeout(() => {
// //             if (!cancelled) setRetryCount((c) => c + 1);
// //           }, attempt * 500);
// //         }
// //         return;
// //       }
// //       setBufferingDebounced(false, 0);
// //       setIsReconnecting(false);
// //       setStreamError({
// //         code: shakaCode,
// //         httpStatus,
// //         title: 'Channel Unavailable',
// //         message: 'Live feed could not be reached right now.',
// //       });
// //     };

// //     const loadWithEngine = async (appendCookieQuery: boolean, proxyMode: StreamProxyMode) => {
// //       triedModes.add(proxyMode);
// //       await tearDownActiveEngines();
// //       if (cancelled) return;
// //       const rawTarget = channel.proxyBase ? channel.innerUrl : channel.streamUrl;
// //       const resolvedTarget =
// //         proxyMode === 'direct'
// //           ? rewriteUriForProxyMode(rawTarget, activeChannel, 'direct', appendCookieQuery, activeSourceId)
// //           : rawTarget;

// //       // Engine 1: Hls.js (Optimized Live Cache for Phones & Desktops)
// //       if (targetEngine === 'hls') {
// //         activeEngineRef.current = 'hls';
// //         const BaseLoader = Hls.DefaultConfig.loader;
// //         class ProxyAwareHlsLoader extends BaseLoader {
// //           load(
// //             context: Parameters<InstanceType<typeof BaseLoader>['load']>[0],
// //             config: Parameters<InstanceType<typeof BaseLoader>['load']>[1],
// //             callbacks: Parameters<InstanceType<typeof BaseLoader>['load']>[2]
// //           ) {
// //             const rewrittenUrl = rewriteUriForProxyMode(
// //               context.url,
// //               activeChannel,
// //               proxyMode,
// //               appendCookieQuery,
// //               activeSourceId
// //             );
// //             super.load({ ...context, url: rewrittenUrl }, config, callbacks);
// //           }
// //         }

// //         const hls = new Hls({
// //           lowLatencyMode: true,
// //           liveSyncDurationCount: 3,
// //           liveMaxLatencyDurationCount: 8,
// //           maxBufferLength: 12,       // Low memory consumption for phones
// //           maxMaxBufferLength: 24,
// //           backBufferLength: 10,
// //           maxBufferHole: 0.5,
// //           highBufferWatchdogPeriod: 2,
// //           nudgeMaxRetry: 10,
// //           manifestLoadingMaxRetry: 4,
// //           manifestLoadingRetryDelay: 800,
// //           levelLoadingMaxRetry: 4,
// //           levelLoadingRetryDelay: 800,
// //           fragLoadingMaxRetry: 6,
// //           fragLoadingRetryDelay: 800,
// //           enableWorker: true,
// //           startFragPrefetch: true,
// //           loader: ProxyAwareHlsLoader as unknown as typeof Hls.DefaultConfig.loader,
// //         });

// //         hlsRef.current = hls;

// //         hls.on(Hls.Events.MANIFEST_PARSED, () => {
// //           if (cancelled || hlsRef.current !== hls) return;
// //           autoAttemptsRef.current = 0;
// //           lastTimeProgressAtRef.current = Date.now();
// //           refreshTracksInfo();
// //           setBufferingDebounced(false, 0);
// //           setIsReconnecting(false);
// //           attemptAutoplay();
// //         });

// //         hls.on(Hls.Events.LEVEL_SWITCHED, () => {
// //           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
// //         });

// //         hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
// //           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
// //         });

// //         hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, () => {
// //           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
// //         });

// //         hls.on(Hls.Events.ERROR, (_evt, data) => {
// //           if (cancelled || hlsRef.current !== hls) return;
// //           if (!data.fatal) {
// //             if (
// //               data.details === Hls.ErrorDetails.BUFFER_ADD_CODEC_ERROR &&
// //               hlsMediaRecoveryCountRef.current < 2
// //             ) {
// //               hlsMediaRecoveryCountRef.current += 1;
// //               hls.swapAudioCodec();
// //               hls.recoverMediaError();
// //             }
// //             return;
// //           }
// //           if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
// //             if (hlsMediaRecoveryCountRef.current < 2) {
// //               hlsMediaRecoveryCountRef.current += 1;
// //               if (hlsMediaRecoveryCountRef.current === 2) {
// //                 hls.swapAudioCodec();
// //               }
// //               hls.recoverMediaError();
// //               return;
// //             }
// //           }
// //           if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
// //             hls.startLoad();
// //           }
// //           const httpStatus = data.response?.code ? Number(data.response.code) : undefined;
// //           handleLoadFailure(proxyMode, httpStatus).catch(() => {});
// //         });

// //         hls.attachMedia(video);
// //         hls.loadSource(rawTarget);
// //         return;
// //       }

// //       // Engine 2: Shaka Player (ClearKey DRM & MPD Dash)
// //       if (targetEngine === 'shaka') {
// //         activeEngineRef.current = 'shaka';
// //         let caps: BrowserMediaCapabilities | null = capabilitiesRef.current;
// //         try {
// //           caps = await detectBrowserCapabilities();
// //           capabilitiesRef.current = caps;
// //           if (cancelled) return;
// //           if (!shakaAttachedRef.current) {
// //             await shakaPlayer.attach(video);
// //             shakaAttachedRef.current = true;
// //           }
// //           if (cancelled) return;
// //           await shakaPlayer.unload();
// //           if (cancelled) return;
// //           shakaPlayer.resetConfiguration();
// //           const netEngine = shakaPlayer.getNetworkingEngine();
// //           if (netEngine) {
// //             netEngine.clearAllRequestFilters();
// //             netEngine.clearAllResponseFilters();
// //             netEngine.registerRequestFilter((type, request) => {
// //               const reqType = shaka.net.NetworkingEngine.RequestType;
// //               if (
// //                 type !== reqType.MANIFEST &&
// //                 type !== reqType.SEGMENT &&
// //                 type !== reqType.KEY
// //               ) {
// //                 return;
// //               }
// //               request.uris = request.uris.map((uri) =>
// //                 rewriteUriForProxyMode(uri, channel, proxyMode, appendCookieQuery, activeSourceId)
// //               );
// //             });
// //             netEngine.registerResponseFilter((type, response) => {
// //               if (type !== shaka.net.NetworkingEngine.RequestType.MANIFEST) return;
// //               const finalUrl = response.headers['x-final-url'] || response.headers['X-Final-Url'];
// //               if (finalUrl) {
// //                 response.uri = finalUrl;
// //               } else if (channel.manifestType === 'mpd' && channel.innerUrl) {
// //                 response.uri = channel.innerUrl;
// //               }
// //             });
// //           }
// //           const retryParameters: shaka.extern.RetryParameters = {
// //             maxAttempts: 4,
// //             baseDelay: 400,
// //             backoffFactor: 1.5,
// //             fuzzFactor: 0.3,
// //             timeout: 16000,
// //             stallTimeout: 10000,
// //             connectionTimeout: 10000,
// //           };
// //           const preferredVideoCodecs =
// //             !caps.hevcSupported || forceAvcOnlyRef.current ? ['avc1'] : [];
// //           const preferredAudioCodecs =
// //             caps.ac3Supported || caps.eac3Supported ? [] : ['mp4a.40.2', 'mp4a.40.5'];
// //           shakaPlayer.configure({
// //             drm: {
// //               clearKeys,
// //             },
// //             preferredAudioLanguage: 'hi',
// //             preferredVideoCodecs,
// //             preferredAudioCodecs,
// //             abr: {
// //               enabled: true,
// //               defaultBandwidthEstimate: 2_600_000,
// //             },
// //             streaming: {
// //               bufferingGoal: 15,
// //               rebufferingGoal: 1.5,
// //               segmentPrefetchLimit: 2,
// //               stallEnabled: true,
// //               stallThreshold: 2.0,
// //               gapDetectionThreshold: 0.3,
// //               gapJumpTimerTime: 0.3,
// //               allowMediaSourceRecoveries: true,
// //               ignoreTextStreamFailures: true,
// //               alwaysStreamText: false,
// //               retryParameters,
// //             },
// //             manifest: {
// //               dash: {
// //                 ignoreMinBufferTime: true,
// //                 autoCorrectDrift: true,
// //               },
// //               hls: {
// //                 ignoreTextStreamFailures: true,
// //               },
// //               retryParameters,
// //             },
// //           });
// //           await shakaPlayer.load(resolvedTarget);
// //           if (cancelled) return;
// //           autoAttemptsRef.current = 0;
// //           lastTimeProgressAtRef.current = Date.now();
// //           refreshTracksInfo();
// //           setBufferingDebounced(false, 0);
// //           setIsReconnecting(false);
// //           await attemptAutoplay();
// //         } catch (err: unknown) {
// //           if (cancelled) return;
// //           const shakaErr = err as { code?: number; data?: unknown[] };
// //           const httpStatus =
// //             shakaErr?.code === 1001 && Array.isArray(shakaErr.data)
// //               ? Number(shakaErr.data[1])
// //               : undefined;
// //           await handleLoadFailure(proxyMode, httpStatus, shakaErr?.code);
// //         }
// //         return;
// //       }

// //       // Engine 3: Native Fallback (Safari HLS)
// //       activeEngineRef.current = 'native';
// //       video.src = rewriteUriForProxyMode(rawTarget, channel, proxyMode, appendCookieQuery, activeSourceId);
// //       autoAttemptsRef.current = 0;
// //       lastTimeProgressAtRef.current = Date.now();
// //       setBufferingDebounced(false, 0);
// //       setIsReconnecting(false);
// //       await attemptAutoplay();
// //     };

// //     const initialProxyMode = getInitialProxyMode(channel);
// //     const initialAppendCookie = initialProxyMode === 'direct' && canPlayDirectWithQueryToken(channel);
// //     loadWithEngine(initialAppendCookie, initialProxyMode).catch(() => {});

// //     return () => {
// //       cancelled = true;
// //       if (hlsRef.current) {
// //         try {
// //           hlsRef.current.destroy();
// //         } catch {
// //           // ignore
// //         }
// //         hlsRef.current = null;
// //       }
// //     };
// //   }, [playerReady, channel?.id, channel?.streamUrl, retryCount, refreshTracksInfo, setBufferingDebounced]);

// //   // Fullscreen sync (supports iOS Webkit Safari and Desktop)
// //   useEffect(() => {
// //     const onFs = () => {
// //       const isFs = Boolean(
// //         document.fullscreenElement ||
// //           (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement
// //       );
// //       setIsFullscreen(isFs);
// //     };
// //     document.addEventListener('fullscreenchange', onFs);
// //     document.addEventListener('webkitfullscreenchange', onFs);
// //     return () => {
// //       document.removeEventListener('fullscreenchange', onFs);
// //       document.removeEventListener('webkitfullscreenchange', onFs);
// //     };
// //   }, []);

// //   const togglePlay = useCallback(() => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     if (video.paused) {
// //       userPausedRef.current = false;
// //       video.play().catch(() => {});
// //     } else {
// //       userPausedRef.current = true;
// //       video.pause();
// //     }
// //     scheduleHideControls();
// //   }, [scheduleHideControls]);

// //   // Touch & Click Surface Behavior
// //   const handleVideoSurfaceClick = useCallback(
// //     (e: React.MouseEvent<HTMLVideoElement>) => {
// //       const isTouchDevice =
// //         (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) ||
// //         window.innerWidth < 768;
// //       if (isTouchDevice) {
// //         if (showControls) {
// //           setActiveMenu('none');
// //           setShowControls(false);
// //         } else {
// //           scheduleHideControls();
// //         }
// //       } else {
// //         e.preventDefault();
// //         togglePlay();
// //       }
// //     },
// //     [showControls, scheduleHideControls, togglePlay]
// //   );

// //   const toggleMute = useCallback(() => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     video.muted = !video.muted;
// //     if (!video.muted && video.volume === 0) {
// //       video.volume = 0.8;
// //     }
// //     setAutoplayMutedHint(false);
// //     scheduleHideControls();
// //   }, [scheduleHideControls]);

// //   // Cross-Platform Fullscreen (Android, iPhone Safari & PC)
// //   const toggleFullscreen = useCallback(async () => {
// //     const el = containerRef.current;
// //     const video = videoRef.current;
// //     if (!el && !video) return;

// //     try {
// //       if (!document.fullscreenElement) {
// //         if (el?.requestFullscreen) {
// //           await el.requestFullscreen();
// //         } else if ((video as unknown as { webkitEnterFullscreen?: () => void })?.webkitEnterFullscreen) {
// //           // Native iOS Safari video fullscreen
// //           (video as unknown as { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
// //         }
// //       } else {
// //         if (document.exitFullscreen) {
// //           await document.exitFullscreen();
// //         }
// //       }
// //     } catch {
// //       // ignore
// //     }
// //     scheduleHideControls();
// //   }, [scheduleHideControls]);

// //   useEffect(() => {
// //     const onKeyDown = (e: KeyboardEvent) => {
// //       const tag = (document.activeElement?.tagName || '').toLowerCase();
// //       if (tag === 'input' || tag === 'textarea') return;
// //       if (e.key === ' ' || e.key === 'k') {
// //         e.preventDefault();
// //         togglePlay();
// //       } else if (e.key === 'm' || e.key === 'M') {
// //         e.preventDefault();
// //         toggleMute();
// //       } else if (e.key === 'f' || e.key === 'F') {
// //         e.preventDefault();
// //         toggleFullscreen();
// //       } else if (e.key === 'Escape') {
// //         setGuideDrawerOpen(false);
// //         setActiveMenu('none');
// //       }
// //     };
// //     window.addEventListener('keydown', onKeyDown);
// //     return () => window.removeEventListener('keydown', onKeyDown);
// //   }, [togglePlay, toggleMute, toggleFullscreen]);

// //   const handleVolumeSlider = (val: number) => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     video.volume = val;
// //     video.muted = val === 0;
// //     setVolume(val);
// //     setIsMuted(val === 0);
// //     setAutoplayMutedHint(false);
// //     scheduleHideControls();
// //   };

// //   const togglePiP = async () => {
// //     const video = videoRef.current;
// //     if (!video || !document.pictureInPictureEnabled) return;
// //     try {
// //       if (document.pictureInPictureElement) {
// //         await document.exitPictureInPicture();
// //       } else {
// //         await video.requestPictureInPicture();
// //       }
// //     } catch {
// //       // ignore
// //     }
// //   };

// //   const jumpToLive = () => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     userPausedRef.current = false;
// //     if (activeEngineRef.current === 'hls' && hlsRef.current) {
// //       const syncPos = hlsRef.current.liveSyncPosition;
// //       if (typeof syncPos === 'number' && Number.isFinite(syncPos)) {
// //         video.currentTime = syncPos;
// //       } else if (video.seekable.length > 0) {
// //         video.currentTime = Math.max(0, video.seekable.end(video.seekable.length - 1) - 2);
// //       }
// //       video.play().catch(() => {});
// //       scheduleHideControls();
// //       return;
// //     }
// //     const player = playerRef.current;
// //     if (!player) return;
// //     const range = player.seekRange();
// //     if (range.end > 0) {
// //       video.currentTime = Math.max(range.start, range.end - 2);
// //       video.play().catch(() => {});
// //     }
// //     scheduleHideControls();
// //   };

// //   const selectQuality = (trackId: number | 'auto') => {
// //     if (activeEngineRef.current === 'hls' && hlsRef.current) {
// //       const hls = hlsRef.current;
// //       if (trackId === 'auto') {
// //         hls.currentLevel = -1;
// //         setAutoQuality(true);
// //       } else {
// //         hls.currentLevel = trackId;
// //         const lvl = hls.levels[trackId];
// //         setAutoQuality(false);
// //         if (lvl?.height) {
// //           setCurrentResolution(`${lvl.height}p · ${((lvl.bitrate || 0) / 1_000_000).toFixed(1)}M`);
// //         }
// //       }
// //       setActiveMenu('none');
// //       scheduleHideControls();
// //       return;
// //     }
// //     const player = playerRef.current;
// //     if (!player) return;
// //     if (trackId === 'auto') {
// //       player.configure({ abr: { enabled: true } });
// //       setAutoQuality(true);
// //     } else {
// //       player.configure({ abr: { enabled: false } });
// //       const track = player.getVariantTracks().find((t) => t.id === trackId);
// //       if (track) {
// //         player.selectVariantTrack(track, true);
// //         setAutoQuality(false);
// //         setCurrentResolution(`${track.height}p · ${(track.bandwidth / 1_000_000).toFixed(1)}M`);
// //       }
// //     }
// //     setActiveMenu('none');
// //     scheduleHideControls();
// //   };

// //   const selectAudioLanguage = (lang: string) => {
// //     if (activeEngineRef.current === 'hls' && hlsRef.current) {
// //       const hls = hlsRef.current;
// //       const idx = hls.audioTracks.findIndex(
// //         (t) => (t.lang || t.name || '').toLowerCase() === lang.toLowerCase()
// //       );
// //       if (idx >= 0) {
// //         hls.audioTrack = idx;
// //         setActiveAudioLang(lang);
// //       }
// //       setActiveMenu('none');
// //       scheduleHideControls();
// //       return;
// //     }
// //     const player = playerRef.current;
// //     if (!player) return;
// //     player.selectAudioLanguage(lang);
// //     setActiveAudioLang(lang);
// //     setActiveMenu('none');
// //     scheduleHideControls();
// //   };

// //   const handleCopyStream = () => {
// //     if (!channel) return;
// //     navigator.clipboard?.writeText(channel.streamUrl).catch(() => {});
// //     setCopiedUrl(true);
// //     setTimeout(() => setCopiedUrl(false), 2000);
// //   };

// //   const handleRefreshAndRetry = async () => {
// //     setRefreshingTokens(true);
// //     autoAttemptsRef.current = 0;
// //     try {
// //       await onRefreshTokens();
// //       setRetryCount((c) => c + 1);
// //     } finally {
// //       setRefreshingTokens(false);
// //     }
// //   };

// //   const drawerChannels = useMemo(() => {
// //     const q = drawerFilter.trim().toLowerCase();
// //     let list: Channel[];
// //     if (q) {
// //       list = allChannels.filter(
// //         (ch) =>
// //           ch.name.toLowerCase().includes(q) ||
// //           String(ch.channelNo).includes(q) ||
// //           ch.id === q ||
// //           allEpgSummary[ch.id]?.now?.title.toLowerCase().includes(q)
// //       );
// //     } else if (activeCategory.type === 'all') {
// //       list = allChannels;
// //     } else if (activeCategory.type === 'favorites') {
// //       list = allChannels.filter((c) => favorites.has(c.id));
// //     } else if (activeCategory.type === 'recent') {
// //       list = recentIds
// //         .map((id) => allChannels.find((c) => c.id === id))
// //         .filter((c): c is Channel => Boolean(c));
// //     } else if (activeCategory.type === 'language') {
// //       list = allChannels.filter((c) => c.language === activeCategory.value);
// //     } else {
// //       list = allChannels.filter((c) => c.genre === activeCategory.value);
// //     }
// //     return list.slice(0, 80);
// //   }, [allChannels, allEpgSummary, activeCategory, favorites, recentIds, drawerFilter]);

// //   const nowProg = epgSummary?.now || null;
// //   const nextProg = epgSummary?.next || null;
// //   const progressPct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
// //   const osdVisible =
// //     showControls || !isPlaying || Boolean(streamError) || guideDrawerOpen || activeMenu !== 'none';
// //   const activeAudioLabel =
// //     audioTracks.find((a) => a.code === activeAudioLang)?.label ||
// //     (activeAudioLang ? formatAudioLabel(activeAudioLang) : 'Audio');

// //   return (
// //     <div
// //       ref={containerRef}
// //       onMouseMove={scheduleHideControls}
// //       onMouseLeave={() => {
// //         if (isPlaying && activeMenu === 'none' && !guideDrawerOpen) {
// //           setShowControls(false);
// //         }
// //       }}
// //       className={`relative w-full bg-[#0C0B0B] overflow-hidden select-none ${
// //         isFullscreen
// //           ? 'fixed inset-0 z-50 h-[100dvh] w-[100vw] rounded-none'
// //           : theaterMode
// //           ? 'aspect-video max-h-[72dvh] lg:rounded-[24px] border-y lg:border border-white/[0.14] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.8)]'
// //           : 'aspect-video max-h-[58dvh] lg:rounded-[24px] border-y lg:border border-white/[0.14] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.8)]'
// //       }`}
// //     >
// //       {/* Video Surface */}
// //       <video
// //         ref={videoRef}
// //         playsInline
// //         onClick={handleVideoSurfaceClick}
// //         className="w-full h-full object-contain bg-black cursor-pointer"
// //       />

// //       {/* Empty State Screen */}
// //       {!channel && (
// //         <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141312] text-white/60 p-4 text-center">
// //           <div className="w-12 h-12 rounded-2xl border border-white/[0.14] bg-white/[0.06] flex items-center justify-center mb-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
// //             <Tv className="w-6 h-6 text-white/65" />
// //           </div>
// //           <p className="text-xs sm:text-sm font-semibold text-white/90">Select a channel to watch</p>
// //         </div>
// //       )}

// //       {/* Minimal Frosted Loading Pill */}
// //       {channel && (isBuffering || isReconnecting) && !streamError && (
// //         <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none z-10">
// //           <div className="flex items-center gap-2.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-[#181716]/85 border border-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_28px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
// //             <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
// //             <span className="text-[11px] sm:text-[12px] font-medium tracking-[-0.01em] text-white/95">
// //               {isReconnecting ? `Reconnecting…` : `Tuning ${channel.name}`}
// //             </span>
// //           </div>
// //         </div>
// //       )}

// //       {/* Autoplay Unmute Hint */}
// //       {autoplayMutedHint && isPlaying && !streamError && (
// //         <button
// //           type="button"
// //           onClick={toggleMute}
// //           className="absolute top-14 sm:top-16 right-3 sm:right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#141312] text-xs font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-transform active:scale-95"
// //         >
// //           <VolumeX className="w-3.5 h-3.5" />
// //           <span>Tap to Unmute</span>
// //         </button>
// //       )}

// //       {/* Persistent Error Card */}
// //       {channel && streamError && (
// //         <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#141312]/80 backdrop-blur-xl p-4">
// //           <div className="w-full max-w-[320px] rounded-[22px] border border-white/[0.18] bg-[#222120]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-3xl text-center">
// //             <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/25 bg-amber-400/15 text-amber-200">
// //               <AlertCircle className="h-4 w-4" />
// //             </div>
// //             <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-white">
// //               {streamError.title}
// //             </h3>
// //             <p className="mt-1 text-[11px] text-white/55 leading-relaxed">
// //               {streamError.message}
// //             </p>
// //             <div className="mt-3.5 flex items-center justify-center gap-2">
// //               <button
// //                 type="button"
// //                 onClick={() => {
// //                   autoAttemptsRef.current = 0;
// //                   if (channel.cookie) {
// //                     handleRefreshAndRetry();
// //                   } else {
// //                     setRetryCount((c) => c + 1);
// //                   }
// //                 }}
// //                 disabled={refreshingTokens}
// //                 className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-4 text-[11.5px] font-semibold text-[#141312] shadow-[0_4px_14px_rgba(255,255,255,0.2)] transition-all hover:bg-white/90 active:scale-95 disabled:opacity-60"
// //               >
// //                 <RefreshCw className={`h-3 w-3 ${refreshingTokens ? 'animate-spin' : ''}`} />
// //                 <span>{refreshingTokens ? 'Syncing…' : 'Retry'}</span>
// //               </button>
// //               <button
// //                 type="button"
// //                 onClick={onNextChannel}
// //                 className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.15] bg-white/[0.08] px-3.5 text-[11.5px] font-medium text-white/90 transition-all hover:bg-white/[0.16] active:scale-95"
// //               >
// //                 <SkipForward className="h-3 w-3" />
// //                 <span>Next</span>
// //               </button>
// //             </div>
// //             {onSelectSource && sources && sources.length > 1 && (
// //               <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-center gap-1.5 flex-wrap">
// //                 {sources
// //                   .filter((s) => s.id !== activeSourceId && s.ok)
// //                   .map((s) => (
// //                     <button
// //                       key={s.id}
// //                       type="button"
// //                       onClick={() => onSelectSource(s.id as PlaylistSourceId)}
// //                       className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/[0.12] bg-white/[0.06] hover:bg-white hover:text-[#141312] text-[10px] font-medium text-white/80 transition-colors"
// //                     >
// //                       <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
// //                       <span>{s.label}</span>
// //                     </button>
// //                   ))}
// //               </div>
// //             )}
// //           </div>
// //         </div>
// //       )}

// //       {/* TOP HEADER OSD BAR */}
// //       {channel && !streamError && (
// //         <div
// //           className={`absolute top-0 inset-x-0 z-10 px-3 py-2.5 sm:p-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent transition-opacity duration-200 ${
// //             osdVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
// //           }`}
// //         >
// //           <div className="flex items-center justify-between gap-2">
// //             <div className="flex items-center gap-2 sm:gap-3 min-w-0">
// //               <ChannelLogo
// //                 src={channel.logo}
// //                 name={channel.name}
// //                 size="xs"
// //                 className="sm:w-9 sm:h-9 sm:rounded-[11px] sm:p-1"
// //               />
// //               <div className="min-w-0">
// //                 <div className="flex items-center gap-1.5 sm:gap-2">
// //                   <span className="text-[11px] sm:text-xs font-semibold text-white/55 tabular-nums shrink-0">
// //                     {channel.channelNo}
// //                   </span>
// //                   <h2 className="text-[13px] sm:text-[15px] font-semibold tracking-[-0.015em] text-white truncate">
// //                     {channel.name}
// //                   </h2>
// //                 </div>
// //                 <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-white/60 mt-0.5">
// //                   <span>{channel.language}</span>
// //                   <span>·</span>
// //                   <span>{channel.genre}</span>
// //                   {channel.isHD && (
// //                     <>
// //                       <span>·</span>
// //                       <span className="font-semibold text-white/80">HD</span>
// //                     </>
// //                   )}
// //                   {currentResolution && (
// //                     <>
// //                       <span>·</span>
// //                       <span className="tabular-nums text-white/80">{currentResolution}</span>
// //                     </>
// //                   )}
// //                 </div>
// //               </div>
// //             </div>
// //             <div className="flex items-center gap-1.5 shrink-0">
// //               <button
// //                 type="button"
// //                 onClick={() => {
// //                   setGuideDrawerOpen((v) => !v);
// //                   scheduleHideControls();
// //                 }}
// //                 title="In-Player Channel Guide"
// //                 className={`inline-flex items-center gap-1.5 h-7 sm:h-8 px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium backdrop-blur-xl transition-all active:scale-95 ${
// //                   guideDrawerOpen
// //                     ? 'bg-white text-[#141312] border-white font-semibold'
// //                     : 'bg-[#222120]/75 hover:bg-white/[0.16] border-white/[0.16] text-white/90'
// //                 }`}
// //               >
// //                 <ListVideo className="w-3.5 h-3.5" />
// //                 <span className="hidden sm:inline">Guide</span>
// //               </button>
// //               <button
// //                 type="button"
// //                 onClick={handleCopyStream}
// //                 title="Copy Stream URL"
// //                 className="hidden sm:flex w-8 h-8 rounded-full bg-[#222120]/70 hover:bg-white/[0.16] border border-white/[0.16] backdrop-blur-xl items-center justify-center text-white/85 hover:text-white transition-all active:scale-95"
// //               >
// //                 {copiedUrl ? (
// //                   <Check className="w-3.5 h-3.5 text-emerald-400" />
// //                 ) : (
// //                   <Copy className="w-3.5 h-3.5" />
// //                 )}
// //               </button>
// //               <button
// //                 type="button"
// //                 onClick={() => onToggleFavorite(channel.id)}
// //                 title={isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
// //                 className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border backdrop-blur-xl flex items-center justify-center transition-all active:scale-95 ${
// //                   isFavorite
// //                     ? 'bg-white/[0.18] border-white/40 text-amber-300'
// //                     : 'bg-[#222120]/70 hover:bg-white/[0.16] border-white/[0.16] text-white/80 hover:text-white'
// //                 }`}
// //               >
// //                 <Star
// //                   className={`w-3.5 h-3.5 ${
// //                     isFavorite ? 'fill-amber-300 text-amber-300' : ''
// //                   }`}
// //                 />
// //               </button>
// //             </div>
// //           </div>
// //         </div>
// //       )}

// //       {/* BOTTOM CONTROLS & EPG OSD BAR */}
// //       {channel && !streamError && (
// //         <div
// //           className={`absolute bottom-0 inset-x-0 z-10 px-2.5 sm:px-4 pb-2 sm:pb-3.5 pt-8 bg-gradient-to-t from-black/95 via-black/60 to-transparent transition-opacity duration-200 ${
// //             osdVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
// //           }`}
// //         >
// //           {/* Floating Now/Next Program Ribbon */}
// //           {(nowProg || nextProg) && (
// //             <div
// //               className={`${
// //                 isFullscreen ? 'block' : 'hidden sm:block'
// //               } mb-2 rounded-2xl bg-[#222120]/80 backdrop-blur-2xl border border-white/[0.14] px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]`}
// //             >
// //               <div className="flex items-center justify-between gap-3 text-xs">
// //                 <div className="flex items-center gap-2 min-w-0">
// //                   <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-300 shrink-0">
// //                     Now
// //                   </span>
// //                   <span className="font-medium text-white truncate">
// //                     {nowProg ? nowProg.title : 'Live Broadcast'}
// //                   </span>
// //                   {nowProg && (
// //                     <span className="text-[11px] text-white/55 tabular-nums shrink-0">
// //                       {formatTimeIST(nowProg.start)} – {formatTimeIST(nowProg.stop)}
// //                     </span>
// //                   )}
// //                 </div>
// //                 <div className="flex items-center gap-3 shrink-0 text-[11px]">
// //                   {nowProg && (
// //                     <span className="text-emerald-300 font-medium tabular-nums">
// //                       {formatRemaining(nowProg.stop, nowMs)}
// //                     </span>
// //                   )}
// //                 </div>
// //               </div>
// //               {nowProg && (
// //                 <div className="w-full h-[2.5px] rounded-full bg-white/[0.14] overflow-hidden mt-1">
// //                   <div
// //                     className="h-full rounded-full bg-white transition-all duration-500"
// //                     style={{ width: `${progressPct}%` }}
// //                   />
// //                 </div>
// //               )}
// //             </div>
// //           )}

// //           {/* Primary Control Bar */}
// //           <div className="flex items-center justify-between gap-1 sm:gap-2">
// //             <div className="flex items-center gap-1.5">
// //               <button
// //                 type="button"
// //                 onClick={togglePlay}
// //                 className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#141312] hover:bg-white/90 flex items-center justify-center shadow-[0_4px_14px_rgba(255,255,255,0.2)] transition-all active:scale-95"
// //                 title="Play / Pause"
// //               >
// //                 {isPlaying ? (
// //                   <Pause className="w-3.5 h-3.5 fill-current" />
// //                 ) : (
// //                   <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
// //                 )}
// //               </button>
// //               <div className="flex items-center bg-[#222120]/75 backdrop-blur-xl rounded-full p-0.5 border border-white/[0.14]">
// //                 <button
// //                   type="button"
// //                   onClick={() => {
// //                     onPrevChannel();
// //                     scheduleHideControls();
// //                   }}
// //                   title="Previous Channel"
// //                   className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
// //                 >
// //                   <ChevronUp className="w-3.5 h-3.5" />
// //                 </button>
// //                 <span className="text-[10px] font-semibold text-white/60 px-0.5 sm:px-1 tabular-nums">
// //                   CH
// //                 </span>
// //                 <button
// //                   type="button"
// //                   onClick={() => {
// //                     onNextChannel();
// //                     scheduleHideControls();
// //                   }}
// //                   title="Next Channel"
// //                   className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
// //                 >
// //                   <ChevronDown className="w-3.5 h-3.5" />
// //                 </button>
// //               </div>
// //               <div className="flex items-center gap-1">
// //                 <button
// //                   type="button"
// //                   onClick={toggleMute}
// //                   title="Mute / Unmute"
// //                   className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#222120]/70 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-white/90 hover:text-white flex items-center justify-center transition-colors"
// //                 >
// //                   {isMuted || volume === 0 ? (
// //                     <VolumeX className="w-3.5 h-3.5 text-white/65" />
// //                   ) : (
// //                     <Volume2 className="w-3.5 h-3.5" />
// //                   )}
// //                 </button>
// //                 <input
// //                   type="range"
// //                   min={0}
// //                   max={1}
// //                   step={0.05}
// //                   value={isMuted ? 0 : volume}
// //                   onChange={(e) => handleVolumeSlider(Number(e.target.value))}
// //                   aria-label="Volume"
// //                   className="hidden md:block w-16 lg:w-20 tv-slider"
// //                 />
// //               </div>
// //               <button
// //                 type="button"
// //                 onClick={jumpToLive}
// //                 className="px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-white/95 text-[10.5px] font-semibold flex items-center gap-1.5 transition-colors"
// //                 title="Sync to Live"
// //               >
// //                 <Radio className="w-3 h-3 text-emerald-400" />
// //                 <span>Live</span>
// //               </button>
// //             </div>

// //             <div className="flex items-center gap-1 sm:gap-1.5 relative">
// //               {audioTracks.length > 1 && (
// //                 <div className="relative">
// //                   <button
// //                     type="button"
// //                     onClick={() => {
// //                       setActiveMenu(activeMenu === 'audio' ? 'none' : 'audio');
// //                       scheduleHideControls();
// //                     }}
// //                     className="flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-[10.5px] sm:text-[11px] font-medium text-white transition-colors"
// //                     title="Audio Language"
// //                   >
// //                     <Languages className="w-3 h-3 text-white/80" />
// //                     <span className="max-w-[48px] sm:max-w-[64px] truncate">{activeAudioLabel}</span>
// //                   </button>
// //                   {activeMenu === 'audio' && (
// //                     <div className="absolute bottom-9 right-0 w-36 sm:w-40 max-h-44 overflow-y-auto rounded-2xl border border-white/[0.18] bg-[#222120]/95 p-1 shadow-2xl backdrop-blur-3xl z-30">
// //                       <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
// //                         Audio Track
// //                       </p>
// //                       <div className="space-y-0.5 mt-0.5">
// //                         {audioTracks.map((track) => {
// //                           const selected = activeAudioLang === track.code;
// //                           return (
// //                             <button
// //                               key={track.code}
// //                               type="button"
// //                               onClick={() => selectAudioLanguage(track.code)}
// //                               className={`w-full flex items-center justify-between px-2 py-1 rounded-xl text-xs transition-colors ${
// //                                 selected
// //                                   ? 'bg-white text-[#141312] font-semibold'
// //                                   : 'text-white/85 hover:bg-white/10 font-medium'
// //                               }`}
// //                             >
// //                               <span className="truncate">{track.label}</span>
// //                               {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
// //                             </button>
// //                           );
// //                         })}
// //                       </div>
// //                     </div>
// //                   )}
// //                 </div>
// //               )}

// //               {qualities.length > 0 && (
// //                 <div className="relative">
// //                   <button
// //                     type="button"
// //                     onClick={() => {
// //                       setActiveMenu(activeMenu === 'quality' ? 'none' : 'quality');
// //                       scheduleHideControls();
// //                     }}
// //                     className="flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-[10.5px] sm:text-[11px] font-medium text-white transition-colors"
// //                     title="Stream Quality"
// //                   >
// //                     <SlidersHorizontal className="w-3 h-3 text-white/80" />
// //                     <span className="tabular-nums">
// //                       {autoQuality ? 'Auto' : currentResolution.split(' ')[0] || 'HD'}
// //                     </span>
// //                   </button>
// //                   {activeMenu === 'quality' && (
// //                     <div className="absolute bottom-9 right-0 w-36 sm:w-40 max-h-44 overflow-y-auto rounded-2xl border border-white/[0.18] bg-[#222120]/95 p-1 shadow-2xl backdrop-blur-3xl z-30">
// //                       <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
// //                         Quality
// //                       </p>
// //                       <div className="space-y-0.5 mt-0.5">
// //                         <button
// //                           type="button"
// //                           onClick={() => selectQuality('auto')}
// //                           className={`w-full flex items-center justify-between px-2 py-1 rounded-xl text-xs transition-colors ${
// //                             autoQuality
// //                               ? 'bg-white text-[#141312] font-semibold'
// //                               : 'text-white/85 hover:bg-white/10 font-medium'
// //                           }`}
// //                         >
// //                           <span>Auto (ABR)</span>
// //                           {autoQuality && <Check className="w-3.5 h-3.5" />}
// //                         </button>
// //                         {qualities.map((q) => (
// //                           <button
// //                             key={q.id}
// //                             type="button"
// //                             onClick={() => selectQuality(q.id)}
// //                             className={`w-full flex items-center justify-between px-2 py-1 rounded-xl text-xs transition-colors ${
// //                               !autoQuality && q.active
// //                                 ? 'bg-white text-[#141312] font-semibold'
// //                                 : 'text-white/85 hover:bg-white/10 font-medium'
// //                             }`}
// //                           >
// //                             <span className="tabular-nums">{q.height}p</span>
// //                             <span className="tabular-nums text-[10px] opacity-70">
// //                               {(q.bandwidth / 1_000_000).toFixed(1)}M
// //                             </span>
// //                           </button>
// //                         ))}
// //                       </div>
// //                     </div>
// //                   )}
// //                 </div>
// //               )}

// //               <button
// //                 type="button"
// //                 onClick={onToggleTheater}
// //                 title={theaterMode ? 'Standard Mode' : 'Expanded Player'}
// //                 className={`hidden xl:flex w-8 h-8 rounded-full border backdrop-blur-xl items-center justify-center transition-colors ${
// //                   theaterMode
// //                     ? 'bg-white text-[#141312] border-white'
// //                     : 'bg-[#222120]/70 hover:bg-white/15 border-white/[0.14] text-white/85 hover:text-white'
// //                 }`}
// //               >
// //                 <RectangleHorizontal className="w-3.5 h-3.5" />
// //               </button>

// //               <button
// //                 type="button"
// //                 onClick={togglePiP}
// //                 title="Picture-in-Picture"
// //                 className="hidden sm:flex w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#222120]/70 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-white/85 hover:text-white items-center justify-center transition-colors"
// //               >
// //                 <PictureInPicture2 className="w-3.5 h-3.5" />
// //               </button>

// //               <button
// //                 type="button"
// //                 onClick={toggleFullscreen}
// //                 title="Fullscreen"
// //                 className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#222120]/75 hover:bg-white/20 border border-white/[0.16] backdrop-blur-xl text-white flex items-center justify-center transition-colors"
// //               >
// //                 {isFullscreen ? (
// //                   <Minimize className="w-3.5 h-3.5" />
// //                 ) : (
// //                   <Maximize className="w-3.5 h-3.5" />
// //                 )}
// //               </button>
// //             </div>
// //           </div>
// //         </div>
// //       )}

// //       {/* MOBILE-RESPONSIVE CHANNEL GUIDE DRAWER */}
// //       {guideDrawerOpen && (
// //         <div className="absolute inset-0 z-30 flex justify-end">
// //           <div
// //             className="flex-1 bg-black/50 backdrop-blur-[2px]"
// //             onClick={() => setGuideDrawerOpen(false)}
// //           />
// //           <aside className="w-[84vw] max-w-[340px] sm:w-88 h-full bg-[#181716]/95 backdrop-blur-3xl border-l border-white/[0.14] flex flex-col shadow-2xl">
// //             <div className="px-3.5 py-3 border-b border-white/[0.1] flex items-center justify-between gap-2 shrink-0">
// //               <div className="min-w-0">
// //                 <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-white">
// //                   Live Channels
// //                 </h3>
// //                 <p className="text-[10.5px] text-white/50 truncate tabular-nums">
// //                   {activeCategory.label} · {drawerChannels.length}
// //                 </p>
// //               </div>
// //               <button
// //                 type="button"
// //                 onClick={() => setGuideDrawerOpen(false)}
// //                 aria-label="Close Guide"
// //                 className="w-7 h-7 rounded-full border border-white/[0.14] bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center text-white/80 hover:text-white transition-colors"
// //               >
// //                 <X className="w-3.5 h-3.5" />
// //               </button>
// //             </div>
// //             <div className="px-3 py-2 border-b border-white/[0.08] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
// //               {quickCategories.map((cat) => {
// //                 const active =
// //                   activeCategory.type === cat.type && activeCategory.value === cat.value;
// //                 return (
// //                   <button
// //                     key={`${cat.type}_${cat.value}`}
// //                     type="button"
// //                     onClick={() => onSelectCategory(cat)}
// //                     className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] transition-colors ${
// //                       active
// //                         ? 'bg-white text-[#141312] font-semibold'
// //                         : 'border border-white/[0.1] bg-white/[0.06] text-white/75 hover:bg-white/[0.14] hover:text-white font-medium'
// //                     }`}
// //                   >
// //                     {cat.label}
// //                   </button>
// //                 );
// //               })}
// //             </div>
// //             <div className="px-3 py-2 border-b border-white/[0.08] shrink-0">
// //               <div className="relative">
// //                 <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
// //                 <input
// //                   type="text"
// //                   value={drawerFilter}
// //                   onChange={(e) => setDrawerFilter(e.target.value)}
// //                   placeholder="Filter channel..."
// //                   className="w-full h-7 sm:h-8 rounded-full bg-white/[0.08] border border-white/[0.12] focus:border-white/30 pl-8 pr-7 text-xs text-white placeholder:text-white/45 outline-none"
// //                 />
// //                 {drawerFilter && (
// //                   <button
// //                     type="button"
// //                     onClick={() => setDrawerFilter('')}
// //                     className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
// //                   >
// //                     <X className="w-3 h-3" />
// //                   </button>
// //                 )}
// //               </div>
// //             </div>
// //             <div className="flex-1 overflow-y-auto p-2 space-y-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
// //               {drawerChannels.map((ch) => {
// //                 const isCurrent = ch.id === channel?.id;
// //                 const epg = allEpgSummary[ch.id];
// //                 const chNow = epg?.now || null;
// //                 return (
// //                   <button
// //                     key={ch.id}
// //                     type="button"
// //                     onClick={() => {
// //                       onSelectChannel(ch);
// //                       scheduleHideControls();
// //                     }}
// //                     className={`w-full min-h-[46px] flex items-center gap-2 px-2.5 py-1.5 rounded-2xl text-left border transition-all ${
// //                       isCurrent
// //                         ? 'bg-white/[0.15] border-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
// //                         : 'bg-white/[0.02] hover:bg-white/[0.08] border-transparent hover:border-white/[0.12]'
// //                     }`}
// //                   >
// //                     <span className="w-7 text-[10.5px] font-semibold text-white/45 tabular-nums shrink-0">
// //                       {ch.channelNo}
// //                     </span>
// //                     <ChannelLogo src={ch.logo} name={ch.name} size="xs" />
// //                     <div className="min-w-0 flex-1">
// //                       <div className="flex items-center gap-1.5">
// //                         <span className="text-xs font-semibold text-white truncate">{ch.name}</span>
// //                         {ch.isHD && (
// //                           <span className="px-1 py-px rounded border border-white/[0.14] bg-white/[0.07] text-[8.5px] text-white/75 font-semibold shrink-0">
// //                             HD
// //                           </span>
// //                         )}
// //                       </div>
// //                       <p className="text-[10px] text-white/50 truncate mt-0.5">
// //                         {chNow ? chNow.title : `${ch.language} · ${ch.genre}`}
// //                       </p>
// //                     </div>
// //                   </button>
// //                 );
// //               })}
// //             </div>
// //           </aside>
// //         </div>
// //       )}
// //     </div>
// //   );
// // };
// import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
// import { createPortal } from 'react-dom';
// import Hls from 'hls.js';
// import shaka from 'shaka-player';
// import {
//   CategorySelection,
//   Channel,
//   EpgSummaryEntry,
//   PlaylistSourceId,
//   PlaylistSourceInfo,
// } from '../types';
// import { ChannelLogo } from './ChannelLogo';
// import { formatTimeIST, formatRemaining, getProgressPercent } from '../utils/time';

// interface VideoPlayerProps {
//   channel: Channel | null;
//   epgSummary: EpgSummaryEntry | null;
//   allChannels: Channel[];
//   allEpgSummary: Record<string, EpgSummaryEntry>;
//   activeCategory: CategorySelection;
//   quickCategories: CategorySelection[];
//   favorites: Set<string>;
//   recentIds: string[];
//   nowMs: number;
//   isFavorite: boolean;
//   onToggleFavorite: (channelId: string) => void;
//   onSelectChannel: (ch: Channel) => void;
//   onSelectCategory: (cat: CategorySelection) => void;
//   onPrevChannel: () => void;
//   onNextChannel: () => void;
//   theaterMode: boolean;
//   onToggleTheater: () => void;
//   onRefreshTokens: () => Promise<void>;
//   onQuickPlayGlobalTest?: () => void;
//   activeSourceId?: PlaylistSourceId;
//   sources?: PlaylistSourceInfo[];
//   onSelectSource?: (sourceId: PlaylistSourceId) => void;
// }

// interface QualityTrack {
//   id: number;
//   height: number;
//   bandwidth: number;
//   active: boolean;
// }

// interface AudioTrackOption {
//   code: string;
//   label: string;
// }

// interface StreamErrorState {
//   code?: number;
//   httpStatus?: number;
//   title: string;
//   message: string;
// }

// interface BrowserMediaCapabilities {
//   isBrowserSupported: boolean;
//   hasMediaSource: boolean;
//   isSecureContext: boolean;
//   h264Supported: boolean;
//   aacSupported: boolean;
//   hevcSupported: boolean;
//   ac3Supported: boolean;
//   eac3Supported: boolean;
//   dashSupported: boolean;
//   hlsSupported: boolean;
//   clearKeySupported: boolean;
// }

// type VideoFitMode = 'contain' | 'cover' | 'fill';

// const FIT_MODE_META: Record<VideoFitMode, { label: string; short: string }> = {
//   contain: { label: 'Original', short: 'Fit' },
//   cover: { label: 'Zoom to fill', short: 'Zoom' },
//   fill: { label: 'Stretch', short: 'Stretch' },
// };

// const BOOST_PRESETS = [100, 150, 200, 250, 300] as const;

// const OK = '#7FC8A0';
// const FAV = '#E5B85C';
// const SURFACE = '#1D2025';

// const LANG_NAMES: Record<string, string> = {
//   hi: 'Hindi', hin: 'Hindi', hindi: 'Hindi',
//   en: 'English', eng: 'English', english: 'English',
//   ta: 'Tamil', tam: 'Tamil', tamil: 'Tamil',
//   te: 'Telugu', tel: 'Telugu', telugu: 'Telugu',
//   or: 'Odia', ori: 'Odia', odia: 'Odia', oriya: 'Odia',
//   bn: 'Bengali', ben: 'Bengali', bengali: 'Bengali',
//   mr: 'Marathi', mar: 'Marathi', marathi: 'Marathi',
//   gu: 'Gujarati', guj: 'Gujarati', gujarati: 'Gujarati',
//   kn: 'Kannada', kan: 'Kannada', kannada: 'Kannada',
//   ml: 'Malayalam', mal: 'Malayalam', malayalam: 'Malayalam',
//   pa: 'Punjabi', pan: 'Punjabi', punjabi: 'Punjabi',
//   bho: 'Bhojpuri',
//   ur: 'Urdu', urd: 'Urdu',
//   und: 'Default',
// };

// function formatAudioLabel(code: string): string {
//   const clean = code.trim().toLowerCase();
//   const base = clean.split('-')[0];
//   if (LANG_NAMES[clean]) return LANG_NAMES[clean];
//   if (LANG_NAMES[base]) return LANG_NAMES[base];
//   try {
//     const display = new Intl.DisplayNames(['en'], { type: 'language' }).of(base);
//     if (display && display.toLowerCase() !== base) {
//       return display.charAt(0).toUpperCase() + display.slice(1);
//     }
//   } catch {
//     // ignore
//   }
//   return code.toUpperCase();
// }

// function isHindiCode(code: string): boolean {
//   const c = code.trim().toLowerCase();
//   return c === 'hi' || c === 'hin' || c === 'hindi' || c.startsWith('hi-');
// }

// let polyfillInstalled = false;
// let cachedCapabilitiesPromise: Promise<BrowserMediaCapabilities> | null = null;

// function isMediaTypeSupported(mimeType: string): boolean {
//   if (typeof MediaSource === 'undefined' || typeof MediaSource.isTypeSupported !== 'function') {
//     return false;
//   }
//   try {
//     return MediaSource.isTypeSupported(mimeType);
//   } catch {
//     return false;
//   }
// }

// async function detectClearKeySupport(
//   shakaDrmSupport?: shaka.extern.DrmSupportType | null
// ): Promise<boolean> {
//   if (typeof navigator === 'undefined' || typeof navigator.requestMediaKeySystemAccess !== 'function') {
//     return Boolean(shakaDrmSupport);
//   }
//   const configs: MediaKeySystemConfiguration[] = [
//     {
//       initDataTypes: ['cenc', 'keyids', 'webm'],
//       videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.4D401F"' }],
//       audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }],
//     },
//     {
//       initDataTypes: ['keyids', 'cenc'],
//       videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }],
//     },
//   ];
//   try {
//     await navigator.requestMediaKeySystemAccess('org.w3.clearkey', configs);
//     return true;
//   } catch {
//     return Boolean(shakaDrmSupport);
//   }
// }

// function detectBrowserCapabilities(): Promise<BrowserMediaCapabilities> {
//   if (cachedCapabilitiesPromise) return cachedCapabilitiesPromise;
//   cachedCapabilitiesPromise = (async () => {
//     const isBrowserSupported = shaka.Player.isBrowserSupported();
//     const hasMediaSource =
//       typeof MediaSource !== 'undefined' && typeof MediaSource.isTypeSupported === 'function';
//     const isSecureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
//     const h264Supported = isMediaTypeSupported('video/mp4; codecs="avc1.4D401F"');
//     const aacSupported = isMediaTypeSupported('audio/mp4; codecs="mp4a.40.2"');
//     const hevcSupported =
//       isMediaTypeSupported('video/mp4; codecs="hvc1.1.6.L93.B0"') ||
//       isMediaTypeSupported('video/mp4; codecs="hev1.1.6.L93.B0"');
//     const ac3Supported = isMediaTypeSupported('audio/mp4; codecs="ac-3"');
//     const eac3Supported = isMediaTypeSupported('audio/mp4; codecs="ec-3"');
//     let dashSupported = hasMediaSource;
//     let hlsSupported = hasMediaSource;
//     let clearKeyFromProbe: shaka.extern.DrmSupportType | null | undefined;
//     try {
//       const support = await shaka.Player.probeSupport();
//       dashSupported = Boolean(support.manifest?.['application/dash+xml'] ?? hasMediaSource);
//       hlsSupported = Boolean(
//         support.manifest?.['application/x-mpegurl'] ||
//         support.manifest?.['application/vnd.apple.mpegurl'] ||
//         hasMediaSource
//       );
//       clearKeyFromProbe = support.drm?.['org.w3.clearkey'];
//     } catch {
//       // ignore
//     }
//     const clearKeySupported = await detectClearKeySupport(clearKeyFromProbe);
//     return {
//       isBrowserSupported,
//       hasMediaSource,
//       isSecureContext,
//       h264Supported,
//       aacSupported,
//       hevcSupported,
//       ac3Supported,
//       eac3Supported,
//       dashSupported,
//       hlsSupported,
//       clearKeySupported,
//     };
//   })();
//   return cachedCapabilitiesPromise;
// }

// function mergeChannelClearKeys(channel: Channel): Record<string, string> {
//   const merged: Record<string, string> = { ...(channel.clearKeys || {}) };
//   if (channel.drm?.type === 'clearkey' && channel.drm.keyId && channel.drm.key) {
//     merged[channel.drm.keyId] = channel.drm.key;
//   }
//   return merged;
// }

// type PlaybackEngine = 'hls' | 'shaka' | 'native';
// type StreamProxyMode = 'direct' | 'relay' | 'corsproxy';

// function choosePlaybackEngine(channel: Channel, hasClearKey: boolean): PlaybackEngine {
//   const targetUrl = channel.innerUrl || channel.streamUrl || '';
//   const isDash = channel.manifestType === 'mpd' || /\.mpd(\?|#|$)/i.test(targetUrl);
//   if (isDash || hasClearKey) {
//     return 'shaka';
//   }
//   const isDirectVideo =
//     channel.manifestType === 'direct' || /\.(mp4|mkv|webm|mov|avi|flv)(\?|#|$)/i.test(targetUrl);
//   if (!isDirectVideo && Hls.isSupported()) {
//     return 'hls';
//   }
//   return 'native';
// }

// function canPlayDirectWithQueryToken(channel: Channel): boolean {
//   const target = channel.innerUrl || channel.streamUrl || '';
//   const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
//   const isHttpStream = /^http:\/\//i.test(target);
//   if (isHttpsPage && isHttpStream) return false;
//   if (!/^https?:\/\//i.test(target)) return false;
//   if (!channel.cookie || !channel.cookie.includes('__hdnea__=')) return false;
//   return (
//     target.includes('cdn.jio.com') ||
//     target.includes('vgcdn.net') ||
//     target.includes('sflex.fun')
//   );
// }

// function getInitialProxyMode(channel: Channel): StreamProxyMode {
//   if (canPlayDirectWithQueryToken(channel)) {
//     return 'direct';
//   }
//   const target = channel.innerUrl || channel.streamUrl || '';
//   const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
//   const isHttpStream = /^http:\/\//i.test(target);
//   const needsAuthOrCustomHeaders = Boolean(
//     channel.cookie ||
//     channel.userAgent ||
//     channel.referrer ||
//     channel.proxyBase ||
//     (channel.headers && Object.keys(channel.headers).length > 0)
//   );
//   if ((isHttpsPage && isHttpStream) || needsAuthOrCustomHeaders) {
//     return 'relay';
//   }
//   return 'direct';
// }

// function rewriteUriForProxyMode(
//   uri: string,
//   channel: Channel,
//   mode: StreamProxyMode,
//   appendCookieQuery: boolean,
//   sourceId?: string
// ): string {
//   if (!/^https?:\/\//i.test(uri)) return uri;
//   if (uri.includes('/api/stream-proxy?') || uri.includes('/api/stream?')) return uri;
//   if (mode === 'relay' && typeof window !== 'undefined') {
//     const srcParam = sourceId ? `&src=${encodeURIComponent(sourceId)}` : '';
//     return `${window.location.origin}/api/stream-proxy?ch=${encodeURIComponent(
//       channel.id
//     )}${srcParam}&url=${encodeURIComponent(uri)}`;
//   }
//   if (mode === 'corsproxy') {
//     if (uri.startsWith('https://corsproxy.io/?')) return uri;
//     return `https://corsproxy.io/?url=${encodeURIComponent(uri)}`;
//   }

//   let target = uri;
//   if (
//     appendCookieQuery &&
//     channel.cookie &&
//     !target.includes('__hdnea__=') &&
//     (target.includes('cdn.jio.com') || target.includes('vgcdn.net') || target.includes('sflex.fun'))
//   ) {
//     target += (target.includes('?') ? '&' : '?') + channel.cookie;
//   }

//   if (channel.proxyBase && !target.startsWith(channel.proxyBase)) {
//     return `${channel.proxyBase}${encodeURIComponent(target)}`;
//   }
//   return target;
// }

// /* -------------------------------------------------------------------------- */
// /* Clean geometric icons                                                       */
// /* -------------------------------------------------------------------------- */
// const Icon = {
//   Close: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
//       <path d="M18 6L6 18M6 6l12 12" />
//     </svg>
//   ),
//   PiP: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <rect x="3" y="5" width="18" height="14" rx="3" />
//       <rect x="11.5" y="11" width="7" height="5.5" rx="1.5" fill="currentColor" stroke="none" />
//     </svg>
//   ),
//   Channels: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M4 7h16M4 12h16M4 17h10" />
//     </svg>
//   ),
//   Star: ({ filled = false, className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" className={className}>
//       <path d="M12 2.8l2.85 5.78 6.38.93-4.61 4.5 1.09 6.35L12 17.35l-5.71 3.01 1.09-6.35-4.61-4.5 6.38-.93L12 2.8z" />
//     </svg>
//   ),
//   VolumeHigh: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M11 5L6.5 9H3.5a1 1 0 00-1 1v4a1 1 0 001 1h3L11 19V5z" fill="currentColor" />
//       <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9.2 9.2 0 010 13" />
//     </svg>
//   ),
//   VolumeMid: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M11 5L6.5 9H3.5a1 1 0 00-1 1v4a1 1 0 001 1h3L11 19V5z" fill="currentColor" />
//       <path d="M15.5 8.5a5 5 0 010 7" />
//     </svg>
//   ),
//   VolumeLow: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M11 5L6.5 9H3.5a1 1 0 00-1 1v4a1 1 0 001 1h3L11 19V5z" fill="currentColor" />
//     </svg>
//   ),
//   VolumeMute: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M11 5L6.5 9H3.5a1 1 0 00-1 1v4a1 1 0 001 1h3L11 19V5z" fill="currentColor" />
//       <path d="M21 9.5l-5 5M16 9.5l5 5" />
//     </svg>
//   ),
//   Brightness: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" className={className}>
//       <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
//       <path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8L6 18M18 6l1.8-1.8" />
//     </svg>
//   ),
//   Play: ({ className = 'w-6 h-6' }) => (
//     <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
//       <path d="M7.5 5.2c0-1.15 1.25-1.86 2.24-1.27l10.2 6.13c.96.58.96 1.96 0 2.54l-10.2 6.13c-.99.59-2.24-.12-2.24-1.27V5.2z" />
//     </svg>
//   ),
//   Pause: ({ className = 'w-6 h-6' }) => (
//     <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
//       <rect x="6.2" y="4.8" width="4.2" height="14.4" rx="1.6" />
//       <rect x="13.6" y="4.8" width="4.2" height="14.4" rx="1.6" />
//     </svg>
//   ),
//   PrevChannel: ({ className = 'w-5 h-5' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M18 6l-7 6 7 6M9 6v12" />
//     </svg>
//   ),
//   NextChannel: ({ className = 'w-5 h-5' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M6 6l7 6-7 6M15 6v12" />
//     </svg>
//   ),
//   AudioWave: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
//       <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
//     </svg>
//   ),
//   Settings: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <circle cx="12" cy="12" r="3" />
//       <path d="M19.4 15a1.6 1.6 0 00.32 1.76l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.6 1.6 0 00-1.76-.32 1.6 1.6 0 00-.97 1.47V21a2 2 0 01-4 0v-.1a1.6 1.6 0 00-1.03-1.47 1.6 1.6 0 00-1.76.32l-.06.06A2 2 0 014.28 16.98l.06-.06a1.6 1.6 0 00.32-1.76 1.6 1.6 0 00-1.47-.97H3a2 2 0 010-4h.1a1.6 1.6 0 001.47-1.03 1.6 1.6 0 00-.32-1.76l-.06-.06A2 2 0 017.02 4.3l.06.06a1.6 1.6 0 001.76.32H9a1.6 1.6 0 00.97-1.47V3a2 2 0 014 0v.1a1.6 1.6 0 00.97 1.47 1.6 1.6 0 001.76-.32l.06-.06a2 2 0 112.83 2.83l-.06.06a1.6 1.6 0 00-.32 1.76V9a1.6 1.6 0 001.47.97H21a2 2 0 010 4h-.1a1.6 1.6 0 00-1.47.97z" />
//     </svg>
//   ),
//   Quality: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <rect x="3" y="6" width="18" height="12" rx="2.5" />
//       <path d="M8 10v4M12 10v4M16 10v4" />
//     </svg>
//   ),
//   AspectFit: ({ mode = 'contain', className = 'w-4 h-4' }: { mode?: VideoFitMode; className?: string }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <rect x="3" y="5" width="18" height="14" rx="2.5" />
//       {mode === 'contain' && <rect x="6.5" y="8" width="11" height="8" rx="1" strokeDasharray="2 1.5" />}
//       {mode === 'cover' && <path d="M7 9l-2-2m12 2l2-2M7 15l-2 2m12-2l2 2" />}
//       {mode === 'fill' && <path d="M6 12h12M8.5 9.5L6 12l2.5 2.5M15.5 9.5L18 12l-2.5 2.5" />}
//     </svg>
//   ),
//   Fullscreen: ({ active = false, className = 'w-4 h-4' }) =>
//     active ? (
//       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
//         <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
//       </svg>
//     ) : (
//       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
//         <path d="M4 9V5a1 1 0 011-1h4M20 9V5a1 1 0 00-1-1h-4M4 15v4a1 1 0 001 1h4M20 15v4a1 1 0 01-1 1h-4" />
//       </svg>
//     ),
//   Theater: ({ className = 'w-4 h-4' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" className={className}>
//       <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
//     </svg>
//   ),
//   Search: ({ className = 'w-3.5 h-3.5' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
//       <circle cx="11" cy="11" r="7" />
//       <path d="M20 20l-3.5-3.5" />
//     </svg>
//   ),
//   Refresh: ({ className = 'w-3.5 h-3.5' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M20 11a8.1 8.1 0 00-15.5-2M4 5v4h4M4 13a8.1 8.1 0 0015.5 2m.5 4v-4h-4" />
//     </svg>
//   ),
//   Tv: ({ className = 'w-6 h-6' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <rect x="2.5" y="6" width="19" height="13" rx="3" />
//       <path d="M8 3l4 3 4-3" />
//     </svg>
//   ),
//   Check: ({ className = 'w-3.5 h-3.5' }) => (
//     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
//       <path d="M5 12l5 5L20 7" />
//     </svg>
//   ),
// };

// /* Pure volume icon chooser */
// const VolumeIcon: React.FC<{ v: number; muted: boolean; className?: string }> = ({ v, muted, className }) => {
//   if (muted || v === 0) return <Icon.VolumeMute className={className} />;
//   if (v < 0.35) return <Icon.VolumeLow className={className} />;
//   if (v < 0.7) return <Icon.VolumeMid className={className} />;
//   return <Icon.VolumeHigh className={className} />;
// };

// /* Transparent glass with solid fallback. Same system as the rest of the app. */
// const PlayerStyles: React.FC = () => (
//   <style>{`
// .vp-glass {
//   background: rgba(21, 24, 28, 0.55);
//   border: 1px solid rgba(255, 255, 255, 0.11);
// }
// @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
//   .vp-glass {
//     background: rgba(21, 24, 28, 0.42);
//     backdrop-filter: blur(22px) saturate(118%);
//     -webkit-backdrop-filter: blur(22px) saturate(118%);
//   }
// }
// @media (prefers-reduced-transparency: reduce) {
//   .vp-glass {
//     background: rgba(21, 24, 28, 0.9) !important;
//     backdrop-filter: none !important;
//     -webkit-backdrop-filter: none !important;
//   }
// }

// .vp-sheet { background: rgba(29, 32, 37, 0.97); }
// @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
//   .vp-sheet {
//     background: rgba(29, 32, 37, 0.82);
//     backdrop-filter: blur(24px) saturate(118%);
//     -webkit-backdrop-filter: blur(24px) saturate(118%);
//   }
// }
// @media (prefers-reduced-transparency: reduce) {
//   .vp-sheet {
//     background: rgba(29, 32, 37, 0.98) !important;
//     backdrop-filter: none !important;
//     -webkit-backdrop-filter: none !important;
//   }
// }

// @keyframes vpFade { from { opacity: 0 } to { opacity: 1 } }
// .vp-fade { animation: vpFade .16s ease-out both; }
// @media (prefers-reduced-motion: reduce) { .vp-fade { animation: none !important; } }
// `}</style>
// );

// export const VideoPlayer: React.FC<VideoPlayerProps> = ({
//   channel,
//   epgSummary,
//   allChannels,
//   allEpgSummary,
//   activeCategory,
//   quickCategories,
//   favorites,
//   recentIds,
//   nowMs,
//   isFavorite,
//   onToggleFavorite,
//   onSelectChannel,
//   onSelectCategory,
//   onPrevChannel,
//   onNextChannel,
//   theaterMode,
//   onToggleTheater,
//   onRefreshTokens,
//   activeSourceId,
//   sources,
//   onSelectSource,
// }) => {
//   const containerRef = useRef<HTMLDivElement>(null);
//   const videoRef = useRef<HTMLVideoElement>(null);
//   const playerRef = useRef<shaka.Player | null>(null);
//   const hlsRef = useRef<Hls | null>(null);
//   const activeEngineRef = useRef<PlaybackEngine | null>(null);
//   const shakaAttachedRef = useRef(false);
//   const capabilitiesRef = useRef<BrowserMediaCapabilities | null>(null);
//   const hideTimerRef = useRef<number | null>(null);
//   const bufferingDebounceTimerRef = useRef<number | null>(null);

//   const audioCtxRef = useRef<AudioContext | null>(null);
//   const gainNodeRef = useRef<GainNode | null>(null);
//   const audioGraphConnectedRef = useRef(false);

//   const autoAttemptsRef = useRef(0);
//   const hlsMediaRecoveryCountRef = useRef(0);
//   const lastVideoTimeRef = useRef(0);
//   const lastTimeProgressAtRef = useRef(Date.now());
//   const stuckNudgeCountRef = useRef(0);
//   const forceAvcOnlyRef = useRef(false);
//   const userPausedRef = useRef(false);
//   const hindiAppliedForChRef = useRef<string>('');
//   const channelRef = useRef<Channel | null>(channel);
//   channelRef.current = channel;
//   const onRefreshTokensRef = useRef(onRefreshTokens);
//   onRefreshTokensRef.current = onRefreshTokens;

//   const [playerReady, setPlayerReady] = useState(false);
//   const [isPlaying, setIsPlaying] = useState(false);
//   const [isBuffering, setIsBuffering] = useState(false);
//   const [isReconnecting, setIsReconnecting] = useState(false);
//   const [isMuted, setIsMuted] = useState(false);
//   const [autoplayMutedHint, setAutoplayMutedHint] = useState(false);
//   const [volume, setVolume] = useState(0.9);
//   const [brightness, setBrightness] = useState(1);
//   const [soundBoost, setSoundBoost] = useState<number>(100);
//   const [boostAvailable, setBoostAvailable] = useState(true);
//   const [fitMode, setFitMode] = useState<VideoFitMode>('contain');
//   const [fitToast, setFitToast] = useState<string | null>(null);
//   const [isFullscreen, setIsFullscreen] = useState(false);
//   const [showControls, setShowControls] = useState(true);
//   const [activeMenu, setActiveMenu] = useState<'none' | 'quality' | 'audio' | 'sound' | 'fit' | 'settings'>('none');
//   const [guideDrawerOpen, setGuideDrawerOpen] = useState(false);
//   const [drawerFilter, setDrawerFilter] = useState('');
//   const [qualities, setQualities] = useState<QualityTrack[]>([]);
//   const [autoQuality, setAutoQuality] = useState(true);
//   const [currentResolution, setCurrentResolution] = useState<string>('');
//   const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
//   const [activeAudioLang, setActiveAudioLang] = useState<string>('');
//   const [streamError, setStreamError] = useState<StreamErrorState | null>(null);
//   const [retryCount, setRetryCount] = useState(0);
//   const [refreshingTokens, setRefreshingTokens] = useState(false);

//   /* Gesture indicators: { value 0..1 } while the finger is on the screen */
//   const [volumeGesture, setVolumeGesture] = useState<number | null>(null);
//   const [brightnessGesture, setBrightnessGesture] = useState<number | null>(null);
//   const gestureRef = useRef<{
//     kind: 'volume' | 'brightness' | null;
//     startY: number;
//     startValue: number;
//     active: boolean;
//   }>({ kind: null, startY: 0, startValue: 0, active: false });
//   const gestureHideTimerRef = useRef<number | null>(null);

//   const applyAudioBoost = useCallback((boostPercent: number) => {
//     const video = videoRef.current;
//     if (!video) return;
//     const multiplier = Math.max(1, Math.min(3, boostPercent / 100));

//     if (multiplier === 1 && !audioGraphConnectedRef.current) {
//       return;
//     }

//     try {
//       if (!audioGraphConnectedRef.current) {
//         const AudioCtx =
//           window.AudioContext ||
//           (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
//         if (!AudioCtx) {
//           setBoostAvailable(false);
//           return;
//         }
//         const ctx = new AudioCtx();
//         const source = ctx.createMediaElementSource(video);
//         const gainNode = ctx.createGain();
//         const limiter = ctx.createDynamicsCompressor();
//         limiter.threshold.setValueAtTime(-4, ctx.currentTime);
//         limiter.knee.setValueAtTime(12, ctx.currentTime);
//         limiter.ratio.setValueAtTime(12, ctx.currentTime);
//         limiter.attack.setValueAtTime(0.003, ctx.currentTime);
//         limiter.release.setValueAtTime(0.18, ctx.currentTime);

//         source.connect(gainNode);
//         gainNode.connect(limiter);
//         limiter.connect(ctx.destination);

//         audioCtxRef.current = ctx;
//         gainNodeRef.current = gainNode;
//         audioGraphConnectedRef.current = true;
//       }

//       if (audioCtxRef.current?.state === 'suspended') {
//         audioCtxRef.current.resume().catch(() => { });
//       }
//       if (gainNodeRef.current && audioCtxRef.current) {
//         gainNodeRef.current.gain.setTargetAtTime(
//           multiplier,
//           audioCtxRef.current.currentTime,
//           0.04
//         );
//       }
//     } catch {
//       setBoostAvailable(false);
//     }
//   }, []);

//   useEffect(() => {
//     applyAudioBoost(soundBoost);
//   }, [soundBoost, applyAudioBoost]);

//   useEffect(() => {
//     return () => {
//       if (audioCtxRef.current) {
//         audioCtxRef.current.close().catch(() => { });
//         audioCtxRef.current = null;
//         gainNodeRef.current = null;
//         audioGraphConnectedRef.current = false;
//       }
//     };
//   }, []);

//   const cycleFitMode = useCallback(() => {
//     setFitMode((prev) => {
//       const next: VideoFitMode =
//         prev === 'contain' ? 'cover' : prev === 'cover' ? 'fill' : 'contain';
//       setFitToast(FIT_MODE_META[next].label);
//       return next;
//     });
//   }, []);

//   useEffect(() => {
//     if (!fitToast) return;
//     const t = window.setTimeout(() => setFitToast(null), 1300);
//     return () => window.clearTimeout(t);
//   }, [fitToast]);

//   const setBufferingDebounced = useCallback((buffering: boolean, delay = 600) => {
//     if (bufferingDebounceTimerRef.current) {
//       window.clearTimeout(bufferingDebounceTimerRef.current);
//       bufferingDebounceTimerRef.current = null;
//     }
//     if (buffering) {
//       bufferingDebounceTimerRef.current = window.setTimeout(() => {
//         setIsBuffering(true);
//       }, delay);
//     } else {
//       setIsBuffering(false);
//     }
//   }, []);

//   useEffect(() => {
//     autoAttemptsRef.current = 0;
//     hlsMediaRecoveryCountRef.current = 0;
//     stuckNudgeCountRef.current = 0;
//     lastVideoTimeRef.current = 0;
//     lastTimeProgressAtRef.current = Date.now();
//     forceAvcOnlyRef.current = false;
//     userPausedRef.current = false;
//     hindiAppliedForChRef.current = '';
//     setIsReconnecting(false);
//     setBufferingDebounced(false, 0);
//   }, [channel?.id, channel?.streamUrl, setBufferingDebounced]);

//   const scheduleHideControls = useCallback(() => {
//     setShowControls(true);
//     if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
//     hideTimerRef.current = window.setTimeout(() => {
//       setActiveMenu('none');
//       setShowControls(false);
//     }, 3400);
//   }, []);

//   const selectFitMode = useCallback(
//     (mode: VideoFitMode) => {
//       setFitMode(mode);
//       setFitToast(FIT_MODE_META[mode].label);
//       setActiveMenu('none');
//       scheduleHideControls();
//     },
//     [scheduleHideControls]
//   );

//   useEffect(() => {
//     if (channel?.id) {
//       scheduleHideControls();
//     }
//   }, [channel?.id, scheduleHideControls]);

//   useEffect(() => {
//     return () => {
//       if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
//       if (bufferingDebounceTimerRef.current) window.clearTimeout(bufferingDebounceTimerRef.current);
//       if (gestureHideTimerRef.current) window.clearTimeout(gestureHideTimerRef.current);
//     };
//   }, []);

//   const refreshTracksInfo = useCallback(() => {
//     const engine = activeEngineRef.current;
//     const video = videoRef.current;
//     if (engine === 'hls') {
//       const hls = hlsRef.current;
//       if (!hls) return;
//       try {
//         const seenQualities = new Map<number, QualityTrack>();
//         hls.levels.forEach((lvl, idx) => {
//           if (!lvl.height) return;
//           const existing = seenQualities.get(lvl.height);
//           const bw = lvl.bitrate || 0;
//           if (!existing || bw > existing.bandwidth) {
//             seenQualities.set(lvl.height, {
//               id: idx,
//               height: lvl.height,
//               bandwidth: bw,
//               active: idx === hls.currentLevel || (hls.autoLevelEnabled && idx === hls.loadLevel),
//             });
//           }
//         });
//         setQualities(Array.from(seenQualities.values()).sort((a, b) => b.height - a.height));
//         const activeIdx = hls.currentLevel >= 0 ? hls.currentLevel : hls.loadLevel;
//         const activeLvl = hls.levels[activeIdx];
//         if (activeLvl?.height) {
//           setCurrentResolution(`${activeLvl.height}p`);
//         }
//         const audioCodeMap = new Map<string, AudioTrackOption>();
//         hls.audioTracks.forEach((t, idx) => {
//           const code = (t.lang || t.name || `trk-${idx}`).trim();
//           if (!audioCodeMap.has(code)) {
//             audioCodeMap.set(code, {
//               code,
//               label: t.name && !LANG_NAMES[code.toLowerCase()] ? t.name : formatAudioLabel(code),
//             });
//           }
//         });
//         const mappedAudio = Array.from(audioCodeMap.values()).sort((a, b) => {
//           if (isHindiCode(a.code) && !isHindiCode(b.code)) return -1;
//           if (!isHindiCode(a.code) && isHindiCode(b.code)) return 1;
//           return a.label.localeCompare(b.label);
//         });
//         setAudioTracks(mappedAudio);
//         const chId = channelRef.current?.id || '';
//         const hindiIdx = hls.audioTracks.findIndex((t) => isHindiCode(t.lang || t.name || ''));
//         if (hindiIdx >= 0 && chId && hindiAppliedForChRef.current !== chId) {
//           hindiAppliedForChRef.current = chId;
//           if (hls.audioTrack !== hindiIdx) {
//             hls.audioTrack = hindiIdx;
//           }
//           setActiveAudioLang(hls.audioTracks[hindiIdx].lang || hls.audioTracks[hindiIdx].name || '');
//           return;
//         }
//         const activeHlsAudio = hls.audioTracks[hls.audioTrack];
//         if (activeHlsAudio) {
//           setActiveAudioLang(activeHlsAudio.lang || activeHlsAudio.name || '');
//         } else if (mappedAudio.length > 0) {
//           setActiveAudioLang(mappedAudio[0].code);
//         }
//       } catch {
//         // ignore
//       }
//       return;
//     }
//     const player = playerRef.current;
//     if (!player || engine !== 'shaka') return;
//     try {
//       const variants = player.getVariantTracks();
//       const activeTrack = variants.find((v) => v.active);
//       if (
//         activeTrack &&
//         (activeTrack.videoCodec || '').toLowerCase().match(/^(hvc1|hev1)/) &&
//         video &&
//         video.readyState >= 2 &&
//         video.videoWidth === 0
//       ) {
//         const avcFallback = variants.find((t) =>
//           (t.videoCodec || '').toLowerCase().startsWith('avc')
//         );
//         if (avcFallback) {
//           forceAvcOnlyRef.current = true;
//           player.selectVariantTrack(avcFallback, true);
//           return;
//         }
//       }
//       const seenQualities = new Map<number, QualityTrack>();
//       for (const v of variants) {
//         if (!v.height) continue;
//         const existing = seenQualities.get(v.height);
//         if (!existing || v.bandwidth > existing.bandwidth) {
//           seenQualities.set(v.height, {
//             id: v.id,
//             height: v.height,
//             bandwidth: v.bandwidth,
//             active: v.active,
//           });
//         }
//       }
//       const sorted = Array.from(seenQualities.values()).sort((a, b) => b.height - a.height);
//       setQualities(sorted);
//       if (activeTrack && activeTrack.height) {
//         setCurrentResolution(`${activeTrack.height}p`);
//       }
//       const rawLangs = Array.from(new Set(player.getAudioLanguages().filter(Boolean)));
//       const mappedAudio: AudioTrackOption[] = rawLangs.map((code) => ({
//         code,
//         label: formatAudioLabel(code),
//       }));
//       mappedAudio.sort((a, b) => {
//         if (isHindiCode(a.code) && !isHindiCode(b.code)) return -1;
//         if (!isHindiCode(a.code) && isHindiCode(b.code)) return 1;
//         return a.label.localeCompare(b.label);
//       });
//       setAudioTracks(mappedAudio);
//       const chId = channelRef.current?.id || '';
//       const hindiOption = mappedAudio.find((a) => isHindiCode(a.code));
//       if (hindiOption && chId && hindiAppliedForChRef.current !== chId) {
//         hindiAppliedForChRef.current = chId;
//         if (activeTrack?.language !== hindiOption.code) {
//           player.selectAudioLanguage(hindiOption.code);
//           setActiveAudioLang(hindiOption.code);
//           return;
//         }
//       }
//       if (activeTrack?.language) {
//         setActiveAudioLang(activeTrack.language);
//       } else if (mappedAudio.length > 0) {
//         setActiveAudioLang(mappedAudio[0].code);
//       }
//     } catch {
//       // ignore
//     }
//   }, []);

//   useEffect(() => {
//     if (!polyfillInstalled) {
//       shaka.polyfill.installAll();
//       polyfillInstalled = true;
//     }
//     const video = videoRef.current;
//     if (!video) return;
//     const player = new shaka.Player();
//     playerRef.current = player;
//     let mounted = true;
//     setPlayerReady(true);

//     const triggerSilentRecovery = (reasonHttp?: number, isCodecIssue = false) => {
//       if (!mounted) return;
//       if (isCodecIssue) {
//         forceAvcOnlyRef.current = true;
//       }
//       if (autoAttemptsRef.current < 3) {
//         autoAttemptsRef.current += 1;
//         const attempt = autoAttemptsRef.current;
//         setIsReconnecting(true);
//         setBufferingDebounced(true, 0);
//         setStreamError(null);
//         const activeCh = channelRef.current;
//         const needsTokenRefresh =
//           Boolean(activeCh?.cookie) &&
//           (reasonHttp === 403 || reasonHttp === 401 || attempt === 2);
//         window.setTimeout(() => {
//           if (!mounted) return;
//           if (needsTokenRefresh) {
//             onRefreshTokensRef
//               .current()
//               .catch(() => { })
//               .finally(() => {
//                 if (mounted) setRetryCount((c) => c + 1);
//               });
//           } else {
//             setRetryCount((c) => c + 1);
//           }
//         }, attempt * 500);
//         return;
//       }
//       setBufferingDebounced(false, 0);
//       setIsReconnecting(false);
//       setStreamError({
//         httpStatus: reasonHttp,
//         title: 'Stream paused',
//         message: 'The live stream was interrupted.',
//       });
//     };

//     const onErrorEvent = (event: Event) => {
//       if (!mounted || activeEngineRef.current !== 'shaka') return;
//       const detail = (event as CustomEvent).detail as {
//         severity?: number;
//         code?: number;
//         data?: unknown[];
//       };
//       const httpStatus =
//         detail?.code === 1001 && Array.isArray(detail.data)
//           ? Number(detail.data[1])
//           : undefined;
//       if (detail?.code === 3016) {
//         try {
//           const variants = player.getVariantTracks();
//           const avcTrack = variants.find((t) =>
//             (t.videoCodec || '').toLowerCase().startsWith('avc')
//           );
//           if (avcTrack && !forceAvcOnlyRef.current) {
//             forceAvcOnlyRef.current = true;
//             player.configure({ preferredVideoCodecs: ['avc1'] });
//             player.selectVariantTrack(avcTrack, true);
//             video.play().catch(() => { });
//             return;
//           }
//         } catch {
//           // ignore
//         }
//         triggerSilentRecovery(httpStatus, true);
//         return;
//       }
//       if (detail && detail.severity === shaka.util.Error.Severity.CRITICAL) {
//         triggerSilentRecovery(httpStatus, false);
//       }
//     };

//     const onBuffering = (event: Event) => {
//       if (!mounted || activeEngineRef.current !== 'shaka') return;
//       const detail = (event as CustomEvent).detail;
//       const buffering = Boolean(detail?.buffering);
//       setBufferingDebounced(buffering, buffering ? 600 : 0);
//       if (!buffering) {
//         setIsReconnecting(false);
//       }
//     };

//     const onAdaptation = () => {
//       if (mounted && activeEngineRef.current === 'shaka') refreshTracksInfo();
//     };

//     player.addEventListener('error', onErrorEvent);
//     player.addEventListener('buffering', onBuffering);
//     player.addEventListener('adaptation', onAdaptation);
//     player.addEventListener('trackschanged', onAdaptation);

//     const onPlay = () => {
//       if (!mounted) return;
//       setIsPlaying(true);
//       setIsReconnecting(false);
//       lastTimeProgressAtRef.current = Date.now();
//       if (audioCtxRef.current?.state === 'suspended') {
//         audioCtxRef.current.resume().catch(() => { });
//       }
//     };

//     const onPlaying = () => {
//       if (!mounted) return;
//       setIsPlaying(true);
//       setBufferingDebounced(false, 0);
//       setIsReconnecting(false);
//       lastTimeProgressAtRef.current = Date.now();
//       stuckNudgeCountRef.current = 0;
//     };

//     const onTimeUpdate = () => {
//       if (!mounted || !video) return;
//       if (Math.abs(video.currentTime - lastVideoTimeRef.current) > 0.05) {
//         lastVideoTimeRef.current = video.currentTime;
//         lastTimeProgressAtRef.current = Date.now();
//         stuckNudgeCountRef.current = 0;
//         setBufferingDebounced(false, 0);
//       }
//     };

//     const onPause = () => {
//       if (!mounted) return;
//       setIsPlaying(false);
//     };

//     const onStalledOrWaiting = () => {
//       if (!mounted || userPausedRef.current) return;
//       setBufferingDebounced(true, 800);
//     };

//     const onLoadedMetadata = () => {
//       if (!mounted || !video) return;
//       window.setTimeout(() => {
//         if (!mounted || !videoRef.current) return;
//         if (
//           videoRef.current.readyState >= 2 &&
//           videoRef.current.videoWidth === 0 &&
//           !forceAvcOnlyRef.current
//         ) {
//           if (activeEngineRef.current === 'hls' && hlsRef.current) {
//             hlsRef.current.swapAudioCodec();
//             hlsRef.current.recoverMediaError();
//           } else {
//             triggerSilentRecovery(undefined, true);
//           }
//         }
//       }, 1600);
//     };

//     const onVolumeChange = () => {
//       if (!mounted || !video) return;
//       setIsMuted(video.muted);
//       setVolume(video.volume);
//     };

//     const onVideoError = () => {
//       if (!mounted) return;
//       if (
//         activeEngineRef.current === 'hls' &&
//         hlsRef.current &&
//         hlsMediaRecoveryCountRef.current < 2
//       ) {
//         hlsMediaRecoveryCountRef.current += 1;
//         if (hlsMediaRecoveryCountRef.current === 2) {
//           hlsRef.current.swapAudioCodec();
//         }
//         hlsRef.current.recoverMediaError();
//         return;
//       }
//       triggerSilentRecovery(undefined, true);
//     };

//     video.addEventListener('play', onPlay);
//     video.addEventListener('playing', onPlaying);
//     video.addEventListener('timeupdate', onTimeUpdate);
//     video.addEventListener('pause', onPause);
//     video.addEventListener('waiting', onStalledOrWaiting);
//     video.addEventListener('stalled', onStalledOrWaiting);
//     video.addEventListener('loadedmetadata', onLoadedMetadata);
//     video.addEventListener('volumechange', onVolumeChange);
//     video.addEventListener('error', onVideoError);

//     return () => {
//       mounted = false;
//       video.removeEventListener('play', onPlay);
//       video.removeEventListener('playing', onPlaying);
//       video.removeEventListener('timeupdate', onTimeUpdate);
//       video.removeEventListener('pause', onPause);
//       video.removeEventListener('waiting', onStalledOrWaiting);
//       video.removeEventListener('stalled', onStalledOrWaiting);
//       video.removeEventListener('loadedmetadata', onLoadedMetadata);
//       video.removeEventListener('volumechange', onVolumeChange);
//       video.removeEventListener('error', onVideoError);
//       player.removeEventListener('error', onErrorEvent);
//       player.removeEventListener('buffering', onBuffering);
//       player.removeEventListener('adaptation', onAdaptation);
//       player.removeEventListener('trackschanged', onAdaptation);
//       if (hlsRef.current) {
//         hlsRef.current.destroy();
//         hlsRef.current = null;
//       }
//       shakaAttachedRef.current = false;
//       player.destroy().catch(() => { });
//       playerRef.current = null;
//     };
//   }, [refreshTracksInfo, setBufferingDebounced]);

//   useEffect(() => {
//     const interval = window.setInterval(() => {
//       const video = videoRef.current;
//       const engine = activeEngineRef.current;
//       if (!video || !channel || streamError || userPausedRef.current || !engine) return;
//       const now = Date.now();
//       const stuckMs = now - lastTimeProgressAtRef.current;
//       if (stuckMs > 8000 && !video.paused) {
//         lastTimeProgressAtRef.current = now;
//         stuckNudgeCountRef.current += 1;
//         if (engine === 'hls' && hlsRef.current) {
//           try {
//             const current = video.currentTime;
//             let hasBufferAhead = false;
//             for (let i = 0; i < video.buffered.length; i++) {
//               if (video.buffered.start(i) <= current && current < video.buffered.end(i) - 0.2) {
//                 hasBufferAhead = true;
//                 break;
//               }
//             }
//             if (!hasBufferAhead && hlsRef.current.liveSyncPosition) {
//               video.currentTime = hlsRef.current.liveSyncPosition;
//             }
//             hlsRef.current.startLoad();
//           } catch {
//             // ignore
//           }
//         } else if (engine === 'shaka' && playerRef.current) {
//           try {
//             const range = playerRef.current.seekRange();
//             if (range.end > 0 && range.end - video.currentTime > 15) {
//               video.currentTime = Math.max(range.start, range.end - 3);
//             }
//           } catch {
//             // ignore
//           }
//         }
//         video.play().catch(() => { });
//       }
//     }, 1500);
//     return () => window.clearInterval(interval);
//   }, [channel, streamError]);

//   useEffect(() => {
//     const shakaPlayer = playerRef.current;
//     const video = videoRef.current;
//     if (!playerReady || !shakaPlayer || !video || !channel) return;
//     if (!channel.streamUrl) {
//       setBufferingDebounced(false, 0);
//       setStreamError({
//         title: 'Channel is offline',
//         message: 'This channel has no stream source set.',
//       });
//       return;
//     }
//     let cancelled = false;
//     setStreamError(null);
//     setBufferingDebounced(true, 300);
//     setQualities([]);
//     setCurrentResolution('');
//     setAudioTracks([]);
//     setAutoQuality(true);
//     setActiveMenu('none');
//     setAutoplayMutedHint(false);
//     lastTimeProgressAtRef.current = Date.now();
//     stuckNudgeCountRef.current = 0;
//     hlsMediaRecoveryCountRef.current = 0;

//     const activeChannel: Channel = channel;
//     const clearKeys = mergeChannelClearKeys(activeChannel);
//     const hasClearKey = Object.keys(clearKeys).length > 0;
//     const targetEngine = choosePlaybackEngine(activeChannel, hasClearKey);

//     const tearDownActiveEngines = async () => {
//       if (hlsRef.current) {
//         try {
//           hlsRef.current.destroy();
//         } catch {
//           // ignore
//         }
//         hlsRef.current = null;
//       }
//       if (shakaAttachedRef.current) {
//         try {
//           await shakaPlayer.unload();
//         } catch {
//           // ignore
//         }
//       }
//     };

//     const attemptAutoplay = async () => {
//       if (cancelled || userPausedRef.current) return;
//       video.volume = volume;
//       try {
//         video.muted = false;
//         await video.play();
//         setAutoplayMutedHint(false);
//       } catch {
//         try {
//           video.muted = true;
//           await video.play();
//           setIsMuted(true);
//           setAutoplayMutedHint(true);
//         } catch {
//           // ignore
//         }
//       }
//     };

//     const triedModes = new Set<StreamProxyMode>();

//     const getNextProxyMode = (currentMode: StreamProxyMode): StreamProxyMode | null => {
//       if (currentMode === 'direct') {
//         if (!triedModes.has('relay')) return 'relay';
//         if (!triedModes.has('corsproxy')) return 'corsproxy';
//         return null;
//       }
//       if (currentMode === 'relay') {
//         if (canPlayDirectWithQueryToken(activeChannel) && !triedModes.has('direct')) return 'direct';
//         if (!triedModes.has('corsproxy')) return 'corsproxy';
//         return null;
//       }
//       return null;
//     };

//     const handleLoadFailure = async (
//       proxyMode: StreamProxyMode,
//       httpStatus?: number,
//       shakaCode?: number
//     ) => {
//       if (cancelled) return;
//       const nextProxy = getNextProxyMode(proxyMode);
//       if (nextProxy) {
//         const useQueryCookie = nextProxy === 'direct' && canPlayDirectWithQueryToken(activeChannel);
//         await loadWithEngine(useQueryCookie, nextProxy);
//         return;
//       }
//       if (autoAttemptsRef.current < 3) {
//         autoAttemptsRef.current += 1;
//         const attempt = autoAttemptsRef.current;
//         setIsReconnecting(true);
//         if (channel.cookie && (httpStatus === 403 || httpStatus === 401 || attempt === 2)) {
//           await onRefreshTokensRef.current().catch(() => { });
//         }
//         if (!cancelled) {
//           window.setTimeout(() => {
//             if (!cancelled) setRetryCount((c) => c + 1);
//           }, attempt * 500);
//         }
//         return;
//       }
//       setBufferingDebounced(false, 0);
//       setIsReconnecting(false);
//       setStreamError({
//         code: shakaCode,
//         httpStatus,
//         title: 'Channel not reachable',
//         message: 'The live feed could not be reached right now.',
//       });
//     };

//     const loadWithEngine = async (appendCookieQuery: boolean, proxyMode: StreamProxyMode) => {
//       triedModes.add(proxyMode);
//       await tearDownActiveEngines();
//       if (cancelled) return;
//       const rawTarget = channel.proxyBase ? channel.innerUrl : channel.streamUrl;
//       const resolvedTarget =
//         proxyMode === 'direct'
//           ? rewriteUriForProxyMode(rawTarget, activeChannel, 'direct', appendCookieQuery, activeSourceId)
//           : rawTarget;

//       if (targetEngine === 'hls') {
//         activeEngineRef.current = 'hls';
//         const BaseLoader = Hls.DefaultConfig.loader;
//         class ProxyAwareHlsLoader extends BaseLoader {
//           load(
//             context: Parameters<InstanceType<typeof BaseLoader>['load']>[0],
//             config: Parameters<InstanceType<typeof BaseLoader>['load']>[1],
//             callbacks: Parameters<InstanceType<typeof BaseLoader>['load']>[2]
//           ) {
//             const rewrittenUrl = rewriteUriForProxyMode(
//               context.url,
//               activeChannel,
//               proxyMode,
//               appendCookieQuery,
//               activeSourceId
//             );
//             super.load({ ...context, url: rewrittenUrl }, config, callbacks);
//           }
//         }

//         const hls = new Hls({
//           lowLatencyMode: true,
//           liveSyncDurationCount: 3,
//           liveMaxLatencyDurationCount: 8,
//           maxBufferLength: 12,
//           maxMaxBufferLength: 24,
//           backBufferLength: 10,
//           maxBufferHole: 0.5,
//           highBufferWatchdogPeriod: 2,
//           nudgeMaxRetry: 10,
//           manifestLoadingMaxRetry: 4,
//           manifestLoadingRetryDelay: 800,
//           levelLoadingMaxRetry: 4,
//           levelLoadingRetryDelay: 800,
//           fragLoadingMaxRetry: 6,
//           fragLoadingRetryDelay: 800,
//           enableWorker: true,
//           startFragPrefetch: true,
//           loader: ProxyAwareHlsLoader as unknown as typeof Hls.DefaultConfig.loader,
//         });

//         hlsRef.current = hls;

//         hls.on(Hls.Events.MANIFEST_PARSED, () => {
//           if (cancelled || hlsRef.current !== hls) return;
//           autoAttemptsRef.current = 0;
//           lastTimeProgressAtRef.current = Date.now();
//           refreshTracksInfo();
//           setBufferingDebounced(false, 0);
//           setIsReconnecting(false);
//           attemptAutoplay();
//         });

//         hls.on(Hls.Events.LEVEL_SWITCHED, () => {
//           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
//         });

//         hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
//           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
//         });

//         hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, () => {
//           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
//         });

//         hls.on(Hls.Events.ERROR, (_evt, data) => {
//           if (cancelled || hlsRef.current !== hls) return;
//           if (!data.fatal) {
//             if (
//               data.details === Hls.ErrorDetails.BUFFER_ADD_CODEC_ERROR &&
//               hlsMediaRecoveryCountRef.current < 2
//             ) {
//               hlsMediaRecoveryCountRef.current += 1;
//               hls.swapAudioCodec();
//               hls.recoverMediaError();
//             }
//             return;
//           }
//           if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
//             if (hlsMediaRecoveryCountRef.current < 2) {
//               hlsMediaRecoveryCountRef.current += 1;
//               if (hlsMediaRecoveryCountRef.current === 2) {
//                 hls.swapAudioCodec();
//               }
//               hls.recoverMediaError();
//               return;
//             }
//           }
//           if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
//             hls.startLoad();
//           }
//           const httpStatus = data.response?.code ? Number(data.response.code) : undefined;
//           handleLoadFailure(proxyMode, httpStatus).catch(() => { });
//         });

//         hls.attachMedia(video);
//         hls.loadSource(rawTarget);
//         return;
//       }

//       if (targetEngine === 'shaka') {
//         activeEngineRef.current = 'shaka';
//         let caps: BrowserMediaCapabilities | null = capabilitiesRef.current;
//         try {
//           caps = await detectBrowserCapabilities();
//           capabilitiesRef.current = caps;
//           if (cancelled) return;
//           if (!shakaAttachedRef.current) {
//             await shakaPlayer.attach(video);
//             shakaAttachedRef.current = true;
//           }
//           if (cancelled) return;
//           await shakaPlayer.unload();
//           if (cancelled) return;
//           shakaPlayer.resetConfiguration();
//           const netEngine = shakaPlayer.getNetworkingEngine();
//           if (netEngine) {
//             netEngine.clearAllRequestFilters();
//             netEngine.clearAllResponseFilters();
//             netEngine.registerRequestFilter((type, request) => {
//               const reqType = shaka.net.NetworkingEngine.RequestType;
//               if (
//                 type !== reqType.MANIFEST &&
//                 type !== reqType.SEGMENT &&
//                 type !== reqType.KEY
//               ) {
//                 return;
//               }
//               request.uris = request.uris.map((uri) =>
//                 rewriteUriForProxyMode(uri, channel, proxyMode, appendCookieQuery, activeSourceId)
//               );
//             });
//             netEngine.registerResponseFilter((type, response) => {
//               if (type !== shaka.net.NetworkingEngine.RequestType.MANIFEST) return;
//               const finalUrl = response.headers['x-final-url'] || response.headers['X-Final-Url'];
//               if (finalUrl) {
//                 response.uri = finalUrl;
//               } else if (channel.manifestType === 'mpd' && channel.innerUrl) {
//                 response.uri = channel.innerUrl;
//               }
//             });
//           }
//           const retryParameters: shaka.extern.RetryParameters = {
//             maxAttempts: 4,
//             baseDelay: 400,
//             backoffFactor: 1.5,
//             fuzzFactor: 0.3,
//             timeout: 16000,
//             stallTimeout: 10000,
//             connectionTimeout: 10000,
//           };
//           const preferredVideoCodecs =
//             !caps.hevcSupported || forceAvcOnlyRef.current ? ['avc1'] : [];
//           const preferredAudioCodecs =
//             caps.ac3Supported || caps.eac3Supported ? [] : ['mp4a.40.2', 'mp4a.40.5'];
//           shakaPlayer.configure({
//             drm: {
//               clearKeys,
//             },
//             preferredAudioLanguage: 'hi',
//             preferredVideoCodecs,
//             preferredAudioCodecs,
//             abr: {
//               enabled: true,
//               defaultBandwidthEstimate: 2_600_000,
//             },
//             streaming: {
//               bufferingGoal: 15,
//               rebufferingGoal: 1.5,
//               segmentPrefetchLimit: 2,
//               stallEnabled: true,
//               stallThreshold: 2.0,
//               gapDetectionThreshold: 0.3,
//               gapJumpTimerTime: 0.3,
//               allowMediaSourceRecoveries: true,
//               ignoreTextStreamFailures: true,
//               alwaysStreamText: false,
//               retryParameters,
//             },
//             manifest: {
//               dash: {
//                 ignoreMinBufferTime: true,
//                 autoCorrectDrift: true,
//               },
//               hls: {
//                 ignoreTextStreamFailures: true,
//               },
//               retryParameters,
//             },
//           });
//           await shakaPlayer.load(resolvedTarget);
//           if (cancelled) return;
//           autoAttemptsRef.current = 0;
//           lastTimeProgressAtRef.current = Date.now();
//           refreshTracksInfo();
//           setBufferingDebounced(false, 0);
//           setIsReconnecting(false);
//           await attemptAutoplay();
//         } catch (err: unknown) {
//           if (cancelled) return;
//           const shakaErr = err as { code?: number; data?: unknown[] };
//           const httpStatus =
//             shakaErr?.code === 1001 && Array.isArray(shakaErr.data)
//               ? Number(shakaErr.data[1])
//               : undefined;
//           await handleLoadFailure(proxyMode, httpStatus, shakaErr?.code);
//         }
//         return;
//       }

//       activeEngineRef.current = 'native';
//       video.src = rewriteUriForProxyMode(
//         rawTarget,
//         channel,
//         proxyMode,
//         appendCookieQuery,
//         activeSourceId
//       );
//       autoAttemptsRef.current = 0;
//       lastTimeProgressAtRef.current = Date.now();
//       setBufferingDebounced(false, 0);
//       setIsReconnecting(false);
//       await attemptAutoplay();
//     };

//     const initialProxyMode = getInitialProxyMode(channel);
//     const initialAppendCookie =
//       initialProxyMode === 'direct' && canPlayDirectWithQueryToken(channel);
//     loadWithEngine(initialAppendCookie, initialProxyMode).catch(() => { });

//     return () => {
//       cancelled = true;
//       if (hlsRef.current) {
//         try {
//           hlsRef.current.destroy();
//         } catch {
//           // ignore
//         }
//         hlsRef.current = null;
//       }
//     };
//   }, [
//     playerReady,
//     channel?.id,
//     channel?.streamUrl,
//     retryCount,
//     refreshTracksInfo,
//     setBufferingDebounced,
//     activeSourceId,
//   ]);

//   useEffect(() => {
//     const unlockOrientation = () => {
//       try {
//         const orientation = (
//           screen as Screen & { orientation?: { unlock?: () => void } }
//         ).orientation;
//         orientation?.unlock?.();
//       } catch {
//         // ignore
//       }
//     };

//     const onFs = () => {
//       const doc = document as Document & {
//         webkitFullscreenElement?: Element;
//         msFullscreenElement?: Element;
//       };
//       const isFs = Boolean(
//         document.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement
//       );
//       setIsFullscreen(isFs);
//       if (!isFs) {
//         unlockOrientation();
//       }
//     };
//     document.addEventListener('fullscreenchange', onFs);
//     document.addEventListener('webkitfullscreenchange', onFs);
//     document.addEventListener('MSFullscreenChange', onFs);
//     return () => {
//       document.removeEventListener('fullscreenchange', onFs);
//       document.removeEventListener('webkitfullscreenchange', onFs);
//       document.removeEventListener('MSFullscreenChange', onFs);
//       unlockOrientation();
//     };
//   }, []);

//   const togglePlay = useCallback(() => {
//     const video = videoRef.current;
//     if (!video) return;
//     if (video.paused) {
//       userPausedRef.current = false;
//       video.play().catch(() => { });
//     } else {
//       userPausedRef.current = true;
//       video.pause();
//     }
//     scheduleHideControls();
//   }, [scheduleHideControls]);

//   const toggleMute = useCallback(() => {
//     const video = videoRef.current;
//     if (!video) return;
//     video.muted = !video.muted;
//     if (!video.muted && video.volume === 0) {
//       video.volume = 0.85;
//     }
//     setAutoplayMutedHint(false);
//     scheduleHideControls();
//   }, [scheduleHideControls]);

//   const toggleFullscreen = useCallback(async () => {
//     const el = containerRef.current as
//       | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
//       | null;
//     const video = videoRef.current as
//       | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
//       | null;
//     if (!el && !video) return;

//     const doc = document as Document & {
//       webkitFullscreenElement?: Element;
//       msFullscreenElement?: Element;
//       webkitExitFullscreen?: () => Promise<void> | void;
//     };
//     const orientation = (
//       screen as Screen & {
//         orientation?: {
//           lock?: (orientation: 'landscape' | 'landscape-primary') => Promise<void>;
//           unlock?: () => void;
//         };
//       }
//     ).orientation;

//     const currentlyFs = Boolean(
//       document.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement
//     );

//     try {
//       if (!currentlyFs) {
//         let entered = false;
//         if (el?.requestFullscreen) {
//           await el.requestFullscreen();
//           entered = true;
//         } else if (el?.webkitRequestFullscreen) {
//           await el.webkitRequestFullscreen();
//           entered = true;
//         } else if (video?.webkitEnterFullscreen) {
//           video.webkitEnterFullscreen();
//           entered = true;
//         }

//         if (entered && orientation?.lock) {
//           try {
//             await orientation.lock('landscape');
//           } catch {
//             // ignore
//           }
//         }
//       } else {
//         if (document.exitFullscreen) {
//           await document.exitFullscreen();
//         } else if (doc.webkitExitFullscreen) {
//           await doc.webkitExitFullscreen();
//         }
//         try {
//           orientation?.unlock?.();
//         } catch {
//           // ignore
//         }
//       }
//     } catch {
//       // ignore
//     }
//     scheduleHideControls();
//   }, [scheduleHideControls]);

//   const handleVideoSurfaceClick = useCallback(
//     (e: React.MouseEvent<HTMLVideoElement>) => {
//       const isTouchDevice =
//         (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) ||
//         window.innerWidth < 768;
//       if (isTouchDevice) {
//         if (showControls || activeMenu !== 'none') {
//           setActiveMenu('none');
//           setShowControls(false);
//         } else {
//           scheduleHideControls();
//         }
//       } else {
//         e.preventDefault();
//         togglePlay();
//       }
//     },
//     [showControls, activeMenu, scheduleHideControls, togglePlay]
//   );

//   useEffect(() => {
//     const onKeyDown = (e: KeyboardEvent) => {
//       if (e.defaultPrevented) return;
//       const tag = (document.activeElement?.tagName || '').toLowerCase();
//       if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
//       if (e.key === 'z' || e.key === 'Z') {
//         e.preventDefault();
//         cycleFitMode();
//       }
//     };
//     const onRemotePlayPause = () => togglePlay();
//     const onRemoteMute = () => toggleMute();
//     const onRemoteFullscreen = () => toggleFullscreen();
//     const onWakeOsd = () => scheduleHideControls();
//     const onRemoteBack = (e: Event) => {
//       if (guideDrawerOpen) {
//         e.preventDefault();
//         setGuideDrawerOpen(false);
//         return;
//       }
//       if (activeMenu !== 'none') {
//         e.preventDefault();
//         setActiveMenu('none');
//         return;
//       }
//       if (document.fullscreenElement && document.exitFullscreen) {
//         e.preventDefault();
//         document.exitFullscreen().catch(() => { });
//       }
//     };

//     window.addEventListener('keydown', onKeyDown);
//     window.addEventListener('snv-tv-playpause', onRemotePlayPause);
//     window.addEventListener('snv-tv-mute', onRemoteMute);
//     window.addEventListener('snv-tv-fullscreen', onRemoteFullscreen);
//     window.addEventListener('snv-tv-wake-osd', onWakeOsd);
//     window.addEventListener('snv-tv-back', onRemoteBack);
//     return () => {
//       window.removeEventListener('keydown', onKeyDown);
//       window.removeEventListener('snv-tv-playpause', onRemotePlayPause);
//       window.removeEventListener('snv-tv-mute', onRemoteMute);
//       window.removeEventListener('snv-tv-fullscreen', onRemoteFullscreen);
//       window.removeEventListener('snv-tv-wake-osd', onWakeOsd);
//       window.removeEventListener('snv-tv-back', onRemoteBack);
//     };
//   }, [togglePlay, toggleMute, toggleFullscreen, cycleFitMode, scheduleHideControls, guideDrawerOpen, activeMenu]);

//   const setVolumeValue = useCallback((val: number) => {
//     const video = videoRef.current;
//     if (!video) return;
//     const clamped = Math.max(0, Math.min(1, val));
//     video.volume = clamped;
//     video.muted = clamped === 0;
//     setVolume(clamped);
//     setIsMuted(clamped === 0);
//     setAutoplayMutedHint(false);
//   }, []);

//   const handleVolumeSlider = (val: number) => {
//     setVolumeValue(val);
//     scheduleHideControls();
//   };

//   /* ---------------------------------------------------------------- */
//   /* Swipe gestures: left half = brightness, right half = volume        */
//   /* ---------------------------------------------------------------- */

//   const flashGesture = useCallback(() => {
//     if (gestureHideTimerRef.current) window.clearTimeout(gestureHideTimerRef.current);
//     gestureHideTimerRef.current = window.setTimeout(() => {
//       setVolumeGesture(null);
//       setBrightnessGesture(null);
//     }, 900);
//   }, []);

//   const onTouchStart = useCallback(
//     (e: React.TouchEvent) => {
//       if (e.touches.length !== 1 || guideDrawerOpen || streamError) return;
//       const rect = containerRef.current?.getBoundingClientRect();
//       if (!rect) return;
//       const touch = e.touches[0];
//       const relX = (touch.clientX - rect.left) / rect.width;
//       /* Middle 30% is left free for tap to show controls */
//       const kind: 'volume' | 'brightness' | null =
//         relX < 0.35 ? 'brightness' : relX > 0.65 ? 'volume' : null;
//       if (!kind) return;
//       gestureRef.current = {
//         kind,
//         startY: touch.clientY,
//         startValue: kind === 'volume' ? (isMuted ? 0 : volume) : brightness,
//         active: false,
//       };
//     },
//     [brightness, guideDrawerOpen, isMuted, streamError, volume]
//   );

//   const onTouchMove = useCallback(
//     (e: React.TouchEvent) => {
//       const g = gestureRef.current;
//       if (!g.kind || e.touches.length !== 1) return;
//       const rect = containerRef.current?.getBoundingClientRect();
//       if (!rect) return;
//       const dy = g.startY - e.touches[0].clientY;
//       /* Ignore the first 12px so a normal tap never changes anything */
//       if (!g.active && Math.abs(dy) < 12) return;
//       g.active = true;
//       /* A full swipe over 65% of the player height covers the whole range */
//       const delta = dy / (rect.height * 0.65);
//       if (g.kind === 'volume') {
//         const next = Math.max(0, Math.min(1, g.startValue + delta));
//         setVolumeValue(next);
//         setVolumeGesture(next);
//         setBrightnessGesture(null);
//       } else {
//         const next = Math.max(0.25, Math.min(1, g.startValue + delta));
//         setBrightness(next);
//         setBrightnessGesture(next);
//         setVolumeGesture(null);
//       }
//     },
//     [setVolumeValue]
//   );

//   const onTouchEnd = useCallback(() => {
//     const wasActive = gestureRef.current.active;
//     gestureRef.current = { kind: null, startY: 0, startValue: 0, active: false };
//     if (wasActive) flashGesture();
//   }, [flashGesture]);

//   /* Desktop: wheel over the right half changes volume */
//   const onWheel = useCallback(
//     (e: React.WheelEvent) => {
//       if (window.matchMedia('(pointer: coarse)').matches) return;
//       const rect = containerRef.current?.getBoundingClientRect();
//       if (!rect) return;
//       if ((e.clientX - rect.left) / rect.width < 0.6) return;
//       e.preventDefault();
//       const next = Math.max(0, Math.min(1, (isMuted ? 0 : volume) - e.deltaY / 1400));
//       setVolumeValue(next);
//       setVolumeGesture(next);
//       flashGesture();
//     },
//     [flashGesture, isMuted, setVolumeValue, volume]
//   );

//   const togglePiP = async () => {
//     const video = videoRef.current;
//     if (!video || !document.pictureInPictureEnabled) return;
//     try {
//       if (document.pictureInPictureElement) {
//         await document.exitPictureInPicture();
//       } else {
//         await video.requestPictureInPicture();
//       }
//     } catch {
//       // ignore
//     }
//   };

//   const jumpToLive = () => {
//     const video = videoRef.current;
//     if (!video) return;
//     userPausedRef.current = false;
//     if (activeEngineRef.current === 'hls' && hlsRef.current) {
//       const syncPos = hlsRef.current.liveSyncPosition;
//       if (typeof syncPos === 'number' && Number.isFinite(syncPos)) {
//         video.currentTime = syncPos;
//       } else if (video.seekable.length > 0) {
//         video.currentTime = Math.max(0, video.seekable.end(video.seekable.length - 1) - 2);
//       }
//       video.play().catch(() => { });
//       scheduleHideControls();
//       return;
//     }
//     const player = playerRef.current;
//     if (!player) return;
//     const range = player.seekRange();
//     if (range.end > 0) {
//       video.currentTime = Math.max(range.start, range.end - 2);
//       video.play().catch(() => { });
//     }
//     scheduleHideControls();
//   };

//   const selectQuality = (trackId: number | 'auto') => {
//     if (activeEngineRef.current === 'hls' && hlsRef.current) {
//       const hls = hlsRef.current;
//       if (trackId === 'auto') {
//         hls.currentLevel = -1;
//         setAutoQuality(true);
//       } else {
//         hls.currentLevel = trackId;
//         const lvl = hls.levels[trackId];
//         setAutoQuality(false);
//         if (lvl?.height) {
//           setCurrentResolution(`${lvl.height}p`);
//         }
//       }
//       scheduleHideControls();
//       return;
//     }
//     const player = playerRef.current;
//     if (!player) return;
//     if (trackId === 'auto') {
//       player.configure({ abr: { enabled: true } });
//       setAutoQuality(true);
//     } else {
//       player.configure({ abr: { enabled: false } });
//       const track = player.getVariantTracks().find((t) => t.id === trackId);
//       if (track) {
//         player.selectVariantTrack(track, true);
//         setAutoQuality(false);
//         setCurrentResolution(`${track.height}p`);
//       }
//     }
//     scheduleHideControls();
//   };

//   const selectAudioLanguage = (lang: string) => {
//     if (activeEngineRef.current === 'hls' && hlsRef.current) {
//       const hls = hlsRef.current;
//       const idx = hls.audioTracks.findIndex(
//         (t) => (t.lang || t.name || '').toLowerCase() === lang.toLowerCase()
//       );
//       if (idx >= 0) {
//         hls.audioTrack = idx;
//         setActiveAudioLang(lang);
//       }
//       scheduleHideControls();
//       return;
//     }
//     const player = playerRef.current;
//     if (!player) return;
//     player.selectAudioLanguage(lang);
//     setActiveAudioLang(lang);
//     scheduleHideControls();
//   };

//   const handleRefreshAndRetry = async () => {
//     setRefreshingTokens(true);
//     autoAttemptsRef.current = 0;
//     try {
//       await onRefreshTokens();
//       setRetryCount((c) => c + 1);
//     } finally {
//       setRefreshingTokens(false);
//     }
//   };

//   const drawerChannels = useMemo(() => {
//     const q = drawerFilter.trim().toLowerCase();
//     let list: Channel[];
//     if (q) {
//       list = allChannels.filter(
//         (ch) =>
//           ch.name.toLowerCase().includes(q) ||
//           String(ch.channelNumber ?? ch.channelNo).includes(q) ||
//           ch.id === q ||
//           allEpgSummary[ch.id]?.now?.title.toLowerCase().includes(q)
//       );
//     } else if (activeCategory.type === 'all') {
//       list = allChannels;
//     } else if (activeCategory.type === 'favorites') {
//       list = allChannels.filter((c) => favorites.has(c.id));
//     } else if (activeCategory.type === 'recent') {
//       list = recentIds
//         .map((id) => allChannels.find((c) => c.id === id))
//         .filter((c): c is Channel => Boolean(c));
//     } else if (activeCategory.type === 'language') {
//       list = allChannels.filter((c) => c.language === activeCategory.value);
//     } else {
//       list = allChannels.filter((c) => c.genre === activeCategory.value);
//     }
//     return list.slice(0, 80);
//   }, [allChannels, allEpgSummary, activeCategory, favorites, recentIds, drawerFilter]);

//   const nowProg = epgSummary?.now || null;
//   const progressPct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
//   const osdVisible =
//     showControls || !isPlaying || Boolean(streamError) || guideDrawerOpen || activeMenu !== 'none';
//   const activeAudioLabel =
//     audioTracks.find((a) => a.code === activeAudioLang)?.label ||
//     (activeAudioLang ? formatAudioLabel(activeAudioLang) : 'Audio');

//   const FOCUS_RING =
//     'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/85';

//   /* One icon button, used for every round control */
//   const iconBtn = (active = false) =>
//     `flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 ${FOCUS_RING} ${active ? 'bg-white text-[#1D2025]' : 'text-white/85 hover:bg-white/[0.14] hover:text-white'
//     }`;

//   const objectFitClass =
//     fitMode === 'cover' ? 'object-cover' : fitMode === 'fill' ? 'object-fill' : 'object-contain';

//   const menuRow = (selected: boolean) =>
//     `flex h-10 w-full items-center justify-between gap-3 rounded-xl px-3 text-[13.5px] transition-colors duration-150 ${FOCUS_RING} ${selected
//       ? 'bg-white font-semibold text-[#1D2025]'
//       : 'font-medium text-white/85 hover:bg-white/[0.09] hover:text-white'
//     }`;

//   return (
//     <div
//       ref={containerRef}
//       data-nav-zone="player"
//       data-player-surface="true"
//       data-nav-focusable="true"
//       tabIndex={0}
//       onMouseMove={scheduleHideControls}
//       onMouseLeave={() => {
//         if (isPlaying && activeMenu === 'none' && !guideDrawerOpen) {
//           setShowControls(false);
//         }
//       }}
//       onTouchStart={onTouchStart}
//       onTouchMove={onTouchMove}
//       onTouchEnd={onTouchEnd}
//       onTouchCancel={onTouchEnd}
//       onWheel={onWheel}
//       className={`relative w-full select-none overflow-hidden bg-black ${isFullscreen
//           ? 'fixed inset-0 z-50 h-[100dvh] w-[100vw] rounded-none'
//           : theaterMode
//             ? 'aspect-video max-h-[72dvh] border-y border-white/[0.10] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] lg:rounded-2xl lg:border'
//             : 'aspect-video max-h-[58dvh] border-y border-white/[0.10] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] lg:rounded-2xl lg:border'
//         }`}
//     >
//       <PlayerStyles />

//       <video
//         ref={videoRef}
//         playsInline
//         crossOrigin="anonymous"
//         onClick={handleVideoSurfaceClick}
//         style={{ objectFit: fitMode, objectPosition: 'center', filter: `brightness(${brightness})` }}
//         className={`absolute inset-0 h-full w-full max-h-none max-w-none cursor-pointer bg-black ${objectFitClass}`}
//       />

//       {/* Empty state */}
//       {!channel && (
//         <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#121214] p-4 text-center">
//           <div className="vp-glass mb-3 flex h-12 w-12 items-center justify-center rounded-2xl">
//             <Icon.Tv className="h-6 w-6 text-white/70" />
//           </div>
//           <p className="text-[14px] font-medium text-white/85">Pick a channel to start watching</p>
//         </div>
//       )}

//       {/* Screen fit toast */}
//       {fitToast && (
//         <div className="pointer-events-none absolute left-1/2 top-14 z-30 -translate-x-1/2">
//           <div className="vp-glass rounded-full px-3.5 py-1.5 text-[12px] font-semibold text-white">
//             {fitToast}
//           </div>
//         </div>
//       )}

//       {/* Volume gesture */}
//       {volumeGesture !== null && (
//         <div className="pointer-events-none absolute right-5 top-1/2 z-30 -translate-y-1/2">
//           <div className="vp-glass flex w-[46px] flex-col items-center gap-2 rounded-full px-2 py-3">
//             <VolumeIcon v={volumeGesture} muted={volumeGesture === 0} className="h-[18px] w-[18px] text-white" />
//             <span className="relative h-24 w-[5px] overflow-hidden rounded-full bg-white/20">
//               <span
//                 className="absolute bottom-0 left-0 w-full rounded-full bg-white"
//                 style={{ height: `${volumeGesture * 100}%` }}
//               />
//             </span>
//             <span className="text-[11px] font-semibold tabular-nums text-white">
//               {Math.round(volumeGesture * 100)}
//             </span>
//           </div>
//         </div>
//       )}

//       {/* Brightness gesture */}
//       {brightnessGesture !== null && (
//         <div className="pointer-events-none absolute left-5 top-1/2 z-30 -translate-y-1/2">
//           <div className="vp-glass flex w-[46px] flex-col items-center gap-2 rounded-full px-2 py-3">
//             <Icon.Brightness className="h-[18px] w-[18px] text-white" />
//             <span className="relative h-24 w-[5px] overflow-hidden rounded-full bg-white/20">
//               <span
//                 className="absolute bottom-0 left-0 w-full rounded-full bg-white"
//                 style={{ height: `${((brightnessGesture - 0.25) / 0.75) * 100}%` }}
//               />
//             </span>
//             <span className="text-[11px] font-semibold tabular-nums text-white">
//               {Math.round(brightnessGesture * 100)}
//             </span>
//           </div>
//         </div>
//       )}

//       {/* Tuning pill */}
//       {channel && (isBuffering || isReconnecting) && !streamError && (
//         <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
//           <div className="vp-glass flex items-center gap-2.5 rounded-full px-4 py-2">
//             <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/25 border-t-white" />
//             <span className="text-[13px] font-medium text-white">
//               {isReconnecting ? 'Reconnecting' : `Tuning ${channel.name}`}
//             </span>
//           </div>
//         </div>
//       )}

//       {/* Unmute hint */}
//       {autoplayMutedHint && isPlaying && !streamError && (
//         <button
//           type="button"
//           onClick={toggleMute}
//           className={`absolute right-3 top-14 z-20 flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-[#1D2025] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.8)] sm:right-5 sm:top-16 ${FOCUS_RING}`}
//         >
//           <Icon.VolumeMute className="h-4 w-4" />
//           Tap for sound
//         </button>
//       )}

//       {/* Error card */}
//       {channel && streamError && (
//         <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4">
//           <div className="vp-sheet w-full max-w-[330px] rounded-2xl border border-white/[0.12] p-5 text-center shadow-[0_24px_64px_-28px_rgba(0,0,0,0.95)]">
//             <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-white">
//               {streamError.title}
//             </h3>
//             <p className="mt-1.5 text-[13px] leading-relaxed text-white/55">{streamError.message}</p>

//             <div className="mt-4 flex items-center justify-center gap-2">
//               <button
//                 type="button"
//                 onClick={() => {
//                   autoAttemptsRef.current = 0;
//                   if (channel.cookie) {
//                     handleRefreshAndRetry();
//                   } else {
//                     setRetryCount((c) => c + 1);
//                   }
//                 }}
//                 disabled={refreshingTokens}
//                 className={`inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-[#1D2025] transition-opacity hover:opacity-90 disabled:opacity-60 ${FOCUS_RING}`}
//               >
//                 <Icon.Refresh className={`h-3.5 w-3.5 ${refreshingTokens ? 'animate-spin' : ''}`} />
//                 {refreshingTokens ? 'Retrying' : 'Try again'}
//               </button>

//               <button
//                 type="button"
//                 onClick={onNextChannel}
//                 className={`inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-4 text-[13px] font-medium text-white transition-colors hover:bg-white/[0.12] ${FOCUS_RING}`}
//               >
//                 Next channel
//                 <Icon.NextChannel className="h-3.5 w-3.5" />
//               </button>
//             </div>

//             {onSelectSource && sources && sources.length > 1 && (
//               <div className="mt-4 border-t border-white/[0.08] pt-3">
//                 <p className="mb-2 text-[12px] text-white/42">Try another server</p>
//                 <div className="flex flex-wrap items-center justify-center gap-1.5">
//                   {sources
//                     .filter((s) => s.id !== activeSourceId && s.ok)
//                     .map((s) => (
//                       <button
//                         key={s.id}
//                         type="button"
//                         onClick={() => onSelectSource(s.id as PlaylistSourceId)}
//                         className={`inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-3 text-[12px] font-medium text-white/85 transition-colors hover:bg-white hover:text-[#1D2025] ${FOCUS_RING}`}
//                       >
//                         <span className="h-[6px] w-[6px] rounded-full" style={{ background: OK }} />
//                         {s.label}
//                       </button>
//                     ))}
//                 </div>
//               </div>
//             )}
//           </div>
//         </div>
//       )}

//       {/* ===================================================================== */}
//       {/* ON SCREEN CONTROLS                                                     */}
//       {/* ===================================================================== */}
//       {channel && !streamError && (
//         <div
//           data-nav-hidden={!osdVisible ? 'true' : undefined}
//           className={`absolute inset-0 z-10 flex flex-col justify-between transition-opacity duration-200 ${osdVisible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
//             }`}
//         >
//           <span
//             aria-hidden="true"
//             className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 to-transparent"
//           />
//           <span
//             aria-hidden="true"
//             className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 to-transparent"
//           />

//           {/* TOP BAR */}
//           <div className="relative z-10 flex items-start justify-between gap-2 p-3 sm:p-4">
//             {/* Channel identity */}
//             <div className="vp-glass flex min-w-0 items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-3.5">
//               <ChannelLogo src={channel.logo} name={channel.name} size="xs" />
//               <div className="min-w-0">
//                 <p className="truncate text-[13px] font-semibold leading-tight text-white">
//                   {channel.name}
//                 </p>
//                 <p className="truncate text-[11px] tabular-nums leading-tight text-white/55">
//                   CH {channel.channelNumber ?? channel.channelNo}
//                   {currentResolution ? ` · ${currentResolution}` : ''}
//                 </p>
//               </div>
//             </div>

//             {/* Right icons */}
//             <div className="vp-glass flex shrink-0 items-center gap-0.5 rounded-full p-1">
//               <button
//                 type="button"
//                 onClick={() => onToggleFavorite(channel.id)}
//                 aria-pressed={isFavorite}
//                 aria-label={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
//                 title={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
//                 className={iconBtn()}
//                 style={isFavorite ? { color: FAV } : undefined}
//               >
//                 <Icon.Star filled={isFavorite} className="h-[17px] w-[17px]" />
//               </button>

//               <button
//                 type="button"
//                 onClick={togglePiP}
//                 aria-label="Picture in picture"
//                 title="Picture in picture"
//                 className={`hidden sm:flex ${iconBtn()}`}
//               >
//                 <Icon.PiP className="h-[17px] w-[17px]" />
//               </button>

//               <button
//                 type="button"
//                 onClick={() => {
//                   setGuideDrawerOpen((v) => !v);
//                   setActiveMenu('none');
//                   scheduleHideControls();
//                 }}
//                 aria-label="Channels"
//                 title="Channels"
//                 className={iconBtn(guideDrawerOpen)}
//               >
//                 <Icon.Channels className="h-[17px] w-[17px]" />
//               </button>

//               <button
//                 type="button"
//                 onClick={() => {
//                   setActiveMenu((m) => (m === 'settings' ? 'none' : 'settings'));
//                   scheduleHideControls();
//                 }}
//                 aria-label="Player settings"
//                 aria-expanded={activeMenu === 'settings'}
//                 title="Settings"
//                 className={iconBtn(activeMenu === 'settings')}
//               >
//                 <Icon.Settings className="h-[17px] w-[17px]" />
//               </button>
//             </div>
//           </div>

//           {/* CENTRE TRANSPORT */}
//           <div className="pointer-events-none relative z-10 flex items-center justify-center gap-7 sm:gap-10">
//             <button
//               type="button"
//               onClick={() => {
//                 onPrevChannel();
//                 scheduleHideControls();
//               }}
//               aria-label="Previous channel"
//               title="Previous channel"
//               className={`vp-glass pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform active:scale-95 sm:h-12 sm:w-12 ${FOCUS_RING}`}
//             >
//               <Icon.PrevChannel className="h-5 w-5" />
//             </button>

//             <button
//               type="button"
//               onClick={togglePlay}
//               aria-label={isPlaying ? 'Pause' : 'Play'}
//               title={isPlaying ? 'Pause' : 'Play'}
//               className={`pointer-events-auto flex h-[66px] w-[66px] items-center justify-center rounded-full bg-white text-[#1D2025] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.9)] transition-transform active:scale-95 sm:h-[72px] sm:w-[72px] ${FOCUS_RING}`}
//             >
//               {isPlaying ? (
//                 <Icon.Pause className="h-7 w-7" />
//               ) : (
//                 <Icon.Play className="ml-1 h-7 w-7" />
//               )}
//             </button>

//             <button
//               type="button"
//               onClick={() => {
//                 onNextChannel();
//                 scheduleHideControls();
//               }}
//               aria-label="Next channel"
//               title="Next channel"
//               className={`vp-glass pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform active:scale-95 sm:h-12 sm:w-12 ${FOCUS_RING}`}
//             >
//               <Icon.NextChannel className="h-5 w-5" />
//             </button>
//           </div>

//           {/* BOTTOM BAR */}
//           <div className="relative z-10 p-3 sm:p-4">
//             <div className="mb-2 flex items-end justify-between gap-3">
//               <div className="min-w-0">
//                 <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-white sm:text-[17px]">
//                   {nowProg ? nowProg.title : `${channel.language} · ${channel.genre}`}
//                 </h2>
//                 {nowProg && (
//                   <p className="mt-0.5 truncate text-[12px] tabular-nums text-white/60">
//                     {formatTimeIST(nowProg.start)} to {formatTimeIST(nowProg.stop)}
//                   </p>
//                 )}
//               </div>

//               <div className="flex shrink-0 items-center gap-1.5">
//                 {/* Volume rail, larger screens */}
//                 <div className="vp-glass hidden items-center gap-2 rounded-full py-1 pl-2 pr-3 sm:flex">
//                   <button
//                     type="button"
//                     onClick={toggleMute}
//                     aria-label={isMuted ? 'Unmute' : 'Mute'}
//                     title={isMuted ? 'Unmute' : 'Mute'}
//                     className={iconBtn()}
//                   >
//                     <VolumeIcon v={volume} muted={isMuted} className="h-[17px] w-[17px]" />
//                   </button>
//                   <input
//                     type="range"
//                     min={0}
//                     max={1}
//                     step={0.05}
//                     value={isMuted ? 0 : volume}
//                     onChange={(e) => handleVolumeSlider(Number(e.target.value))}
//                     aria-label="Volume"
//                     className="tv-slider w-20 accent-white"
//                   />
//                 </div>

//                 {/* Mute only, phones */}
//                 <button
//                   type="button"
//                   onClick={toggleMute}
//                   aria-label={isMuted ? 'Unmute' : 'Mute'}
//                   title={isMuted ? 'Unmute' : 'Mute'}
//                   className={`vp-glass flex h-10 w-10 items-center justify-center rounded-full text-white sm:hidden ${FOCUS_RING}`}
//                 >
//                   <VolumeIcon v={volume} muted={isMuted} className="h-[17px] w-[17px]" />
//                 </button>

//                 <div className="vp-glass flex items-center gap-0.5 rounded-full p-1">
//                   <button
//                     type="button"
//                     onClick={onToggleTheater}
//                     aria-label={theaterMode ? 'Smaller player' : 'Bigger player'}
//                     title={theaterMode ? 'Smaller player' : 'Bigger player'}
//                     className={`hidden xl:flex ${iconBtn(theaterMode)}`}
//                   >
//                     <Icon.Theater className="h-[17px] w-[17px]" />
//                   </button>

//                   <button
//                     type="button"
//                     onClick={toggleFullscreen}
//                     aria-label={isFullscreen ? 'Leave full screen' : 'Full screen'}
//                     title={isFullscreen ? 'Leave full screen' : 'Full screen'}
//                     className={iconBtn()}
//                   >
//                     <Icon.Fullscreen active={isFullscreen} className="h-[17px] w-[17px]" />
//                   </button>
//                 </div>
//               </div>
//             </div>

//             {/* Progress */}
//             <div
//               className="h-[3px] w-full overflow-hidden rounded-full bg-white/20"
//               role="progressbar"
//               aria-label="Show progress"
//               aria-valuenow={Math.round(nowProg ? progressPct : 100)}
//               aria-valuemin={0}
//               aria-valuemax={100}
//             >
//               <div
//                 className="h-full rounded-full bg-white transition-[width] duration-1000 ease-linear"
//                 style={{ width: `${nowProg ? Math.max(2, progressPct) : 100}%` }}
//               />
//             </div>

//             <div className="mt-1.5 flex items-center justify-between text-[11.5px] tabular-nums text-white/55">
//               <button
//                 type="button"
//                 onClick={jumpToLive}
//                 className={`inline-flex items-center gap-1.5 rounded-full font-semibold text-white/90 transition-colors hover:text-white ${FOCUS_RING}`}
//               >
//                 <span className="h-[6px] w-[6px] rounded-full" style={{ background: OK }} />
//                 Live
//               </button>
//               {nowProg && <span>{formatRemaining(nowProg.stop, nowMs)} left</span>}
//             </div>
//           </div>

//           {/* SETTINGS SHEET */}
//           {activeMenu === 'settings' && (
//             <div
//               className="vp-fade absolute bottom-[86px] right-3 z-30 w-[260px] overflow-hidden rounded-2xl border border-white/[0.12] shadow-[0_24px_60px_-26px_rgba(0,0,0,0.95)] sm:right-4 sm:top-[62px] sm:bottom-auto"
//               style={{ maxHeight: 'min(360px, 62%)' }}
//             >
//               <div className="vp-sheet flex h-full flex-col">
//                 <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3 py-2.5">
//                   <p className="text-[14px] font-semibold text-white">Settings</p>
//                   <button
//                     type="button"
//                     onClick={() => setActiveMenu('none')}
//                     aria-label="Close settings"
//                     className={`flex h-8 w-8 items-center justify-center rounded-full text-white/55 hover:bg-white/[0.08] hover:text-white ${FOCUS_RING}`}
//                   >
//                     <Icon.Close className="h-4 w-4" />
//                   </button>
//                 </div>

//                 <div className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
//                   {/* Quality */}
//                   {qualities.length > 0 && (
//                     <section className="mb-2">
//                       <p className="flex items-center gap-1.5 px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40">
//                         <Icon.Quality className="h-3.5 w-3.5" />
//                         Quality
//                       </p>
//                       <button
//                         type="button"
//                         onClick={() => selectQuality('auto')}
//                         className={menuRow(autoQuality)}
//                       >
//                         <span>Auto</span>
//                         {autoQuality && <Icon.Check className="h-3.5 w-3.5" />}
//                       </button>
//                       {qualities.map((q) => {
//                         const selected = !autoQuality && q.active;
//                         return (
//                           <button
//                             key={q.id}
//                             type="button"
//                             onClick={() => selectQuality(q.id)}
//                             className={menuRow(selected)}
//                           >
//                             <span className="tabular-nums">{q.height}p</span>
//                             {selected ? (
//                               <Icon.Check className="h-3.5 w-3.5" />
//                             ) : (
//                               <span className="text-[11px] tabular-nums opacity-45">
//                                 {(q.bandwidth / 1_000_000).toFixed(1)}M
//                               </span>
//                             )}
//                           </button>
//                         );
//                       })}
//                     </section>
//                   )}

//                   {/* Audio */}
//                   {audioTracks.length > 1 && (
//                     <section className="mb-2">
//                       <p className="flex items-center gap-1.5 px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40">
//                         <Icon.AudioWave className="h-3.5 w-3.5" />
//                         Audio
//                       </p>
//                       {audioTracks.map((track) => {
//                         const selected = activeAudioLang === track.code;
//                         return (
//                           <button
//                             key={track.code}
//                             type="button"
//                             onClick={() => selectAudioLanguage(track.code)}
//                             className={menuRow(selected)}
//                           >
//                             <span className="truncate">{track.label}</span>
//                             {selected && <Icon.Check className="h-3.5 w-3.5 shrink-0" />}
//                           </button>
//                         );
//                       })}
//                     </section>
//                   )}

//                   {/* Screen */}
//                   <section className="mb-2">
//                     <p className="flex items-center gap-1.5 px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40">
//                       <Icon.AspectFit mode={fitMode} className="h-3.5 w-3.5" />
//                       Screen
//                     </p>
//                     {(['contain', 'cover', 'fill'] as VideoFitMode[]).map((mode) => {
//                       const selected = fitMode === mode;
//                       return (
//                         <button
//                           key={mode}
//                           type="button"
//                           onClick={() => selectFitMode(mode)}
//                           className={menuRow(selected)}
//                         >
//                           <span>{FIT_MODE_META[mode].label}</span>
//                           {selected && <Icon.Check className="h-3.5 w-3.5" />}
//                         </button>
//                       );
//                     })}
//                   </section>

//                   {/* Brightness */}
//                   <section className="mb-2 px-2">
//                     <p className="flex items-center justify-between pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40">
//                       <span className="flex items-center gap-1.5">
//                         <Icon.Brightness className="h-3.5 w-3.5" />
//                         Brightness
//                       </span>
//                       <span className="tabular-nums text-white/60">
//                         {Math.round(brightness * 100)}%
//                       </span>
//                     </p>
//                     <input
//                       type="range"
//                       min={0.25}
//                       max={1}
//                       step={0.05}
//                       value={brightness}
//                       onChange={(e) => {
//                         setBrightness(Number(e.target.value));
//                         scheduleHideControls();
//                       }}
//                       aria-label="Screen brightness"
//                       className="tv-slider w-full accent-white"
//                     />
//                   </section>

//                   {/* Sound boost */}
//                   {boostAvailable && (
//                     <section className="px-2 pb-1">
//                       <p className="flex items-center justify-between pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40">
//                         <span className="flex items-center gap-1.5">
//                           <Icon.VolumeHigh className="h-3.5 w-3.5" />
//                           Extra loud
//                         </span>
//                         <span className="tabular-nums text-white/60">{soundBoost}%</span>
//                       </p>
//                       <div className="grid grid-cols-5 gap-1">
//                         {BOOST_PRESETS.map((pct) => (
//                           <button
//                             key={pct}
//                             type="button"
//                             onClick={() => {
//                               setSoundBoost(pct);
//                               scheduleHideControls();
//                             }}
//                             className={`h-8 rounded-lg text-[11.5px] font-semibold tabular-nums transition-colors ${FOCUS_RING} ${soundBoost === pct
//                                 ? 'bg-white text-[#1D2025]'
//                                 : 'bg-white/[0.07] text-white/80 hover:bg-white/[0.14]'
//                               }`}
//                           >
//                             {pct}%
//                           </button>
//                         ))}
//                       </div>
//                     </section>
//                   )}
//                 </div>
//               </div>
//             </div>
//           )}
//         </div>
//       )}

//       {/* ===================================================================== */}
//       {/* CHANNEL DRAWER                                                         */}
//       {/* ===================================================================== */}
//       {guideDrawerOpen &&
//         (() => {
//           const channelGuideDrawer = (
//             <div
//               className={
//                 isFullscreen
//                   ? 'absolute inset-0 z-30 flex justify-end'
//                   : 'fixed inset-0 z-[80] flex justify-end'
//               }
//             >
//               <div
//                 className="vp-fade flex-1 bg-black/50"
//                 onClick={() => setGuideDrawerOpen(false)}
//               />

//               <aside
//                 role="dialog"
//                 aria-modal="true"
//                 aria-label="Channels"
//                 data-nav-trap="true"
//                 className="vp-sheet vp-fade relative flex h-full max-h-[100dvh] w-[88vw] max-w-[380px] flex-col border-l border-white/[0.12] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[-24px_0_64px_-30px_rgba(0,0,0,0.95)] sm:w-[380px]"
//               >
//                 <span
//                   aria-hidden="true"
//                   className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/18"
//                 />

//                 <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-4">
//                   <div className="min-w-0">
//                     <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
//                       Channels
//                     </h3>
//                     <p className="mt-0.5 truncate text-[12.5px] tabular-nums text-white/50">
//                       {activeCategory.label} · {drawerChannels.length.toLocaleString()}
//                     </p>
//                   </div>

//                   <button
//                     type="button"
//                     onClick={() => setGuideDrawerOpen(false)}
//                     aria-label="Close channels"
//                     className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-white/70 transition-colors hover:bg-white/[0.14] hover:text-white ${FOCUS_RING}`}
//                   >
//                     <Icon.Close className="h-[18px] w-[18px]" />
//                   </button>
//                 </div>

//                 <div className="shrink-0 px-4 pb-3">
//                   <div className="relative">
//                     <Icon.Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/42" />
//                     <input
//                       type="text"
//                       value={drawerFilter}
//                       onChange={(e) => setDrawerFilter(e.target.value)}
//                       placeholder="Search channel or number"
//                       aria-label="Search channels"
//                       enterKeyHint="search"
//                       className="h-10 w-full rounded-full border border-white/[0.12] bg-white/[0.06] pl-10 pr-10 text-[14px] text-white outline-none transition-colors placeholder:text-white/40 focus:border-white/30 focus:bg-white/[0.10]"
//                     />
//                     {drawerFilter && (
//                       <button
//                         type="button"
//                         onClick={() => setDrawerFilter('')}
//                         aria-label="Clear search"
//                         className={`absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/[0.10] hover:text-white ${FOCUS_RING}`}
//                       >
//                         <Icon.Close className="h-3.5 w-3.5" />
//                       </button>
//                     )}
//                   </div>
//                 </div>

//                 <div className="shrink-0 border-y border-white/[0.07] bg-black/[0.08] py-2.5">
//                   <div className="flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
//                     {quickCategories.map((cat) => {
//                       const active =
//                         activeCategory.type === cat.type && activeCategory.value === cat.value;
//                       return (
//                         <button
//                           key={`${cat.type}_${cat.value}`}
//                           type="button"
//                           onClick={() => onSelectCategory(cat)}
//                           aria-pressed={active}
//                           className={`h-9 shrink-0 rounded-full px-3.5 text-[13px] transition-colors ${FOCUS_RING} ${active
//                               ? 'bg-white font-semibold text-[#1D2025]'
//                               : 'border border-white/[0.12] bg-white/[0.05] font-medium text-white/70 hover:bg-white/[0.11] hover:text-white'
//                             }`}
//                         >
//                           {cat.label}
//                         </button>
//                       );
//                     })}
//                   </div>
//                 </div>

//                 <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-5 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
//                   {drawerChannels.length === 0 ? (
//                     <div className="px-6 py-14 text-center">
//                       <p className="text-[15px] font-medium text-white/85">No channels found</p>
//                       <p className="mt-1 text-[13px] leading-relaxed text-white/45">
//                         {drawerFilter
//                           ? 'Try a shorter name or the channel number.'
//                           : 'Pick another category.'}
//                       </p>
//                       {drawerFilter && (
//                         <button
//                           type="button"
//                           onClick={() => setDrawerFilter('')}
//                           className={`mt-4 inline-flex h-10 items-center rounded-full border border-white/15 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-white hover:text-[#1D2025] ${FOCUS_RING}`}
//                         >
//                           Clear search
//                         </button>
//                       )}
//                     </div>
//                   ) : (
//                     <div className="space-y-1">
//                       {drawerChannels.map((ch) => {
//                         const isCurrent = ch.id === channel?.id;
//                         const chNow = allEpgSummary[ch.id]?.now || null;
//                         const pct =
//                           chNow && chNow.stop > chNow.start
//                             ? Math.min(
//                               100,
//                               Math.max(0, ((nowMs - chNow.start) / (chNow.stop - chNow.start)) * 100)
//                             )
//                             : 0;

//                         return (
//                           <button
//                             key={ch.id}
//                             type="button"
//                             aria-current={isCurrent ? 'true' : undefined}
//                             onClick={() => {
//                               onSelectChannel(ch);
//                               scheduleHideControls();
//                             }}
//                             className={`group relative flex min-h-[62px] w-full items-center gap-3 rounded-2xl border px-2.5 py-2 text-left transition-colors ${FOCUS_RING} ${isCurrent
//                                 ? 'currently-playing border-white/[0.20] bg-white/[0.10]'
//                                 : 'border-transparent bg-white/[0.02] hover:border-white/[0.10] hover:bg-white/[0.07]'
//                               }`}
//                           >
//                             {isCurrent && (
//                               <span
//                                 aria-hidden="true"
//                                 className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-white"
//                               />
//                             )}

//                             <span
//                               className={`w-8 shrink-0 text-right text-[13px] tabular-nums ${isCurrent ? 'font-semibold text-white/80' : 'font-medium text-white/35'
//                                 }`}
//                             >
//                               {ch.channelNumber ?? ch.channelNo}
//                             </span>

//                             <ChannelLogo src={ch.logo} name={ch.name} size="sm" />

//                             <span className="min-w-0 flex-1">
//                               <span className="flex min-w-0 items-center gap-1.5">
//                                 <span
//                                   className={`truncate text-[14.5px] font-medium ${isCurrent ? 'text-white' : 'text-white/90'
//                                     }`}
//                                 >
//                                   {ch.name}
//                                 </span>
//                                 {ch.isHD && (
//                                   <span className="shrink-0 rounded border border-white/[0.16] px-1 text-[10px] font-semibold leading-[15px] text-white/60">
//                                     HD
//                                   </span>
//                                 )}
//                               </span>

//                               <span className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[12.5px] text-white/45">
//                                 {isCurrent && (
//                                   <span
//                                     className="inline-flex shrink-0 items-center gap-1 font-medium"
//                                     style={{ color: OK }}
//                                   >
//                                     <span
//                                       className="h-[6px] w-[6px] rounded-full"
//                                       style={{ background: OK }}
//                                     />
//                                     Playing
//                                     <span className="text-white/30">·</span>
//                                   </span>
//                                 )}
//                                 <span className="truncate">
//                                   {chNow ? chNow.title : `${ch.language} · ${ch.genre}`}
//                                 </span>
//                               </span>

//                               {chNow && (
//                                 <span
//                                   aria-hidden="true"
//                                   className="mt-1.5 block h-[2px] w-full max-w-[180px] overflow-hidden rounded-full bg-white/10"
//                                 >
//                                   <span
//                                     className={`block h-full rounded-full ${isCurrent ? 'bg-white' : 'bg-white/40'
//                                       }`}
//                                     style={{ width: `${pct}%` }}
//                                   />
//                                 </span>
//                               )}
//                             </span>
//                           </button>
//                         );
//                       })}
//                     </div>
//                   )}
//                 </div>
//               </aside>
//             </div>
//           );

//           if (!isFullscreen && typeof document !== 'undefined') {
//             return createPortal(channelGuideDrawer, document.body);
//           }
//           return channelGuideDrawer;
//         })()}
//     </div>
//   );
// };
// // import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
// // import { createPortal } from 'react-dom';
// // import Hls from 'hls.js';
// // import shaka from 'shaka-player';
// // import {
// //   CategorySelection,
// //   Channel,
// //   EpgSummaryEntry,
// //   PlaylistSourceId,
// //   PlaylistSourceInfo,
// // } from '../types';
// // import { ChannelLogo } from './ChannelLogo';
// // import { formatTimeIST, formatRemaining, getProgressPercent } from '../utils/time';

// // interface VideoPlayerProps {
// //   channel: Channel | null;
// //   epgSummary: EpgSummaryEntry | null;
// //   allChannels: Channel[];
// //   allEpgSummary: Record<string, EpgSummaryEntry>;
// //   activeCategory: CategorySelection;
// //   quickCategories: CategorySelection[];
// //   favorites: Set<string>;
// //   recentIds: string[];
// //   nowMs: number;
// //   isFavorite: boolean;
// //   onToggleFavorite: (channelId: string) => void;
// //   onSelectChannel: (ch: Channel) => void;
// //   onSelectCategory: (cat: CategorySelection) => void;
// //   onPrevChannel: () => void;
// //   onNextChannel: () => void;
// //   theaterMode: boolean;
// //   onToggleTheater: () => void;
// //   onRefreshTokens: () => Promise<void>;
// //   onQuickPlayGlobalTest?: () => void;
// //   activeSourceId?: PlaylistSourceId;
// //   sources?: PlaylistSourceInfo[];
// //   onSelectSource?: (sourceId: PlaylistSourceId) => void;
// // }

// // interface QualityTrack {
// //   id: number;
// //   height: number;
// //   bandwidth: number;
// //   active: boolean;
// // }

// // interface AudioTrackOption {
// //   code: string;
// //   label: string;
// // }

// // interface StreamErrorState {
// //   code?: number;
// //   httpStatus?: number;
// //   title: string;
// //   message: string;
// // }

// // interface BrowserMediaCapabilities {
// //   isBrowserSupported: boolean;
// //   hasMediaSource: boolean;
// //   isSecureContext: boolean;
// //   h264Supported: boolean;
// //   aacSupported: boolean;
// //   hevcSupported: boolean;
// //   ac3Supported: boolean;
// //   eac3Supported: boolean;
// //   dashSupported: boolean;
// //   hlsSupported: boolean;
// //   clearKeySupported: boolean;
// // }

// // type VideoFitMode = 'contain' | 'cover' | 'fill';

// // const FIT_MODE_META: Record<VideoFitMode, { label: string; short: string }> = {
// //   contain: { label: 'Original Fit', short: 'Fit' },
// //   cover: { label: 'Zoom Fill', short: 'Fill' },
// //   fill: { label: 'Full Stretch', short: 'Stretch' },
// // };

// // const BOOST_PRESETS = [100, 150, 200, 250, 300] as const;

// // const LANG_NAMES: Record<string, string> = {
// //   hi: 'Hindi',
// //   hin: 'Hindi',
// //   hindi: 'Hindi',
// //   en: 'English',
// //   eng: 'English',
// //   english: 'English',
// //   ta: 'Tamil',
// //   tam: 'Tamil',
// //   tamil: 'Tamil',
// //   te: 'Telugu',
// //   tel: 'Telugu',
// //   telugu: 'Telugu',
// //   or: 'Odia',
// //   ori: 'Odia',
// //   odia: 'Odia',
// //   oriya: 'Odia',
// //   bn: 'Bengali',
// //   ben: 'Bengali',
// //   bengali: 'Bengali',
// //   mr: 'Marathi',
// //   mar: 'Marathi',
// //   marathi: 'Marathi',
// //   gu: 'Gujarati',
// //   guj: 'Gujarati',
// //   gujarati: 'Gujarati',
// //   kn: 'Kannada',
// //   kan: 'Kannada',
// //   kannada: 'Kannada',
// //   ml: 'Malayalam',
// //   mal: 'Malayalam',
// //   malayalam: 'Malayalam',
// //   pa: 'Punjabi',
// //   pan: 'Punjabi',
// //   punjabi: 'Punjabi',
// //   bho: 'Bhojpuri',
// //   ur: 'Urdu',
// //   urd: 'Urdu',
// //   und: 'Default',
// // };

// // function formatAudioLabel(code: string): string {
// //   const clean = code.trim().toLowerCase();
// //   const base = clean.split('-')[0];
// //   if (LANG_NAMES[clean]) return LANG_NAMES[clean];
// //   if (LANG_NAMES[base]) return LANG_NAMES[base];
// //   try {
// //     const display = new Intl.DisplayNames(['en'], { type: 'language' }).of(base);
// //     if (display && display.toLowerCase() !== base) {
// //       return display.charAt(0).toUpperCase() + display.slice(1);
// //     }
// //   } catch {
// //     // ignore
// //   }
// //   return code.toUpperCase();
// // }

// // function isHindiCode(code: string): boolean {
// //   const c = code.trim().toLowerCase();
// //   return c === 'hi' || c === 'hin' || c === 'hindi' || c.startsWith('hi-');
// // }

// // let polyfillInstalled = false;
// // let cachedCapabilitiesPromise: Promise<BrowserMediaCapabilities> | null = null;

// // function isMediaTypeSupported(mimeType: string): boolean {
// //   if (typeof MediaSource === 'undefined' || typeof MediaSource.isTypeSupported !== 'function') {
// //     return false;
// //   }
// //   try {
// //     return MediaSource.isTypeSupported(mimeType);
// //   } catch {
// //     return false;
// //   }
// // }

// // async function detectClearKeySupport(
// //   shakaDrmSupport?: shaka.extern.DrmSupportType | null
// // ): Promise<boolean> {
// //   if (typeof navigator === 'undefined' || typeof navigator.requestMediaKeySystemAccess !== 'function') {
// //     return Boolean(shakaDrmSupport);
// //   }
// //   const configs: MediaKeySystemConfiguration[] = [
// //     {
// //       initDataTypes: ['cenc', 'keyids', 'webm'],
// //       videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.4D401F"' }],
// //       audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }],
// //     },
// //     {
// //       initDataTypes: ['keyids', 'cenc'],
// //       videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }],
// //     },
// //   ];
// //   try {
// //     await navigator.requestMediaKeySystemAccess('org.w3.clearkey', configs);
// //     return true;
// //   } catch {
// //     return Boolean(shakaDrmSupport);
// //   }
// // }

// // function detectBrowserCapabilities(): Promise<BrowserMediaCapabilities> {
// //   if (cachedCapabilitiesPromise) return cachedCapabilitiesPromise;
// //   cachedCapabilitiesPromise = (async () => {
// //     const isBrowserSupported = shaka.Player.isBrowserSupported();
// //     const hasMediaSource =
// //       typeof MediaSource !== 'undefined' && typeof MediaSource.isTypeSupported === 'function';
// //     const isSecureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
// //     const h264Supported = isMediaTypeSupported('video/mp4; codecs="avc1.4D401F"');
// //     const aacSupported = isMediaTypeSupported('audio/mp4; codecs="mp4a.40.2"');
// //     const hevcSupported =
// //       isMediaTypeSupported('video/mp4; codecs="hvc1.1.6.L93.B0"') ||
// //       isMediaTypeSupported('video/mp4; codecs="hev1.1.6.L93.B0"');
// //     const ac3Supported = isMediaTypeSupported('audio/mp4; codecs="ac-3"');
// //     const eac3Supported = isMediaTypeSupported('audio/mp4; codecs="ec-3"');
// //     let dashSupported = hasMediaSource;
// //     let hlsSupported = hasMediaSource;
// //     let clearKeyFromProbe: shaka.extern.DrmSupportType | null | undefined;
// //     try {
// //       const support = await shaka.Player.probeSupport();
// //       dashSupported = Boolean(support.manifest?.['application/dash+xml'] ?? hasMediaSource);
// //       hlsSupported = Boolean(
// //         support.manifest?.['application/x-mpegurl'] ||
// //         support.manifest?.['application/vnd.apple.mpegurl'] ||
// //         hasMediaSource
// //       );
// //       clearKeyFromProbe = support.drm?.['org.w3.clearkey'];
// //     } catch {
// //       // ignore
// //     }
// //     const clearKeySupported = await detectClearKeySupport(clearKeyFromProbe);
// //     return {
// //       isBrowserSupported,
// //       hasMediaSource,
// //       isSecureContext,
// //       h264Supported,
// //       aacSupported,
// //       hevcSupported,
// //       ac3Supported,
// //       eac3Supported,
// //       dashSupported,
// //       hlsSupported,
// //       clearKeySupported,
// //     };
// //   })();
// //   return cachedCapabilitiesPromise;
// // }

// // function mergeChannelClearKeys(channel: Channel): Record<string, string> {
// //   const merged: Record<string, string> = { ...(channel.clearKeys || {}) };
// //   if (channel.drm?.type === 'clearkey' && channel.drm.keyId && channel.drm.key) {
// //     merged[channel.drm.keyId] = channel.drm.key;
// //   }
// //   return merged;
// // }

// // type PlaybackEngine = 'hls' | 'shaka' | 'native';
// // type StreamProxyMode = 'direct' | 'relay' | 'corsproxy';

// // function choosePlaybackEngine(channel: Channel, hasClearKey: boolean): PlaybackEngine {
// //   const targetUrl = channel.innerUrl || channel.streamUrl || '';
// //   const isDash = channel.manifestType === 'mpd' || /\.mpd(\?|#|$)/i.test(targetUrl);
// //   if (isDash || hasClearKey) {
// //     return 'shaka';
// //   }
// //   const isDirectVideo =
// //     channel.manifestType === 'direct' || /\.(mp4|mkv|webm|mov|avi|flv)(\?|#|$)/i.test(targetUrl);
// //   if (!isDirectVideo && Hls.isSupported()) {
// //     return 'hls';
// //   }
// //   return 'native';
// // }

// // function canPlayDirectWithQueryToken(channel: Channel): boolean {
// //   const target = channel.innerUrl || channel.streamUrl || '';
// //   const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
// //   const isHttpStream = /^http:\/\//i.test(target);
// //   if (isHttpsPage && isHttpStream) return false;
// //   if (!/^https?:\/\//i.test(target)) return false;
// //   if (!channel.cookie || !channel.cookie.includes('__hdnea__=')) return false;
// //   return (
// //     target.includes('cdn.jio.com') ||
// //     target.includes('vgcdn.net') ||
// //     target.includes('sflex.fun')
// //   );
// // }

// // function getInitialProxyMode(channel: Channel): StreamProxyMode {
// //   if (canPlayDirectWithQueryToken(channel)) {
// //     return 'direct';
// //   }
// //   const target = channel.innerUrl || channel.streamUrl || '';
// //   const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
// //   const isHttpStream = /^http:\/\//i.test(target);
// //   const needsAuthOrCustomHeaders = Boolean(
// //     channel.cookie ||
// //     channel.userAgent ||
// //     channel.referrer ||
// //     channel.proxyBase ||
// //     (channel.headers && Object.keys(channel.headers).length > 0)
// //   );
// //   if ((isHttpsPage && isHttpStream) || needsAuthOrCustomHeaders) {
// //     return 'relay';
// //   }
// //   return 'direct';
// // }

// // function rewriteUriForProxyMode(
// //   uri: string,
// //   channel: Channel,
// //   mode: StreamProxyMode,
// //   appendCookieQuery: boolean,
// //   sourceId?: string
// // ): string {
// //   if (!/^https?:\/\//i.test(uri)) return uri;
// //   if (uri.includes('/api/stream-proxy?') || uri.includes('/api/stream?')) return uri;
// //   if (mode === 'relay' && typeof window !== 'undefined') {
// //     const srcParam = sourceId ? `&src=${encodeURIComponent(sourceId)}` : '';
// //     return `${window.location.origin}/api/stream-proxy?ch=${encodeURIComponent(
// //       channel.id
// //     )}${srcParam}&url=${encodeURIComponent(uri)}`;
// //   }
// //   if (mode === 'corsproxy') {
// //     if (uri.startsWith('https://corsproxy.io/?')) return uri;
// //     return `https://corsproxy.io/?url=${encodeURIComponent(uri)}`;
// //   }

// //   let target = uri;
// //   if (
// //     appendCookieQuery &&
// //     channel.cookie &&
// //     !target.includes('__hdnea__=') &&
// //     (target.includes('cdn.jio.com') || target.includes('vgcdn.net') || target.includes('sflex.fun'))
// //   ) {
// //     target += (target.includes('?') ? '&' : '?') + channel.cookie;
// //   }

// //   if (channel.proxyBase && !target.startsWith(channel.proxyBase)) {
// //     return `${channel.proxyBase}${encodeURIComponent(target)}`;
// //   }
// //   return target;
// // }

// // /* -------------------------------------------------------------------------- */
// // /* Clean Geometric Apple TV / visionOS Style Icons                            */
// // /* -------------------------------------------------------------------------- */
// // const Icon = {
// //   Close: ({ className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
// //       <path d="M18 6L6 18M6 6l12 12" />
// //     </svg>
// //   ),
// //   PiP: ({ className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //       <rect x="3" y="5" width="18" height="14" rx="3" />
// //       <rect x="11.5" y="11" width="7" height="5.5" rx="1.5" fill="currentColor" stroke="none" />
// //     </svg>
// //   ),
// //   Channels: ({ className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" className={className}>
// //       <rect x="3" y="4" width="18" height="16" rx="3.5" />
// //       <path d="M9.5 4v16M13 9h5M13 13h5M13 17h3" />
// //     </svg>
// //   ),
// //   Star: ({ filled = false, className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" className={className}>
// //       <path d="M12 2.8l2.85 5.78 6.38.93-4.61 4.5 1.09 6.35L12 17.35l-5.71 3.01 1.09-6.35-4.61-4.5 6.38-.93L12 2.8z" />
// //     </svg>
// //   ),
// //   VolumeHigh: ({ className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //       <path d="M11 5L6.5 9H3.5a1 1 0 00-1 1v4a1 1 0 001 1h3L11 19V5z" fill="currentColor" />
// //       <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9.2 9.2 0 010 13" />
// //     </svg>
// //   ),
// //   VolumeMute: ({ className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //       <path d="M11 5L6.5 9H3.5a1 1 0 00-1 1v4a1 1 0 001 1h3L11 19V5z" fill="currentColor" />
// //       <path d="M21 9.5l-5 5M16 9.5l5 5" />
// //     </svg>
// //   ),
// //   Play: ({ className = 'w-6 h-6' }) => (
// //     <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
// //       <path d="M7.5 5.2c0-1.15 1.25-1.86 2.24-1.27l10.2 6.13c.96.58.96 1.96 0 2.54l-10.2 6.13c-.99.59-2.24-.12-2.24-1.27V5.2z" />
// //     </svg>
// //   ),
// //   Pause: ({ className = 'w-6 h-6' }) => (
// //     <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
// //       <rect x="6.2" y="4.8" width="4.2" height="14.4" rx="1.6" />
// //       <rect x="13.6" y="4.8" width="4.2" height="14.4" rx="1.6" />
// //     </svg>
// //   ),
// //   PrevChannel: ({ className = 'w-5 h-5' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //       <path d="M15 6l-6 6 6 6" />
// //     </svg>
// //   ),
// //   NextChannel: ({ className = 'w-5 h-5' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //       <path d="M9 6l6 6-6 6" />
// //     </svg>
// //   ),
// //   AudioWave: ({ className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
// //       <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
// //     </svg>
// //   ),
// //   QualityDial: ({ className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" className={className}>
// //       <circle cx="12" cy="12" r="8.5" />
// //       <path d="M12 12l3.8-3.8" />
// //       <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
// //     </svg>
// //   ),
// //   AspectFit: ({ mode = 'contain', className = 'w-4 h-4' }: { mode?: VideoFitMode; className?: string }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //       <rect x="3" y="5" width="18" height="14" rx="2.5" />
// //       {mode === 'contain' && <rect x="6.5" y="8" width="11" height="8" rx="1" strokeDasharray="2 1.5" />}
// //       {mode === 'cover' && <path d="M7 9l-2-2m12 2l2-2M7 15l-2 2m12-2l2 2" />}
// //       {mode === 'fill' && <path d="M6 12h12M8.5 9.5L6 12l2.5 2.5M15.5 9.5L18 12l-2.5 2.5" />}
// //     </svg>
// //   ),
// //   Fullscreen: ({ active = false, className = 'w-4 h-4' }) =>
// //     active ? (
// //       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //         <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
// //       </svg>
// //     ) : (
// //       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //         <path d="M4 9V5a1 1 0 011-1h4M20 9V5a1 1 0 00-1-1h-4M4 15v4a1 1 0 001 1h4M20 15v4a1 1 0 01-1 1h-4" />
// //       </svg>
// //     ),
// //   Theater: ({ className = 'w-4 h-4' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" className={className}>
// //       <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
// //     </svg>
// //   ),
// //   Search: ({ className = 'w-3.5 h-3.5' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
// //       <circle cx="11" cy="11" r="7" />
// //       <path d="M20 20l-3.5-3.5" />
// //     </svg>
// //   ),
// //   Refresh: ({ className = 'w-3.5 h-3.5' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //       <path d="M20 11a8.1 8.1 0 00-15.5-2M4 5v4h4M4 13a8.1 8.1 0 0015.5 2m.5 4v-4h-4" />
// //     </svg>
// //   ),
// //   Tv: ({ className = 'w-6 h-6' }) => (
// //     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
// //       <rect x="2.5" y="6" width="19" height="13" rx="3" />
// //       <path d="M8 3l4 3 4-3" />
// //     </svg>
// //   ),
// // };

// // export const VideoPlayer: React.FC<VideoPlayerProps> = ({
// //   channel,
// //   epgSummary,
// //   allChannels,
// //   allEpgSummary,
// //   activeCategory,
// //   quickCategories,
// //   favorites,
// //   recentIds,
// //   nowMs,
// //   isFavorite,
// //   onToggleFavorite,
// //   onSelectChannel,
// //   onSelectCategory,
// //   onPrevChannel,
// //   onNextChannel,
// //   theaterMode,
// //   onToggleTheater,
// //   onRefreshTokens,
// //   activeSourceId,
// //   sources,
// //   onSelectSource,
// // }) => {
// //   const containerRef = useRef<HTMLDivElement>(null);
// //   const videoRef = useRef<HTMLVideoElement>(null);
// //   const playerRef = useRef<shaka.Player | null>(null);
// //   const hlsRef = useRef<Hls | null>(null);
// //   const activeEngineRef = useRef<PlaybackEngine | null>(null);
// //   const shakaAttachedRef = useRef(false);
// //   const capabilitiesRef = useRef<BrowserMediaCapabilities | null>(null);
// //   const hideTimerRef = useRef<number | null>(null);
// //   const bufferingDebounceTimerRef = useRef<number | null>(null);

// //   // Web Audio API Gain Booster (100% -> 300% with soft-knee limiter)
// //   const audioCtxRef = useRef<AudioContext | null>(null);
// //   const gainNodeRef = useRef<GainNode | null>(null);
// //   const audioGraphConnectedRef = useRef(false);

// //   // Recovery & Watchdog Trackers
// //   const autoAttemptsRef = useRef(0);
// //   const hlsMediaRecoveryCountRef = useRef(0);
// //   const lastVideoTimeRef = useRef(0);
// //   const lastTimeProgressAtRef = useRef(Date.now());
// //   const stuckNudgeCountRef = useRef(0);
// //   const forceAvcOnlyRef = useRef(false);
// //   const userPausedRef = useRef(false);
// //   const hindiAppliedForChRef = useRef<string>('');
// //   const channelRef = useRef<Channel | null>(channel);
// //   channelRef.current = channel;
// //   const onRefreshTokensRef = useRef(onRefreshTokens);
// //   onRefreshTokensRef.current = onRefreshTokens;

// //   const [playerReady, setPlayerReady] = useState(false);
// //   const [isPlaying, setIsPlaying] = useState(false);
// //   const [isBuffering, setIsBuffering] = useState(false);
// //   const [isReconnecting, setIsReconnecting] = useState(false);
// //   const [isMuted, setIsMuted] = useState(false);
// //   const [autoplayMutedHint, setAutoplayMutedHint] = useState(false);
// //   const [volume, setVolume] = useState(0.9);
// //   const [soundBoost, setSoundBoost] = useState<number>(100); // 100 | 150 | 200 | 250 | 300
// //   const [boostAvailable, setBoostAvailable] = useState(true);
// //   const [fitMode, setFitMode] = useState<VideoFitMode>('contain');
// //   const [fitToast, setFitToast] = useState<string | null>(null);
// //   const [isFullscreen, setIsFullscreen] = useState(false);
// //   const [showControls, setShowControls] = useState(true);
// //   const [activeMenu, setActiveMenu] = useState<'none' | 'quality' | 'audio' | 'sound' | 'fit'>('none');
// //   const [guideDrawerOpen, setGuideDrawerOpen] = useState(false);
// //   const [drawerFilter, setDrawerFilter] = useState('');
// //   const [qualities, setQualities] = useState<QualityTrack[]>([]);
// //   const [autoQuality, setAutoQuality] = useState(true);
// //   const [currentResolution, setCurrentResolution] = useState<string>('');
// //   const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
// //   const [activeAudioLang, setActiveAudioLang] = useState<string>('');
// //   const [streamError, setStreamError] = useState<StreamErrorState | null>(null);
// //   const [retryCount, setRetryCount] = useState(0);
// //   const [refreshingTokens, setRefreshingTokens] = useState(false);

// //   // Initialize / update Web Audio API Gain + Limiter for 100%-300% clean volume boost
// //   const applyAudioBoost = useCallback((boostPercent: number) => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     const multiplier = Math.max(1, Math.min(3, boostPercent / 100));

// //     // Only attach AudioContext graph when user boosts > 100% (or if already attached)
// //     if (multiplier === 1 && !audioGraphConnectedRef.current) {
// //       return;
// //     }

// //     try {
// //       if (!audioGraphConnectedRef.current) {
// //         const AudioCtx =
// //           window.AudioContext ||
// //           (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
// //         if (!AudioCtx) {
// //           setBoostAvailable(false);
// //           return;
// //         }
// //         const ctx = new AudioCtx();
// //         const source = ctx.createMediaElementSource(video);
// //         const gainNode = ctx.createGain();
// //         // Smooth anti-clipping limiter so 200%-300% never crackles
// //         const limiter = ctx.createDynamicsCompressor();
// //         limiter.threshold.setValueAtTime(-4, ctx.currentTime);
// //         limiter.knee.setValueAtTime(12, ctx.currentTime);
// //         limiter.ratio.setValueAtTime(12, ctx.currentTime);
// //         limiter.attack.setValueAtTime(0.003, ctx.currentTime);
// //         limiter.release.setValueAtTime(0.18, ctx.currentTime);

// //         source.connect(gainNode);
// //         gainNode.connect(limiter);
// //         limiter.connect(ctx.destination);

// //         audioCtxRef.current = ctx;
// //         gainNodeRef.current = gainNode;
// //         audioGraphConnectedRef.current = true;
// //       }

// //       if (audioCtxRef.current?.state === 'suspended') {
// //         audioCtxRef.current.resume().catch(() => { });
// //       }
// //       if (gainNodeRef.current && audioCtxRef.current) {
// //         gainNodeRef.current.gain.setTargetAtTime(
// //           multiplier,
// //           audioCtxRef.current.currentTime,
// //           0.04
// //         );
// //       }
// //     } catch {
// //       setBoostAvailable(false);
// //     }
// //   }, []);

// //   useEffect(() => {
// //     applyAudioBoost(soundBoost);
// //   }, [soundBoost, applyAudioBoost]);

// //   useEffect(() => {
// //     return () => {
// //       if (audioCtxRef.current) {
// //         audioCtxRef.current.close().catch(() => { });
// //         audioCtxRef.current = null;
// //         gainNodeRef.current = null;
// //         audioGraphConnectedRef.current = false;
// //       }
// //     };
// //   }, []);

// //   const cycleFitMode = useCallback(() => {
// //     setFitMode((prev) => {
// //       const next: VideoFitMode =
// //         prev === 'contain' ? 'cover' : prev === 'cover' ? 'fill' : 'contain';
// //       setFitToast(FIT_MODE_META[next].label);
// //       return next;
// //     });
// //   }, []);

// //   useEffect(() => {
// //     if (!fitToast) return;
// //     const t = window.setTimeout(() => setFitToast(null), 1300);
// //     return () => window.clearTimeout(t);
// //   }, [fitToast]);

// //   const setBufferingDebounced = useCallback((buffering: boolean, delay = 600) => {
// //     if (bufferingDebounceTimerRef.current) {
// //       window.clearTimeout(bufferingDebounceTimerRef.current);
// //       bufferingDebounceTimerRef.current = null;
// //     }
// //     if (buffering) {
// //       bufferingDebounceTimerRef.current = window.setTimeout(() => {
// //         setIsBuffering(true);
// //       }, delay);
// //     } else {
// //       setIsBuffering(false);
// //     }
// //   }, []);

// //   useEffect(() => {
// //     autoAttemptsRef.current = 0;
// //     hlsMediaRecoveryCountRef.current = 0;
// //     stuckNudgeCountRef.current = 0;
// //     lastVideoTimeRef.current = 0;
// //     lastTimeProgressAtRef.current = Date.now();
// //     forceAvcOnlyRef.current = false;
// //     userPausedRef.current = false;
// //     hindiAppliedForChRef.current = '';
// //     setIsReconnecting(false);
// //     setBufferingDebounced(false, 0);
// //   }, [channel?.id, channel?.streamUrl, setBufferingDebounced]);

// //   const scheduleHideControls = useCallback(() => {
// //     setShowControls(true);
// //     if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
// //     hideTimerRef.current = window.setTimeout(() => {
// //       setActiveMenu('none');
// //       setShowControls(false);
// //     }, 3400);
// //   }, []);

// //   const selectFitMode = useCallback(
// //     (mode: VideoFitMode) => {
// //       setFitMode(mode);
// //       setFitToast(FIT_MODE_META[mode].label);
// //       setActiveMenu('none');
// //       scheduleHideControls();
// //     },
// //     [scheduleHideControls]
// //   );

// //   useEffect(() => {
// //     if (channel?.id) {
// //       scheduleHideControls();
// //     }
// //   }, [channel?.id, scheduleHideControls]);

// //   useEffect(() => {
// //     return () => {
// //       if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
// //       if (bufferingDebounceTimerRef.current) window.clearTimeout(bufferingDebounceTimerRef.current);
// //     };
// //   }, []);

// //   const refreshTracksInfo = useCallback(() => {
// //     const engine = activeEngineRef.current;
// //     const video = videoRef.current;
// //     if (engine === 'hls') {
// //       const hls = hlsRef.current;
// //       if (!hls) return;
// //       try {
// //         const seenQualities = new Map<number, QualityTrack>();
// //         hls.levels.forEach((lvl, idx) => {
// //           if (!lvl.height) return;
// //           const existing = seenQualities.get(lvl.height);
// //           const bw = lvl.bitrate || 0;
// //           if (!existing || bw > existing.bandwidth) {
// //             seenQualities.set(lvl.height, {
// //               id: idx,
// //               height: lvl.height,
// //               bandwidth: bw,
// //               active: idx === hls.currentLevel || (hls.autoLevelEnabled && idx === hls.loadLevel),
// //             });
// //           }
// //         });
// //         setQualities(Array.from(seenQualities.values()).sort((a, b) => b.height - a.height));
// //         const activeIdx = hls.currentLevel >= 0 ? hls.currentLevel : hls.loadLevel;
// //         const activeLvl = hls.levels[activeIdx];
// //         if (activeLvl?.height) {
// //           setCurrentResolution(`${activeLvl.height}p`);
// //         }
// //         const audioCodeMap = new Map<string, AudioTrackOption>();
// //         hls.audioTracks.forEach((t, idx) => {
// //           const code = (t.lang || t.name || `trk-${idx}`).trim();
// //           if (!audioCodeMap.has(code)) {
// //             audioCodeMap.set(code, {
// //               code,
// //               label: t.name && !LANG_NAMES[code.toLowerCase()] ? t.name : formatAudioLabel(code),
// //             });
// //           }
// //         });
// //         const mappedAudio = Array.from(audioCodeMap.values()).sort((a, b) => {
// //           if (isHindiCode(a.code) && !isHindiCode(b.code)) return -1;
// //           if (!isHindiCode(a.code) && isHindiCode(b.code)) return 1;
// //           return a.label.localeCompare(b.label);
// //         });
// //         setAudioTracks(mappedAudio);
// //         const chId = channelRef.current?.id || '';
// //         const hindiIdx = hls.audioTracks.findIndex((t) => isHindiCode(t.lang || t.name || ''));
// //         if (hindiIdx >= 0 && chId && hindiAppliedForChRef.current !== chId) {
// //           hindiAppliedForChRef.current = chId;
// //           if (hls.audioTrack !== hindiIdx) {
// //             hls.audioTrack = hindiIdx;
// //           }
// //           setActiveAudioLang(hls.audioTracks[hindiIdx].lang || hls.audioTracks[hindiIdx].name || '');
// //           return;
// //         }
// //         const activeHlsAudio = hls.audioTracks[hls.audioTrack];
// //         if (activeHlsAudio) {
// //           setActiveAudioLang(activeHlsAudio.lang || activeHlsAudio.name || '');
// //         } else if (mappedAudio.length > 0) {
// //           setActiveAudioLang(mappedAudio[0].code);
// //         }
// //       } catch {
// //         // ignore
// //       }
// //       return;
// //     }
// //     const player = playerRef.current;
// //     if (!player || engine !== 'shaka') return;
// //     try {
// //       const variants = player.getVariantTracks();
// //       const activeTrack = variants.find((v) => v.active);
// //       if (
// //         activeTrack &&
// //         (activeTrack.videoCodec || '').toLowerCase().match(/^(hvc1|hev1)/) &&
// //         video &&
// //         video.readyState >= 2 &&
// //         video.videoWidth === 0
// //       ) {
// //         const avcFallback = variants.find((t) =>
// //           (t.videoCodec || '').toLowerCase().startsWith('avc')
// //         );
// //         if (avcFallback) {
// //           forceAvcOnlyRef.current = true;
// //           player.selectVariantTrack(avcFallback, true);
// //           return;
// //         }
// //       }
// //       const seenQualities = new Map<number, QualityTrack>();
// //       for (const v of variants) {
// //         if (!v.height) continue;
// //         const existing = seenQualities.get(v.height);
// //         if (!existing || v.bandwidth > existing.bandwidth) {
// //           seenQualities.set(v.height, {
// //             id: v.id,
// //             height: v.height,
// //             bandwidth: v.bandwidth,
// //             active: v.active,
// //           });
// //         }
// //       }
// //       const sorted = Array.from(seenQualities.values()).sort((a, b) => b.height - a.height);
// //       setQualities(sorted);
// //       if (activeTrack && activeTrack.height) {
// //         setCurrentResolution(`${activeTrack.height}p`);
// //       }
// //       const rawLangs = Array.from(new Set(player.getAudioLanguages().filter(Boolean)));
// //       const mappedAudio: AudioTrackOption[] = rawLangs.map((code) => ({
// //         code,
// //         label: formatAudioLabel(code),
// //       }));
// //       mappedAudio.sort((a, b) => {
// //         if (isHindiCode(a.code) && !isHindiCode(b.code)) return -1;
// //         if (!isHindiCode(a.code) && isHindiCode(b.code)) return 1;
// //         return a.label.localeCompare(b.label);
// //       });
// //       setAudioTracks(mappedAudio);
// //       const chId = channelRef.current?.id || '';
// //       const hindiOption = mappedAudio.find((a) => isHindiCode(a.code));
// //       if (hindiOption && chId && hindiAppliedForChRef.current !== chId) {
// //         hindiAppliedForChRef.current = chId;
// //         if (activeTrack?.language !== hindiOption.code) {
// //           player.selectAudioLanguage(hindiOption.code);
// //           setActiveAudioLang(hindiOption.code);
// //           return;
// //         }
// //       }
// //       if (activeTrack?.language) {
// //         setActiveAudioLang(activeTrack.language);
// //       } else if (mappedAudio.length > 0) {
// //         setActiveAudioLang(mappedAudio[0].code);
// //       }
// //     } catch {
// //       // ignore
// //     }
// //   }, []);

// //   useEffect(() => {
// //     if (!polyfillInstalled) {
// //       shaka.polyfill.installAll();
// //       polyfillInstalled = true;
// //     }
// //     const video = videoRef.current;
// //     if (!video) return;
// //     const player = new shaka.Player();
// //     playerRef.current = player;
// //     let mounted = true;
// //     setPlayerReady(true);

// //     const triggerSilentRecovery = (reasonHttp?: number, isCodecIssue = false) => {
// //       if (!mounted) return;
// //       if (isCodecIssue) {
// //         forceAvcOnlyRef.current = true;
// //       }
// //       if (autoAttemptsRef.current < 3) {
// //         autoAttemptsRef.current += 1;
// //         const attempt = autoAttemptsRef.current;
// //         setIsReconnecting(true);
// //         setBufferingDebounced(true, 0);
// //         setStreamError(null);
// //         const activeCh = channelRef.current;
// //         const needsTokenRefresh =
// //           Boolean(activeCh?.cookie) &&
// //           (reasonHttp === 403 || reasonHttp === 401 || attempt === 2);
// //         window.setTimeout(() => {
// //           if (!mounted) return;
// //           if (needsTokenRefresh) {
// //             onRefreshTokensRef
// //               .current()
// //               .catch(() => { })
// //               .finally(() => {
// //                 if (mounted) setRetryCount((c) => c + 1);
// //               });
// //           } else {
// //             setRetryCount((c) => c + 1);
// //           }
// //         }, attempt * 500);
// //         return;
// //       }
// //       setBufferingDebounced(false, 0);
// //       setIsReconnecting(false);
// //       setStreamError({
// //         httpStatus: reasonHttp,
// //         title: 'Stream Paused',
// //         message: 'Live stream temporarily interrupted.',
// //       });
// //     };

// //     const onErrorEvent = (event: Event) => {
// //       if (!mounted || activeEngineRef.current !== 'shaka') return;
// //       const detail = (event as CustomEvent).detail as {
// //         severity?: number;
// //         code?: number;
// //         data?: unknown[];
// //       };
// //       const httpStatus =
// //         detail?.code === 1001 && Array.isArray(detail.data)
// //           ? Number(detail.data[1])
// //           : undefined;
// //       if (detail?.code === 3016) {
// //         try {
// //           const variants = player.getVariantTracks();
// //           const avcTrack = variants.find((t) =>
// //             (t.videoCodec || '').toLowerCase().startsWith('avc')
// //           );
// //           if (avcTrack && !forceAvcOnlyRef.current) {
// //             forceAvcOnlyRef.current = true;
// //             player.configure({ preferredVideoCodecs: ['avc1'] });
// //             player.selectVariantTrack(avcTrack, true);
// //             video.play().catch(() => { });
// //             return;
// //           }
// //         } catch {
// //           // ignore
// //         }
// //         triggerSilentRecovery(httpStatus, true);
// //         return;
// //       }
// //       if (detail && detail.severity === shaka.util.Error.Severity.CRITICAL) {
// //         triggerSilentRecovery(httpStatus, false);
// //       }
// //     };

// //     const onBuffering = (event: Event) => {
// //       if (!mounted || activeEngineRef.current !== 'shaka') return;
// //       const detail = (event as CustomEvent).detail;
// //       const buffering = Boolean(detail?.buffering);
// //       setBufferingDebounced(buffering, buffering ? 600 : 0);
// //       if (!buffering) {
// //         setIsReconnecting(false);
// //       }
// //     };

// //     const onAdaptation = () => {
// //       if (mounted && activeEngineRef.current === 'shaka') refreshTracksInfo();
// //     };

// //     player.addEventListener('error', onErrorEvent);
// //     player.addEventListener('buffering', onBuffering);
// //     player.addEventListener('adaptation', onAdaptation);
// //     player.addEventListener('trackschanged', onAdaptation);

// //     const onPlay = () => {
// //       if (!mounted) return;
// //       setIsPlaying(true);
// //       setIsReconnecting(false);
// //       lastTimeProgressAtRef.current = Date.now();
// //       if (audioCtxRef.current?.state === 'suspended') {
// //         audioCtxRef.current.resume().catch(() => { });
// //       }
// //     };

// //     const onPlaying = () => {
// //       if (!mounted) return;
// //       setIsPlaying(true);
// //       setBufferingDebounced(false, 0);
// //       setIsReconnecting(false);
// //       lastTimeProgressAtRef.current = Date.now();
// //       stuckNudgeCountRef.current = 0;
// //     };

// //     const onTimeUpdate = () => {
// //       if (!mounted || !video) return;
// //       if (Math.abs(video.currentTime - lastVideoTimeRef.current) > 0.05) {
// //         lastVideoTimeRef.current = video.currentTime;
// //         lastTimeProgressAtRef.current = Date.now();
// //         stuckNudgeCountRef.current = 0;
// //         setBufferingDebounced(false, 0);
// //       }
// //     };

// //     const onPause = () => {
// //       if (!mounted) return;
// //       setIsPlaying(false);
// //     };

// //     const onStalledOrWaiting = () => {
// //       if (!mounted || userPausedRef.current) return;
// //       setBufferingDebounced(true, 800);
// //     };

// //     const onLoadedMetadata = () => {
// //       if (!mounted || !video) return;
// //       window.setTimeout(() => {
// //         if (!mounted || !videoRef.current) return;
// //         if (
// //           videoRef.current.readyState >= 2 &&
// //           videoRef.current.videoWidth === 0 &&
// //           !forceAvcOnlyRef.current
// //         ) {
// //           if (activeEngineRef.current === 'hls' && hlsRef.current) {
// //             hlsRef.current.swapAudioCodec();
// //             hlsRef.current.recoverMediaError();
// //           } else {
// //             triggerSilentRecovery(undefined, true);
// //           }
// //         }
// //       }, 1600);
// //     };

// //     const onVolumeChange = () => {
// //       if (!mounted || !video) return;
// //       setIsMuted(video.muted);
// //       setVolume(video.volume);
// //     };

// //     const onVideoError = () => {
// //       if (!mounted) return;
// //       if (
// //         activeEngineRef.current === 'hls' &&
// //         hlsRef.current &&
// //         hlsMediaRecoveryCountRef.current < 2
// //       ) {
// //         hlsMediaRecoveryCountRef.current += 1;
// //         if (hlsMediaRecoveryCountRef.current === 2) {
// //           hlsRef.current.swapAudioCodec();
// //         }
// //         hlsRef.current.recoverMediaError();
// //         return;
// //       }
// //       triggerSilentRecovery(undefined, true);
// //     };

// //     video.addEventListener('play', onPlay);
// //     video.addEventListener('playing', onPlaying);
// //     video.addEventListener('timeupdate', onTimeUpdate);
// //     video.addEventListener('pause', onPause);
// //     video.addEventListener('waiting', onStalledOrWaiting);
// //     video.addEventListener('stalled', onStalledOrWaiting);
// //     video.addEventListener('loadedmetadata', onLoadedMetadata);
// //     video.addEventListener('volumechange', onVolumeChange);
// //     video.addEventListener('error', onVideoError);

// //     return () => {
// //       mounted = false;
// //       video.removeEventListener('play', onPlay);
// //       video.removeEventListener('playing', onPlaying);
// //       video.removeEventListener('timeupdate', onTimeUpdate);
// //       video.removeEventListener('pause', onPause);
// //       video.removeEventListener('waiting', onStalledOrWaiting);
// //       video.removeEventListener('stalled', onStalledOrWaiting);
// //       video.removeEventListener('loadedmetadata', onLoadedMetadata);
// //       video.removeEventListener('volumechange', onVolumeChange);
// //       video.removeEventListener('error', onVideoError);
// //       player.removeEventListener('error', onErrorEvent);
// //       player.removeEventListener('buffering', onBuffering);
// //       player.removeEventListener('adaptation', onAdaptation);
// //       player.removeEventListener('trackschanged', onAdaptation);
// //       if (hlsRef.current) {
// //         hlsRef.current.destroy();
// //         hlsRef.current = null;
// //       }
// //       shakaAttachedRef.current = false;
// //       player.destroy().catch(() => { });
// //       playerRef.current = null;
// //     };
// //   }, [refreshTracksInfo, setBufferingDebounced]);

// //   useEffect(() => {
// //     const interval = window.setInterval(() => {
// //       const video = videoRef.current;
// //       const engine = activeEngineRef.current;
// //       if (!video || !channel || streamError || userPausedRef.current || !engine) return;
// //       const now = Date.now();
// //       const stuckMs = now - lastTimeProgressAtRef.current;
// //       if (stuckMs > 8000 && !video.paused) {
// //         lastTimeProgressAtRef.current = now;
// //         stuckNudgeCountRef.current += 1;
// //         if (engine === 'hls' && hlsRef.current) {
// //           try {
// //             const current = video.currentTime;
// //             let hasBufferAhead = false;
// //             for (let i = 0; i < video.buffered.length; i++) {
// //               if (video.buffered.start(i) <= current && current < video.buffered.end(i) - 0.2) {
// //                 hasBufferAhead = true;
// //                 break;
// //               }
// //             }
// //             if (!hasBufferAhead && hlsRef.current.liveSyncPosition) {
// //               video.currentTime = hlsRef.current.liveSyncPosition;
// //             }
// //             hlsRef.current.startLoad();
// //           } catch {
// //             // ignore
// //           }
// //         } else if (engine === 'shaka' && playerRef.current) {
// //           try {
// //             const range = playerRef.current.seekRange();
// //             if (range.end > 0 && range.end - video.currentTime > 15) {
// //               video.currentTime = Math.max(range.start, range.end - 3);
// //             }
// //           } catch {
// //             // ignore
// //           }
// //         }
// //         video.play().catch(() => { });
// //       }
// //     }, 1500);
// //     return () => window.clearInterval(interval);
// //   }, [channel, streamError]);

// //   useEffect(() => {
// //     const shakaPlayer = playerRef.current;
// //     const video = videoRef.current;
// //     if (!playerReady || !shakaPlayer || !video || !channel) return;
// //     if (!channel.streamUrl) {
// //       setBufferingDebounced(false, 0);
// //       setStreamError({
// //         title: 'Channel Offline',
// //         message: 'No stream source configured for this channel.',
// //       });
// //       return;
// //     }
// //     let cancelled = false;
// //     setStreamError(null);
// //     setBufferingDebounced(true, 300);
// //     setQualities([]);
// //     setCurrentResolution('');
// //     setAudioTracks([]);
// //     setAutoQuality(true);
// //     setActiveMenu('none');
// //     setAutoplayMutedHint(false);
// //     lastTimeProgressAtRef.current = Date.now();
// //     stuckNudgeCountRef.current = 0;
// //     hlsMediaRecoveryCountRef.current = 0;

// //     const activeChannel: Channel = channel;
// //     const clearKeys = mergeChannelClearKeys(activeChannel);
// //     const hasClearKey = Object.keys(clearKeys).length > 0;
// //     const targetEngine = choosePlaybackEngine(activeChannel, hasClearKey);

// //     const tearDownActiveEngines = async () => {
// //       if (hlsRef.current) {
// //         try {
// //           hlsRef.current.destroy();
// //         } catch {
// //           // ignore
// //         }
// //         hlsRef.current = null;
// //       }
// //       if (shakaAttachedRef.current) {
// //         try {
// //           await shakaPlayer.unload();
// //         } catch {
// //           // ignore
// //         }
// //       }
// //     };

// //     const attemptAutoplay = async () => {
// //       if (cancelled || userPausedRef.current) return;
// //       video.volume = volume;
// //       try {
// //         video.muted = false;
// //         await video.play();
// //         setAutoplayMutedHint(false);
// //       } catch {
// //         try {
// //           video.muted = true;
// //           await video.play();
// //           setIsMuted(true);
// //           setAutoplayMutedHint(true);
// //         } catch {
// //           // ignore
// //         }
// //       }
// //     };

// //     const triedModes = new Set<StreamProxyMode>();

// //     const getNextProxyMode = (currentMode: StreamProxyMode): StreamProxyMode | null => {
// //       if (currentMode === 'direct') {
// //         if (!triedModes.has('relay')) return 'relay';
// //         if (!triedModes.has('corsproxy')) return 'corsproxy';
// //         return null;
// //       }
// //       if (currentMode === 'relay') {
// //         if (canPlayDirectWithQueryToken(activeChannel) && !triedModes.has('direct')) return 'direct';
// //         if (!triedModes.has('corsproxy')) return 'corsproxy';
// //         return null;
// //       }
// //       return null;
// //     };

// //     const handleLoadFailure = async (
// //       proxyMode: StreamProxyMode,
// //       httpStatus?: number,
// //       shakaCode?: number
// //     ) => {
// //       if (cancelled) return;
// //       const nextProxy = getNextProxyMode(proxyMode);
// //       if (nextProxy) {
// //         const useQueryCookie = nextProxy === 'direct' && canPlayDirectWithQueryToken(activeChannel);
// //         await loadWithEngine(useQueryCookie, nextProxy);
// //         return;
// //       }
// //       if (autoAttemptsRef.current < 3) {
// //         autoAttemptsRef.current += 1;
// //         const attempt = autoAttemptsRef.current;
// //         setIsReconnecting(true);
// //         if (channel.cookie && (httpStatus === 403 || httpStatus === 401 || attempt === 2)) {
// //           await onRefreshTokensRef.current().catch(() => { });
// //         }
// //         if (!cancelled) {
// //           window.setTimeout(() => {
// //             if (!cancelled) setRetryCount((c) => c + 1);
// //           }, attempt * 500);
// //         }
// //         return;
// //       }
// //       setBufferingDebounced(false, 0);
// //       setIsReconnecting(false);
// //       setStreamError({
// //         code: shakaCode,
// //         httpStatus,
// //         title: 'Channel Unavailable',
// //         message: 'Live feed could not be reached right now.',
// //       });
// //     };

// //     const loadWithEngine = async (appendCookieQuery: boolean, proxyMode: StreamProxyMode) => {
// //       triedModes.add(proxyMode);
// //       await tearDownActiveEngines();
// //       if (cancelled) return;
// //       const rawTarget = channel.proxyBase ? channel.innerUrl : channel.streamUrl;
// //       const resolvedTarget =
// //         proxyMode === 'direct'
// //           ? rewriteUriForProxyMode(rawTarget, activeChannel, 'direct', appendCookieQuery, activeSourceId)
// //           : rawTarget;

// //       if (targetEngine === 'hls') {
// //         activeEngineRef.current = 'hls';
// //         const BaseLoader = Hls.DefaultConfig.loader;
// //         class ProxyAwareHlsLoader extends BaseLoader {
// //           load(
// //             context: Parameters<InstanceType<typeof BaseLoader>['load']>[0],
// //             config: Parameters<InstanceType<typeof BaseLoader>['load']>[1],
// //             callbacks: Parameters<InstanceType<typeof BaseLoader>['load']>[2]
// //           ) {
// //             const rewrittenUrl = rewriteUriForProxyMode(
// //               context.url,
// //               activeChannel,
// //               proxyMode,
// //               appendCookieQuery,
// //               activeSourceId
// //             );
// //             super.load({ ...context, url: rewrittenUrl }, config, callbacks);
// //           }
// //         }

// //         const hls = new Hls({
// //           lowLatencyMode: true,
// //           liveSyncDurationCount: 3,
// //           liveMaxLatencyDurationCount: 8,
// //           maxBufferLength: 12,
// //           maxMaxBufferLength: 24,
// //           backBufferLength: 10,
// //           maxBufferHole: 0.5,
// //           highBufferWatchdogPeriod: 2,
// //           nudgeMaxRetry: 10,
// //           manifestLoadingMaxRetry: 4,
// //           manifestLoadingRetryDelay: 800,
// //           levelLoadingMaxRetry: 4,
// //           levelLoadingRetryDelay: 800,
// //           fragLoadingMaxRetry: 6,
// //           fragLoadingRetryDelay: 800,
// //           enableWorker: true,
// //           startFragPrefetch: true,
// //           loader: ProxyAwareHlsLoader as unknown as typeof Hls.DefaultConfig.loader,
// //         });

// //         hlsRef.current = hls;

// //         hls.on(Hls.Events.MANIFEST_PARSED, () => {
// //           if (cancelled || hlsRef.current !== hls) return;
// //           autoAttemptsRef.current = 0;
// //           lastTimeProgressAtRef.current = Date.now();
// //           refreshTracksInfo();
// //           setBufferingDebounced(false, 0);
// //           setIsReconnecting(false);
// //           attemptAutoplay();
// //         });

// //         hls.on(Hls.Events.LEVEL_SWITCHED, () => {
// //           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
// //         });

// //         hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
// //           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
// //         });

// //         hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, () => {
// //           if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
// //         });

// //         hls.on(Hls.Events.ERROR, (_evt, data) => {
// //           if (cancelled || hlsRef.current !== hls) return;
// //           if (!data.fatal) {
// //             if (
// //               data.details === Hls.ErrorDetails.BUFFER_ADD_CODEC_ERROR &&
// //               hlsMediaRecoveryCountRef.current < 2
// //             ) {
// //               hlsMediaRecoveryCountRef.current += 1;
// //               hls.swapAudioCodec();
// //               hls.recoverMediaError();
// //             }
// //             return;
// //           }
// //           if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
// //             if (hlsMediaRecoveryCountRef.current < 2) {
// //               hlsMediaRecoveryCountRef.current += 1;
// //               if (hlsMediaRecoveryCountRef.current === 2) {
// //                 hls.swapAudioCodec();
// //               }
// //               hls.recoverMediaError();
// //               return;
// //             }
// //           }
// //           if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
// //             hls.startLoad();
// //           }
// //           const httpStatus = data.response?.code ? Number(data.response.code) : undefined;
// //           handleLoadFailure(proxyMode, httpStatus).catch(() => { });
// //         });

// //         hls.attachMedia(video);
// //         hls.loadSource(rawTarget);
// //         return;
// //       }

// //       if (targetEngine === 'shaka') {
// //         activeEngineRef.current = 'shaka';
// //         let caps: BrowserMediaCapabilities | null = capabilitiesRef.current;
// //         try {
// //           caps = await detectBrowserCapabilities();
// //           capabilitiesRef.current = caps;
// //           if (cancelled) return;
// //           if (!shakaAttachedRef.current) {
// //             await shakaPlayer.attach(video);
// //             shakaAttachedRef.current = true;
// //           }
// //           if (cancelled) return;
// //           await shakaPlayer.unload();
// //           if (cancelled) return;
// //           shakaPlayer.resetConfiguration();
// //           const netEngine = shakaPlayer.getNetworkingEngine();
// //           if (netEngine) {
// //             netEngine.clearAllRequestFilters();
// //             netEngine.clearAllResponseFilters();
// //             netEngine.registerRequestFilter((type, request) => {
// //               const reqType = shaka.net.NetworkingEngine.RequestType;
// //               if (
// //                 type !== reqType.MANIFEST &&
// //                 type !== reqType.SEGMENT &&
// //                 type !== reqType.KEY
// //               ) {
// //                 return;
// //               }
// //               request.uris = request.uris.map((uri) =>
// //                 rewriteUriForProxyMode(uri, channel, proxyMode, appendCookieQuery, activeSourceId)
// //               );
// //             });
// //             netEngine.registerResponseFilter((type, response) => {
// //               if (type !== shaka.net.NetworkingEngine.RequestType.MANIFEST) return;
// //               const finalUrl = response.headers['x-final-url'] || response.headers['X-Final-Url'];
// //               if (finalUrl) {
// //                 response.uri = finalUrl;
// //               } else if (channel.manifestType === 'mpd' && channel.innerUrl) {
// //                 response.uri = channel.innerUrl;
// //               }
// //             });
// //           }
// //           const retryParameters: shaka.extern.RetryParameters = {
// //             maxAttempts: 4,
// //             baseDelay: 400,
// //             backoffFactor: 1.5,
// //             fuzzFactor: 0.3,
// //             timeout: 16000,
// //             stallTimeout: 10000,
// //             connectionTimeout: 10000,
// //           };
// //           const preferredVideoCodecs =
// //             !caps.hevcSupported || forceAvcOnlyRef.current ? ['avc1'] : [];
// //           const preferredAudioCodecs =
// //             caps.ac3Supported || caps.eac3Supported ? [] : ['mp4a.40.2', 'mp4a.40.5'];
// //           shakaPlayer.configure({
// //             drm: {
// //               clearKeys,
// //             },
// //             preferredAudioLanguage: 'hi',
// //             preferredVideoCodecs,
// //             preferredAudioCodecs,
// //             abr: {
// //               enabled: true,
// //               defaultBandwidthEstimate: 2_600_000,
// //             },
// //             streaming: {
// //               bufferingGoal: 15,
// //               rebufferingGoal: 1.5,
// //               segmentPrefetchLimit: 2,
// //               stallEnabled: true,
// //               stallThreshold: 2.0,
// //               gapDetectionThreshold: 0.3,
// //               gapJumpTimerTime: 0.3,
// //               allowMediaSourceRecoveries: true,
// //               ignoreTextStreamFailures: true,
// //               alwaysStreamText: false,
// //               retryParameters,
// //             },
// //             manifest: {
// //               dash: {
// //                 ignoreMinBufferTime: true,
// //                 autoCorrectDrift: true,
// //               },
// //               hls: {
// //                 ignoreTextStreamFailures: true,
// //               },
// //               retryParameters,
// //             },
// //           });
// //           await shakaPlayer.load(resolvedTarget);
// //           if (cancelled) return;
// //           autoAttemptsRef.current = 0;
// //           lastTimeProgressAtRef.current = Date.now();
// //           refreshTracksInfo();
// //           setBufferingDebounced(false, 0);
// //           setIsReconnecting(false);
// //           await attemptAutoplay();
// //         } catch (err: unknown) {
// //           if (cancelled) return;
// //           const shakaErr = err as { code?: number; data?: unknown[] };
// //           const httpStatus =
// //             shakaErr?.code === 1001 && Array.isArray(shakaErr.data)
// //               ? Number(shakaErr.data[1])
// //               : undefined;
// //           await handleLoadFailure(proxyMode, httpStatus, shakaErr?.code);
// //         }
// //         return;
// //       }

// //       activeEngineRef.current = 'native';
// //       video.src = rewriteUriForProxyMode(
// //         rawTarget,
// //         channel,
// //         proxyMode,
// //         appendCookieQuery,
// //         activeSourceId
// //       );
// //       autoAttemptsRef.current = 0;
// //       lastTimeProgressAtRef.current = Date.now();
// //       setBufferingDebounced(false, 0);
// //       setIsReconnecting(false);
// //       await attemptAutoplay();
// //     };

// //     const initialProxyMode = getInitialProxyMode(channel);
// //     const initialAppendCookie =
// //       initialProxyMode === 'direct' && canPlayDirectWithQueryToken(channel);
// //     loadWithEngine(initialAppendCookie, initialProxyMode).catch(() => { });

// //     return () => {
// //       cancelled = true;
// //       if (hlsRef.current) {
// //         try {
// //           hlsRef.current.destroy();
// //         } catch {
// //           // ignore
// //         }
// //         hlsRef.current = null;
// //       }
// //     };
// //   }, [
// //     playerReady,
// //     channel?.id,
// //     channel?.streamUrl,
// //     retryCount,
// //     refreshTracksInfo,
// //     setBufferingDebounced,
// //     activeSourceId,
// //   ]);

// //   useEffect(() => {
// //     const unlockOrientation = () => {
// //       try {
// //         const orientation = (
// //           screen as Screen & { orientation?: { unlock?: () => void } }
// //         ).orientation;
// //         orientation?.unlock?.();
// //       } catch {
// //         // ignore unsupported browsers
// //       }
// //     };

// //     const onFs = () => {
// //       const doc = document as Document & {
// //         webkitFullscreenElement?: Element;
// //         msFullscreenElement?: Element;
// //       };
// //       const isFs = Boolean(
// //         document.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement
// //       );
// //       setIsFullscreen(isFs);
// //       if (!isFs) {
// //         unlockOrientation();
// //       }
// //     };
// //     document.addEventListener('fullscreenchange', onFs);
// //     document.addEventListener('webkitfullscreenchange', onFs);
// //     document.addEventListener('MSFullscreenChange', onFs);
// //     return () => {
// //       document.removeEventListener('fullscreenchange', onFs);
// //       document.removeEventListener('webkitfullscreenchange', onFs);
// //       document.removeEventListener('MSFullscreenChange', onFs);
// //       unlockOrientation();
// //     };
// //   }, []);

// //   const togglePlay = useCallback(() => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     if (video.paused) {
// //       userPausedRef.current = false;
// //       video.play().catch(() => { });
// //     } else {
// //       userPausedRef.current = true;
// //       video.pause();
// //     }
// //     scheduleHideControls();
// //   }, [scheduleHideControls]);

// //   const handleVideoSurfaceClick = useCallback(
// //     (e: React.MouseEvent<HTMLVideoElement>) => {
// //       const isTouchDevice =
// //         (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) ||
// //         window.innerWidth < 768;
// //       if (isTouchDevice) {
// //         if (showControls || activeMenu !== 'none') {
// //           setActiveMenu('none');
// //           setShowControls(false);
// //         } else {
// //           scheduleHideControls();
// //         }
// //       } else {
// //         e.preventDefault();
// //         togglePlay();
// //       }
// //     },
// //     [showControls, activeMenu, scheduleHideControls, togglePlay]
// //   );

// //   const toggleMute = useCallback(() => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     video.muted = !video.muted;
// //     if (!video.muted && video.volume === 0) {
// //       video.volume = 0.85;
// //     }
// //     setAutoplayMutedHint(false);
// //     scheduleHideControls();
// //   }, [scheduleHideControls]);

// //   const toggleFullscreen = useCallback(async () => {
// //     const el = containerRef.current as
// //       | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
// //       | null;
// //     const video = videoRef.current as
// //       | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
// //       | null;
// //     if (!el && !video) return;

// //     const doc = document as Document & {
// //       webkitFullscreenElement?: Element;
// //       msFullscreenElement?: Element;
// //       webkitExitFullscreen?: () => Promise<void> | void;
// //     };
// //     const orientation = (
// //       screen as Screen & {
// //         orientation?: {
// //           lock?: (orientation: 'landscape' | 'landscape-primary') => Promise<void>;
// //           unlock?: () => void;
// //         };
// //       }
// //     ).orientation;

// //     const currentlyFs = Boolean(
// //       document.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement
// //     );

// //     try {
// //       if (!currentlyFs) {
// //         let entered = false;
// //         if (el?.requestFullscreen) {
// //           await el.requestFullscreen();
// //           entered = true;
// //         } else if (el?.webkitRequestFullscreen) {
// //           await el.webkitRequestFullscreen();
// //           entered = true;
// //         } else if (video?.webkitEnterFullscreen) {
// //           video.webkitEnterFullscreen();
// //           entered = true;
// //         }

// //         if (entered && orientation?.lock) {
// //           try {
// //             await orientation.lock('landscape');
// //           } catch {
// //             // ignore desktop / unsupported browsers
// //           }
// //         }
// //       } else {
// //         if (document.exitFullscreen) {
// //           await document.exitFullscreen();
// //         } else if (doc.webkitExitFullscreen) {
// //           await doc.webkitExitFullscreen();
// //         }
// //         try {
// //           orientation?.unlock?.();
// //         } catch {
// //           // ignore
// //         }
// //       }
// //     } catch {
// //       // ignore
// //     }
// //     scheduleHideControls();
// //   }, [scheduleHideControls]);

// //   useEffect(() => {
// //     const onKeyDown = (e: KeyboardEvent) => {
// //       if (e.defaultPrevented) return;
// //       const tag = (document.activeElement?.tagName || '').toLowerCase();
// //       if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
// //       if (e.key === 'z' || e.key === 'Z') {
// //         e.preventDefault();
// //         cycleFitMode();
// //       }
// //     };
// //     const onRemotePlayPause = () => togglePlay();
// //     const onRemoteMute = () => toggleMute();
// //     const onRemoteFullscreen = () => toggleFullscreen();
// //     const onWakeOsd = () => scheduleHideControls();
// //     const onRemoteBack = (e: Event) => {
// //       if (guideDrawerOpen) {
// //         e.preventDefault();
// //         setGuideDrawerOpen(false);
// //         return;
// //       }
// //       if (activeMenu !== 'none') {
// //         e.preventDefault();
// //         setActiveMenu('none');
// //         return;
// //       }
// //       if (document.fullscreenElement && document.exitFullscreen) {
// //         e.preventDefault();
// //         document.exitFullscreen().catch(() => { });
// //       }
// //     };

// //     window.addEventListener('keydown', onKeyDown);
// //     window.addEventListener('snv-tv-playpause', onRemotePlayPause);
// //     window.addEventListener('snv-tv-mute', onRemoteMute);
// //     window.addEventListener('snv-tv-fullscreen', onRemoteFullscreen);
// //     window.addEventListener('snv-tv-wake-osd', onWakeOsd);
// //     window.addEventListener('snv-tv-back', onRemoteBack);
// //     return () => {
// //       window.removeEventListener('keydown', onKeyDown);
// //       window.removeEventListener('snv-tv-playpause', onRemotePlayPause);
// //       window.removeEventListener('snv-tv-mute', onRemoteMute);
// //       window.removeEventListener('snv-tv-fullscreen', onRemoteFullscreen);
// //       window.removeEventListener('snv-tv-wake-osd', onWakeOsd);
// //       window.removeEventListener('snv-tv-back', onRemoteBack);
// //     };
// //   }, [togglePlay, toggleMute, toggleFullscreen, cycleFitMode, scheduleHideControls, guideDrawerOpen, activeMenu]);

// //   const handleVolumeSlider = (val: number) => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     video.volume = val;
// //     video.muted = val === 0;
// //     setVolume(val);
// //     setIsMuted(val === 0);
// //     setAutoplayMutedHint(false);
// //     scheduleHideControls();
// //   };

// //   const togglePiP = async () => {
// //     const video = videoRef.current;
// //     if (!video || !document.pictureInPictureEnabled) return;
// //     try {
// //       if (document.pictureInPictureElement) {
// //         await document.exitPictureInPicture();
// //       } else {
// //         await video.requestPictureInPicture();
// //       }
// //     } catch {
// //       // ignore
// //     }
// //   };

// //   const jumpToLive = () => {
// //     const video = videoRef.current;
// //     if (!video) return;
// //     userPausedRef.current = false;
// //     if (activeEngineRef.current === 'hls' && hlsRef.current) {
// //       const syncPos = hlsRef.current.liveSyncPosition;
// //       if (typeof syncPos === 'number' && Number.isFinite(syncPos)) {
// //         video.currentTime = syncPos;
// //       } else if (video.seekable.length > 0) {
// //         video.currentTime = Math.max(0, video.seekable.end(video.seekable.length - 1) - 2);
// //       }
// //       video.play().catch(() => { });
// //       scheduleHideControls();
// //       return;
// //     }
// //     const player = playerRef.current;
// //     if (!player) return;
// //     const range = player.seekRange();
// //     if (range.end > 0) {
// //       video.currentTime = Math.max(range.start, range.end - 2);
// //       video.play().catch(() => { });
// //     }
// //     scheduleHideControls();
// //   };

// //   const selectQuality = (trackId: number | 'auto') => {
// //     if (activeEngineRef.current === 'hls' && hlsRef.current) {
// //       const hls = hlsRef.current;
// //       if (trackId === 'auto') {
// //         hls.currentLevel = -1;
// //         setAutoQuality(true);
// //       } else {
// //         hls.currentLevel = trackId;
// //         const lvl = hls.levels[trackId];
// //         setAutoQuality(false);
// //         if (lvl?.height) {
// //           setCurrentResolution(`${lvl.height}p`);
// //         }
// //       }
// //       setActiveMenu('none');
// //       scheduleHideControls();
// //       return;
// //     }
// //     const player = playerRef.current;
// //     if (!player) return;
// //     if (trackId === 'auto') {
// //       player.configure({ abr: { enabled: true } });
// //       setAutoQuality(true);
// //     } else {
// //       player.configure({ abr: { enabled: false } });
// //       const track = player.getVariantTracks().find((t) => t.id === trackId);
// //       if (track) {
// //         player.selectVariantTrack(track, true);
// //         setAutoQuality(false);
// //         setCurrentResolution(`${track.height}p`);
// //       }
// //     }
// //     setActiveMenu('none');
// //     scheduleHideControls();
// //   };

// //   const selectAudioLanguage = (lang: string) => {
// //     if (activeEngineRef.current === 'hls' && hlsRef.current) {
// //       const hls = hlsRef.current;
// //       const idx = hls.audioTracks.findIndex(
// //         (t) => (t.lang || t.name || '').toLowerCase() === lang.toLowerCase()
// //       );
// //       if (idx >= 0) {
// //         hls.audioTrack = idx;
// //         setActiveAudioLang(lang);
// //       }
// //       setActiveMenu('none');
// //       scheduleHideControls();
// //       return;
// //     }
// //     const player = playerRef.current;
// //     if (!player) return;
// //     player.selectAudioLanguage(lang);
// //     setActiveAudioLang(lang);
// //     setActiveMenu('none');
// //     scheduleHideControls();
// //   };

// //   const handleRefreshAndRetry = async () => {
// //     setRefreshingTokens(true);
// //     autoAttemptsRef.current = 0;
// //     try {
// //       await onRefreshTokens();
// //       setRetryCount((c) => c + 1);
// //     } finally {
// //       setRefreshingTokens(false);
// //     }
// //   };

// //   const drawerChannels = useMemo(() => {
// //     const q = drawerFilter.trim().toLowerCase();
// //     let list: Channel[];
// //     if (q) {
// //       list = allChannels.filter(
// //         (ch) =>
// //           ch.name.toLowerCase().includes(q) ||
// //           String(ch.channelNumber ?? ch.channelNo).includes(q) ||
// //           ch.id === q ||
// //           allEpgSummary[ch.id]?.now?.title.toLowerCase().includes(q)
// //       );
// //     } else if (activeCategory.type === 'all') {
// //       list = allChannels;
// //     } else if (activeCategory.type === 'favorites') {
// //       list = allChannels.filter((c) => favorites.has(c.id));
// //     } else if (activeCategory.type === 'recent') {
// //       list = recentIds
// //         .map((id) => allChannels.find((c) => c.id === id))
// //         .filter((c): c is Channel => Boolean(c));
// //     } else if (activeCategory.type === 'language') {
// //       list = allChannels.filter((c) => c.language === activeCategory.value);
// //     } else {
// //       list = allChannels.filter((c) => c.genre === activeCategory.value);
// //     }
// //     return list.slice(0, 80);
// //   }, [allChannels, allEpgSummary, activeCategory, favorites, recentIds, drawerFilter]);

// //   const nowProg = epgSummary?.now || null;
// //   const progressPct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
// //   const osdVisible =
// //     showControls || !isPlaying || Boolean(streamError) || guideDrawerOpen || activeMenu !== 'none';
// //   const activeAudioLabel =
// //     audioTracks.find((a) => a.code === activeAudioLang)?.label ||
// //     (activeAudioLang ? formatAudioLabel(activeAudioLang) : 'Audio');

// //   // Shared Liquid-Glass Pill Style (visionOS / tvOS aesthetic)
// //   const glassPill =
// //     'bg-[#1e1d1c]/65 hover:bg-[#2a2927]/80 border border-white/[0.18] backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.45)]';

// //   const objectFitClass =
// //     fitMode === 'cover'
// //       ? 'object-cover'
// //       : fitMode === 'fill'
// //         ? 'object-fill'
// //         : 'object-contain';

// //   return (
// //     <div
// //       ref={containerRef}
// //       data-nav-zone="player"
// //       data-player-surface="true"
// //       data-nav-focusable="true"
// //       tabIndex={0}
// //       onMouseMove={scheduleHideControls}
// //       onMouseLeave={() => {
// //         if (isPlaying && activeMenu === 'none' && !guideDrawerOpen) {
// //           setShowControls(false);
// //         }
// //       }}
// //       className={`relative w-full bg-black overflow-hidden select-none ${isFullscreen
// //         ? 'fixed inset-0 z-50 h-[100dvh] w-[100vw] rounded-none'
// //         : theaterMode
// //           ? 'aspect-video max-h-[72dvh] lg:rounded-[26px] border-y lg:border border-white/[0.14] shadow-[0_28px_70px_-16px_rgba(0,0,0,0.85)]'
// //           : 'aspect-video max-h-[58dvh] lg:rounded-[26px] border-y lg:border border-white/[0.14] shadow-[0_28px_70px_-16px_rgba(0,0,0,0.85)]'
// //         }`}
// //     >
// //       {/* Video Surface */}
// //       <video
// //         ref={videoRef}
// //         playsInline
// //         crossOrigin="anonymous"
// //         onClick={handleVideoSurfaceClick}
// //         style={{ objectFit: fitMode, objectPosition: 'center' }}
// //         className={`absolute inset-0 w-full h-full max-w-none max-h-none ${objectFitClass} bg-black cursor-pointer transition-all duration-300`}
// //       />

// //       {/* Empty State */}
// //       {!channel && (
// //         <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#121110] text-white/60 p-4 text-center">
// //           <div className={`w-13 h-13 rounded-2xl flex items-center justify-center mb-3 ${glassPill}`}>
// //             <Icon.Tv className="w-6 h-6 text-white/75" />
// //           </div>
// //           <p className="text-xs sm:text-sm font-medium text-white/90">Select a channel to watch</p>
// //         </div>
// //       )}

// //       {/* Subtle Aspect-Ratio Feedback Badge */}
// //       {fitToast && (
// //         <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30">
// //           <div className={`px-3.5 py-1 rounded-full text-[11px] font-semibold text-white tracking-tight ${glassPill}`}>
// //             {fitToast}
// //           </div>
// //         </div>
// //       )}

// //       {/* Minimal Frosted Tuning Pill */}
// //       {channel && (isBuffering || isReconnecting) && !streamError && (
// //         <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
// //           <div className={`flex items-center gap-2.5 px-4 py-2 rounded-full ${glassPill}`}>
// //             <span className="w-3.5 h-3.5 rounded-full border-2 border-white/25 border-t-white animate-spin" />
// //             <span className="text-xs font-medium tracking-[-0.01em] text-white/95">
// //               {isReconnecting ? 'Reconnecting…' : `Tuning ${channel.name}`}
// //             </span>
// //           </div>
// //         </div>
// //       )}

// //       {/* Autoplay Unmute Pill */}
// //       {autoplayMutedHint && isPlaying && !streamError && (
// //         <button
// //           type="button"
// //           onClick={toggleMute}
// //           className="absolute top-14 sm:top-16 right-3 sm:right-5 z-20 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#141312] text-xs font-semibold shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-transform active:scale-95"
// //         >
// //           <Icon.VolumeMute className="w-3.5 h-3.5" />
// //           <span>Tap to Unmute</span>
// //         </button>
// //       )}

// //       {/* Stream Error Glass Card */}
// //       {channel && streamError && (
// //         <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 backdrop-blur-xl p-4">
// //           <div className="w-full max-w-[310px] rounded-[24px] border border-white/[0.18] bg-[#1e1d1c]/90 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_60px_rgba(0,0,0,0.8)] backdrop-blur-3xl text-center">
// //             <h3 className="text-sm font-semibold tracking-tight text-white">
// //               {streamError.title}
// //             </h3>
// //             <p className="mt-1 text-xs text-white/60 leading-relaxed">
// //               {streamError.message}
// //             </p>
// //             <div className="mt-4 flex items-center justify-center gap-2">
// //               <button
// //                 type="button"
// //                 onClick={() => {
// //                   autoAttemptsRef.current = 0;
// //                   if (channel.cookie) {
// //                     handleRefreshAndRetry();
// //                   } else {
// //                     setRetryCount((c) => c + 1);
// //                   }
// //                 }}
// //                 disabled={refreshingTokens}
// //                 className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-[#141312] transition-all hover:bg-white/90 active:scale-95 disabled:opacity-60"
// //               >
// //                 <Icon.Refresh className={`w-3.5 h-3.5 ${refreshingTokens ? 'animate-spin' : ''}`} />
// //                 <span>{refreshingTokens ? 'Syncing…' : 'Retry'}</span>
// //               </button>
// //               <button
// //                 type="button"
// //                 onClick={onNextChannel}
// //                 className={`inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-medium text-white transition-all active:scale-95 ${glassPill}`}
// //               >
// //                 <span>Next</span>
// //                 <Icon.NextChannel className="w-3.5 h-3.5" />
// //               </button>
// //             </div>
// //             {onSelectSource && sources && sources.length > 1 && (
// //               <div className="mt-3 pt-3 border-t border-white/[0.08] flex items-center justify-center gap-1.5 flex-wrap">
// //                 {sources
// //                   .filter((s) => s.id !== activeSourceId && s.ok)
// //                   .map((s) => (
// //                     <button
// //                       key={s.id}
// //                       type="button"
// //                       onClick={() => onSelectSource(s.id as PlaylistSourceId)}
// //                       className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/[0.14] bg-white/[0.06] hover:bg-white hover:text-[#141312] text-[10.5px] font-medium text-white/85 transition-colors"
// //                     >
// //                       <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
// //                       <span>{s.label}</span>
// //                     </button>
// //                   ))}
// //               </div>
// //             )}
// //           </div>
// //         </div>
// //       )}

// //       {/* ===================================================================== */}
// //       {/* APPLE TV / visionOS LIQUID-GLASS FLOATING HUD                         */}
// //       {/* ===================================================================== */}
// //       {channel && !streamError && (
// //         <div
// //           data-nav-hidden={!osdVisible ? 'true' : undefined}
// //           className={`absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-5 transition-opacity duration-250 ${osdVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
// //             }`}
// //         >
// //           {/* Subtle top & bottom vignette so text is readable without heavy black bars */}
// //           <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/60 to-transparent" />
// //           <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />

// //           {/* ----------------------------------------------------------------- */}
// //           {/* TOP BAR: Left Utility Capsule  +  Right Volume & Sound Boost Pill */}
// //           {/* ----------------------------------------------------------------- */}
// //           <div className="relative z-10 flex items-center justify-between gap-2">
// //             {/* Top-Left Capsule (Reference: Close/PiP/Guide/Favorite) */}
// //             <div className="flex items-center gap-2">
// //               {isFullscreen && (
// //                 <button
// //                   type="button"
// //                   onClick={toggleFullscreen}
// //                   title="Exit Fullscreen"
// //                   className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-white/90 hover:text-white transition-transform active:scale-95 ${glassPill}`}
// //                 >
// //                   <Icon.Close className="w-4 h-4" />
// //                 </button>
// //               )}

// //               <div className={`flex items-center h-8 sm:h-9 px-1.5 rounded-full gap-0.5 ${glassPill}`}>
// //                 <button
// //                   type="button"
// //                   onClick={togglePiP}
// //                   title="Picture-in-Picture"
// //                   className="hidden sm:flex w-7 h-7 rounded-full hover:bg-white/15 items-center justify-center text-white/85 hover:text-white transition-colors"
// //                 >
// //                   <Icon.PiP className="w-4 h-4" />
// //                 </button>
// //                 <button
// //                   type="button"
// //                   onClick={() => {
// //                     setGuideDrawerOpen((v) => !v);
// //                     scheduleHideControls();
// //                   }}
// //                   title="Channel Guide"
// //                   className={`h-7 px-2.5 rounded-full flex items-center gap-1.5 text-[11px] font-medium transition-colors ${guideDrawerOpen
// //                     ? 'bg-white text-[#141312] font-semibold'
// //                     : 'text-white/90 hover:bg-white/15'
// //                     }`}
// //                 >
// //                   <Icon.Channels className="w-3.5 h-3.5" />
// //                   <span>CHANNELS</span>
// //                 </button>
// //                 <button
// //                   type="button"
// //                   onClick={() => onToggleFavorite(channel.id)}
// //                   title={isFavorite ? 'Saved to Favorites' : 'Favorite Channel'}
// //                   className={`w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors ${isFavorite ? 'text-amber-300' : 'text-white/85 hover:text-white'
// //                     }`}
// //                 >
// //                   <Icon.Star filled={isFavorite} className="w-3.5 h-3.5" />
// //                 </button>
// //               </div>
// //             </div>

// //             {/* Top-Right Capsule: Volume Slider + 100%-300% Sound Boost Pill */}
// //             <div className="relative">
// //               <div className={`flex items-center h-8 sm:h-9 px-2.5 sm:px-3 rounded-full gap-2 ${glassPill}`}>
// //                 <input
// //                   type="range"
// //                   min={0}
// //                   max={1}
// //                   step={0.05}
// //                   value={isMuted ? 0 : volume}
// //                   onChange={(e) => handleVolumeSlider(Number(e.target.value))}
// //                   aria-label="Volume"
// //                   className="hidden sm:block w-20 tv-slider accent-white"
// //                 />
// //                 <button
// //                   type="button"
// //                   onClick={toggleMute}
// //                   title="Mute / Unmute"
// //                   className="text-white/95 hover:text-white flex items-center justify-center"
// //                 >
// //                   {isMuted || volume === 0 ? (
// //                     <Icon.VolumeMute className="w-4 h-4 text-white/65" />
// //                   ) : (
// //                     <Icon.VolumeHigh className="w-4 h-4" />
// //                   )}
// //                 </button>

// //                 {/* Sound Boost Pill (100% -> 300%) */}
// //                 {boostAvailable && (
// //                   <>
// //                     <span className="h-3.5 w-px bg-white/15" />
// //                     <button
// //                       type="button"
// //                       onClick={() => {
// //                         setActiveMenu(activeMenu === 'sound' ? 'none' : 'sound');
// //                         scheduleHideControls();
// //                       }}
// //                       title="Sound Amplifier (100% – 300%)"
// //                       className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold tabular-nums transition-colors ${soundBoost > 100
// //                         ? 'bg-white text-[#141312]'
// //                         : 'bg-white/10 text-white/90 hover:bg-white/20'
// //                         }`}
// //                     >
// //                       {soundBoost}%
// //                     </button>
// //                   </>
// //                 )}
// //               </div>

// //               {/* Sound Amplifier Popover */}
// //               {activeMenu === 'sound' && (
// //                 <div className="absolute top-11 right-0 w-56 rounded-2xl border border-white/[0.18] bg-[#1e1d1c]/95 p-3 shadow-2xl backdrop-blur-3xl z-30">
// //                   <div className="flex items-center justify-between mb-2">
// //                     <span className="text-[11px] font-semibold text-white">Sound Boost</span>
// //                     <span className="text-[11px] font-semibold text-emerald-300 tabular-nums">
// //                       {soundBoost}% {soundBoost > 100 ? 'Loudness' : 'Normal'}
// //                     </span>
// //                   </div>
// //                   <input
// //                     type="range"
// //                     min={100}
// //                     max={300}
// //                     step={10}
// //                     value={soundBoost}
// //                     onChange={(e) => {
// //                       setSoundBoost(Number(e.target.value));
// //                       scheduleHideControls();
// //                     }}
// //                     className="w-full tv-slider accent-white mb-2.5"
// //                   />
// //                   <div className="grid grid-cols-5 gap-1">
// //                     {BOOST_PRESETS.map((pct) => (
// //                       <button
// //                         key={pct}
// //                         type="button"
// //                         onClick={() => {
// //                           setSoundBoost(pct);
// //                           setActiveMenu('none');
// //                           scheduleHideControls();
// //                         }}
// //                         className={`py-1 rounded-lg text-[10.5px] font-semibold tabular-nums transition-colors ${soundBoost === pct
// //                           ? 'bg-white text-[#141312]'
// //                           : 'bg-white/[0.08] text-white/80 hover:bg-white/[0.16]'
// //                           }`}
// //                       >
// //                         {pct}%
// //                       </button>
// //                     ))}
// //                   </div>
// //                 </div>
// //               )}
// //             </div>
// //           </div>

// //           {/* ----------------------------------------------------------------- */}
// //           {/* CENTER FLOATING GLASS TRANSPORT ORBS (Prev · Play/Pause · Next)    */}
// //           {/* ----------------------------------------------------------------- */}
// //           <div className="relative z-10 flex items-center justify-center gap-6 sm:gap-9 my-auto pointer-events-none">
// //             <button
// //               type="button"
// //               onClick={() => {
// //                 onPrevChannel();
// //                 scheduleHideControls();
// //               }}
// //               title="Previous Channel"
// //               className={`pointer-events-auto w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white/90 hover:text-white transition-transform active:scale-90 ${glassPill}`}
// //             >
// //               <Icon.PrevChannel className="w-5 h-5" />
// //             </button>

// //             <button
// //               type="button"
// //               onClick={togglePlay}
// //               title={isPlaying ? 'Pause' : 'Play'}
// //               className={`pointer-events-auto w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center text-white transition-transform active:scale-90 ${glassPill}`}
// //             >
// //               {isPlaying ? (
// //                 <Icon.Pause className="w-6 h-6 sm:w-7 sm:h-7" />
// //               ) : (
// //                 <Icon.Play className="w-6 h-6 sm:w-7 sm:h-7 ml-0.5" />
// //               )}
// //             </button>

// //             <button
// //               type="button"
// //               onClick={() => {
// //                 onNextChannel();
// //                 scheduleHideControls();
// //               }}
// //               title="Next Channel"
// //               className={`pointer-events-auto w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white/90 hover:text-white transition-transform active:scale-90 ${glassPill}`}
// //             >
// //               <Icon.NextChannel className="w-5 h-5" />
// //             </button>
// //           </div>

// //           {/* ----------------------------------------------------------------- */}
// //           {/* BOTTOM METADATA + RIGHT GLASS CONTROL CAPSULE + THIN PROGRESS BAR */}
// //           {/* ----------------------------------------------------------------- */}
// //           <div className="relative z-10 space-y-2.5">
// //             <div className="flex items-end justify-between gap-3">
// //               {/* Left: Channel & Now-Playing Title (Reference: "The Promotion / The Studio") */}
// //               <div className="flex items-center gap-2.5 min-w-0">
// //                 <ChannelLogo
// //                   src={channel.logo}
// //                   name={channel.name}
// //                   size="xs"
// //                   className="sm:w-10 sm:h-10 sm:rounded-xl shrink-0"
// //                 />
// //                 <div className="min-w-0">
// //                   <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-white/70">
// //                     <span className="tabular-nums font-medium">{channel.channelNo}</span>
// //                     <span>·</span>
// //                     <span className="truncate">{channel.name}</span>
// //                     {currentResolution && (
// //                       <>
// //                         <span className="hidden sm:inline">·</span>
// //                         <span className="hidden sm:inline tabular-nums text-white/60">
// //                           {currentResolution}
// //                         </span>
// //                       </>
// //                     )}
// //                   </div>
// //                   <h2 className="text-sm sm:text-lg font-semibold tracking-[-0.02em] text-white truncate leading-tight">
// //                     {nowProg ? nowProg.title : `${channel.language} · ${channel.genre}`}
// //                   </h2>
// //                 </div>
// //               </div>

// //               {/* Right: Grouped Glass Pill (Audio · Quality · Screen Fit · Fullscreen) */}
// //               <div className="flex items-center gap-1.5 shrink-0 relative">
// //                 <div className={`flex items-center h-8 sm:h-9 px-1.5 rounded-full gap-0.5 ${glassPill}`}>
// //                   {/* Audio Track Selector */}
// //                   {audioTracks.length > 1 && (
// //                     <div className="relative">
// //                       <button
// //                         type="button"
// //                         onClick={() => {
// //                           setActiveMenu(activeMenu === 'audio' ? 'none' : 'audio');
// //                           scheduleHideControls();
// //                         }}
// //                         title="Audio Language"
// //                         className="h-7 px-2 rounded-full hover:bg-white/15 flex items-center gap-1 text-[11px] font-medium text-white transition-colors"
// //                       >
// //                         <Icon.AudioWave className="w-3.5 h-3.5 text-white/85" />
// //                         <span className="hidden sm:inline max-w-[58px] truncate">
// //                           {activeAudioLabel}
// //                         </span>
// //                       </button>

// //                       {activeMenu === 'audio' && (
// //                         <div className="absolute bottom-10 right-0 w-40 max-h-48 overflow-y-auto rounded-2xl border border-white/[0.18] bg-[#1e1d1c]/95 p-1.5 shadow-2xl backdrop-blur-3xl z-30">
// //                           <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
// //                             Audio
// //                           </p>
// //                           <div className="space-y-0.5">
// //                             {audioTracks.map((track) => {
// //                               const selected = activeAudioLang === track.code;
// //                               return (
// //                                 <button
// //                                   key={track.code}
// //                                   type="button"
// //                                   onClick={() => selectAudioLanguage(track.code)}
// //                                   className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${selected
// //                                     ? 'bg-white text-[#141312] font-semibold'
// //                                     : 'text-white/85 hover:bg-white/10 font-medium'
// //                                     }`}
// //                                 >
// //                                   <span className="truncate">{track.label}</span>
// //                                   {selected && <span className="text-[10px]">●</span>}
// //                                 </button>
// //                               );
// //                             })}
// //                           </div>
// //                         </div>
// //                       )}
// //                     </div>
// //                   )}

// //                   {/* Quality Selector */}
// //                   {qualities.length > 0 && (
// //                     <div className="relative">
// //                       <button
// //                         type="button"
// //                         onClick={() => {
// //                           setActiveMenu(activeMenu === 'quality' ? 'none' : 'quality');
// //                           scheduleHideControls();
// //                         }}
// //                         title="Video Quality"
// //                         className="h-7 px-2 rounded-full hover:bg-white/15 flex items-center gap-1 text-[11px] font-medium text-white transition-colors"
// //                       >
// //                         <Icon.QualityDial className="w-3.5 h-3.5 text-white/85" />
// //                         <span className="tabular-nums">
// //                           {autoQuality ? 'Auto' : currentResolution || 'HD'}
// //                         </span>
// //                       </button>

// //                       {activeMenu === 'quality' && (
// //                         <div className="absolute bottom-10 right-0 w-40 max-h-48 overflow-y-auto rounded-2xl border border-white/[0.18] bg-[#1e1d1c]/95 p-1.5 shadow-2xl backdrop-blur-3xl z-30">
// //                           <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
// //                             Quality
// //                           </p>
// //                           <div className="space-y-0.5">
// //                             <button
// //                               type="button"
// //                               onClick={() => selectQuality('auto')}
// //                               className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${autoQuality
// //                                 ? 'bg-white text-[#141312] font-semibold'
// //                                 : 'text-white/85 hover:bg-white/10 font-medium'
// //                                 }`}
// //                             >
// //                               <span>Auto</span>
// //                               {autoQuality && <span className="text-[10px]">●</span>}
// //                             </button>
// //                             {qualities.map((q) => (
// //                               <button
// //                                 key={q.id}
// //                                 type="button"
// //                                 onClick={() => selectQuality(q.id)}
// //                                 className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${!autoQuality && q.active
// //                                   ? 'bg-white text-[#141312] font-semibold'
// //                                   : 'text-white/85 hover:bg-white/10 font-medium'
// //                                   }`}
// //                               >
// //                                 <span className="tabular-nums">{q.height}p</span>
// //                                 <span className="tabular-nums text-[10px] opacity-70">
// //                                   {(q.bandwidth / 1_000_000).toFixed(1)}M
// //                                 </span>
// //                               </button>
// //                             ))}
// //                           </div>
// //                         </div>
// //                       )}
// //                     </div>
// //                   )}

// //                   {/* Screen Fit / Fill / Stretch Selector */}
// //                   <div className="relative">
// //                     <button
// //                       type="button"
// //                       onClick={() => {
// //                         setActiveMenu(activeMenu === 'fit' ? 'none' : 'fit');
// //                         scheduleHideControls();
// //                       }}
// //                       title={`Screen Aspect: ${FIT_MODE_META[fitMode].label}`}
// //                       className="h-7 px-2 rounded-full hover:bg-white/15 flex items-center gap-1 text-[11px] font-medium text-white transition-colors"
// //                     >
// //                       <Icon.AspectFit mode={fitMode} className="w-3.5 h-3.5 text-white/90" />
// //                       <span>{FIT_MODE_META[fitMode].short}</span>
// //                     </button>

// //                     {activeMenu === 'fit' && (
// //                       <div className="absolute bottom-10 right-0 w-40 rounded-2xl border border-white/[0.18] bg-[#1e1d1c]/95 p-1.5 shadow-2xl backdrop-blur-3xl z-30">
// //                         <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
// //                           Aspect Ratio
// //                         </p>
// //                         <div className="space-y-0.5">
// //                           {(['contain', 'cover', 'fill'] as VideoFitMode[]).map((mode) => {
// //                             const active = fitMode === mode;
// //                             return (
// //                               <button
// //                                 key={mode}
// //                                 type="button"
// //                                 onClick={() => selectFitMode(mode)}
// //                                 className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${active
// //                                   ? 'bg-white text-[#141312] font-semibold'
// //                                   : 'text-white/85 hover:bg-white/10 font-medium'
// //                                   }`}
// //                               >
// //                                 <span className="flex items-center gap-2">
// //                                   <Icon.AspectFit mode={mode} className="w-3.5 h-3.5" />
// //                                   <span>{FIT_MODE_META[mode].label}</span>
// //                                 </span>
// //                                 {active && <span className="text-[10px]">●</span>}
// //                               </button>
// //                             );
// //                           })}
// //                         </div>
// //                       </div>
// //                     )}
// //                   </div>

// //                   {/* Expanded Player (Desktop) */}
// //                   <button
// //                     type="button"
// //                     onClick={onToggleTheater}
// //                     title={theaterMode ? 'Standard View' : 'Expanded View'}
// //                     className={`hidden xl:flex w-7 h-7 rounded-full items-center justify-center transition-colors ${theaterMode
// //                       ? 'bg-white text-[#141312]'
// //                       : 'text-white/85 hover:bg-white/15 hover:text-white'
// //                       }`}
// //                   >
// //                     <Icon.Theater className="w-3.5 h-3.5" />
// //                   </button>

// //                   {/* Fullscreen Toggle */}
// //                   <button
// //                     type="button"
// //                     onClick={toggleFullscreen}
// //                     title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
// //                     className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center text-white transition-colors"
// //                   >
// //                     <Icon.Fullscreen active={isFullscreen} className="w-3.5 h-3.5" />
// //                   </button>
// //                 </div>
// //               </div>
// //             </div>

// //             {/* Thin Apple TV Live Progress Track + Time / Live Sync */}
// //             <div className="space-y-1">
// //               <div className="w-full h-[3px] rounded-full bg-white/25 overflow-hidden">
// //                 <div
// //                   className="h-full rounded-full bg-white transition-all duration-500"
// //                   style={{ width: `${nowProg ? Math.max(4, progressPct) : 100}%` }}
// //                 />
// //               </div>
// //               <div className="flex items-center justify-between text-[10.5px] text-white/65 tabular-nums">
// //                 <button
// //                   type="button"
// //                   onClick={jumpToLive}
// //                   className="inline-flex items-center gap-1.5 text-white/90 hover:text-white font-medium"
// //                 >
// //                   <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
// //                   <span>LIVE</span>
// //                   {nowProg && (
// //                     <span className="text-white/55 font-normal">
// //                       · {formatTimeIST(nowProg.start)} – {formatTimeIST(nowProg.stop)}
// //                     </span>
// //                   )}
// //                 </button>
// //                 {nowProg && <span>{formatRemaining(nowProg.stop, nowMs)}</span>}
// //               </div>
// //             </div>
// //           </div>
// //         </div>
// //       )}

// //       {/* ===================================================================== */}
// //       {/* CHANNEL GUIDE DRAWER (portals to body on mobile/desktop so full height) */}
// //       {/* ===================================================================== */}
// //       {guideDrawerOpen &&
// //         (() => {
// //           const FOCUS_RING =
// //             'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80';

// //           const channelGuideDrawer = (
// //             <div
// //               className={
// //                 isFullscreen
// //                   ? 'absolute inset-0 z-30 flex justify-end'
// //                   : 'fixed inset-0 z-[80] flex justify-end'
// //               }
// //             >
// //               <style>{`
// // @keyframes snvGuideIn {
// //   from { transform: translateX(22px); opacity: 0; }
// //   to { transform: translateX(0); opacity: 1; }
// // }
// // @keyframes snvGuideFade {
// //   from { opacity: 0; }
// //   to { opacity: 1; }
// // }
// // .snv-guide-panel { animation: snvGuideIn .2s ease-out both; }
// // .snv-guide-scrim { animation: snvGuideFade .18s ease-out both; }
// // @media (prefers-reduced-motion: reduce) {
// //   .snv-guide-panel, .snv-guide-scrim { animation: none !important; }
// // }
// // `}</style>

// //               {/* Transparent TV scrim */}
// //               <div
// //                 className="snv-guide-scrim flex-1 bg-black/45 backdrop-blur-[1.5px]"
// //                 onClick={() => setGuideDrawerOpen(false)}
// //               />

// //               <aside
// //                 role="dialog"
// //                 aria-modal="true"
// //                 aria-label="Live channels"
// //                 data-nav-trap="true"
// //                 className="snv-guide-panel flex h-full max-h-[100dvh] w-[88vw] max-w-[390px] flex-col border-l border-white/[0.12] bg-[#15181C]/78 shadow-[-28px_0_70px_-32px_rgba(0,0,0,0.92)] backdrop-blur-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:w-[390px]"
// //               >
// //                 {/* Top glass edge */}
// //                 <span
// //                   aria-hidden="true"
// //                   className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/20"
// //                 />

// //                 {/* Header */}
// //                 <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-4">
// //                   <div className="min-w-0">
// //                     <h3 className="text-[18px] font-semibold tracking-[-0.015em] text-white">
// //                       Channels
// //                     </h3>
// //                     <p className="mt-0.5 truncate text-[13px] tabular-nums text-white/52">
// //                       {activeCategory.label} · {drawerChannels.length.toLocaleString()}{' '}
// //                       {drawerChannels.length === 1 ? 'channel' : 'channels'}
// //                     </p>
// //                   </div>

// //                   <button
// //                     type="button"
// //                     onClick={() => setGuideDrawerOpen(false)}
// //                     aria-label="Close channels"
// //                     className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.07] text-white/70 transition-colors duration-150 hover:bg-white/[0.14] hover:text-white ${FOCUS_RING}`}
// //                   >
// //                     <Icon.Close className="h-[18px] w-[18px]" />
// //                   </button>
// //                 </div>

// //                 {/* Search */}
// //                 <div className="shrink-0 px-4 pb-3">
// //                   <div className="relative">
// //                     <Icon.Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/42" />
// //                     <input
// //                       type="text"
// //                       value={drawerFilter}
// //                       onChange={(e) => setDrawerFilter(e.target.value)}
// //                       placeholder="Search channels"
// //                       aria-label="Search channels"
// //                       enterKeyHint="search"
// //                       className="h-10 w-full rounded-full border border-white/[0.12] bg-white/[0.07] pl-10 pr-10 text-[14px] text-white outline-none transition-colors duration-150 placeholder:text-white/42 focus:border-white/30 focus:bg-white/[0.10]"
// //                     />
// //                     {drawerFilter && (
// //                       <button
// //                         type="button"
// //                         onClick={() => setDrawerFilter('')}
// //                         aria-label="Clear search"
// //                         className={`absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/[0.10] hover:text-white ${FOCUS_RING}`}
// //                       >
// //                         <Icon.Close className="h-3.5 w-3.5" />
// //                       </button>
// //                     )}
// //                   </div>
// //                 </div>

// //                 {/* Category chips */}
// //                 <div className="shrink-0 border-y border-white/[0.075] bg-black/[0.10] py-2.5">
// //                   <div className="flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
// //                     {quickCategories.map((cat) => {
// //                       const active =
// //                         activeCategory.type === cat.type && activeCategory.value === cat.value;

// //                       return (
// //                         <button
// //                           key={`${cat.type}_${cat.value}`}
// //                           type="button"
// //                           onClick={() => onSelectCategory(cat)}
// //                           aria-pressed={active}
// //                           className={`h-9 shrink-0 rounded-full px-3.5 text-[13px] transition-colors duration-150 ${FOCUS_RING} ${active
// //                               ? 'bg-white font-semibold text-[#1D2025]'
// //                               : 'border border-white/[0.12] bg-white/[0.055] font-medium text-white/72 hover:bg-white/[0.11] hover:text-white'
// //                             }`}
// //                         >
// //                           {cat.label}
// //                         </button>
// //                       );
// //                     })}
// //                   </div>
// //                 </div>

// //                 {/* Channel list */}
// //                 <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-5 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
// //                   {drawerChannels.length === 0 ? (
// //                     <div className="px-6 py-14 text-center">
// //                       <p className="text-[15px] font-medium text-white/88">No channels found</p>
// //                       <p className="mt-1 text-[13px] leading-relaxed text-white/48">
// //                         {drawerFilter ? 'Try a shorter name or clear the search.' : 'Pick another category.'}
// //                       </p>
// //                       {drawerFilter && (
// //                         <button
// //                           type="button"
// //                           onClick={() => setDrawerFilter('')}
// //                           className={`mt-4 inline-flex h-10 items-center rounded-full border border-white/15 px-4 text-[14px] font-semibold text-white transition-colors hover:bg-white hover:text-[#1D2025] ${FOCUS_RING}`}
// //                         >
// //                           Clear search
// //                         </button>
// //                       )}
// //                     </div>
// //                   ) : (
// //                     <div className="space-y-1">
// //                       {drawerChannels.map((ch) => {
// //                         const isCurrent = ch.id === channel?.id;
// //                         const epg = allEpgSummary[ch.id];
// //                         const chNow = epg?.now || null;

// //                         const progress =
// //                           chNow && chNow.stop > chNow.start
// //                             ? Math.min(
// //                               100,
// //                               Math.max(0, ((nowMs - chNow.start) / (chNow.stop - chNow.start)) * 100),
// //                             )
// //                             : 0;

// //                         return (
// //                           <button
// //                             key={ch.id}
// //                             type="button"
// //                             aria-current={isCurrent ? 'true' : undefined}
// //                             onClick={() => {
// //                               onSelectChannel(ch);
// //                               scheduleHideControls();
// //                             }}
// //                             className={`group relative flex min-h-[66px] w-full items-center gap-3 rounded-2xl border px-2.5 py-2 text-left transition-colors duration-150 ${FOCUS_RING} ${isCurrent
// //                                 ? 'currently-playing border-white/[0.34] bg-white/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
// //                                 : 'border-transparent bg-white/[0.025] hover:border-white/[0.12] hover:bg-white/[0.075]'
// //                               }`}
// //                           >
// //                             {isCurrent && (
// //                               <span
// //                                 aria-hidden="true"
// //                                 className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-white"
// //                               />
// //                             )}

// //                             {/* Channel number */}
// //                             <span
// //                               className={`w-8 shrink-0 text-right text-[13px] tabular-nums ${isCurrent ? 'font-semibold text-white/82' : 'font-medium text-white/38'
// //                                 }`}
// //                             >
// //                               {ch.channelNumber ?? ch.channelNo}
// //                             </span>

// //                             <ChannelLogo src={ch.logo} name={ch.name} size="sm" />

// //                             <span className="min-w-0 flex-1">
// //                               <span className="flex min-w-0 items-center gap-1.5">
// //                                 <span
// //                                   className={`truncate text-[15px] font-medium tracking-[-0.005em] ${isCurrent ? 'text-white' : 'text-white/90 group-hover:text-white'
// //                                     }`}
// //                                 >
// //                                   {ch.name}
// //                                 </span>

// //                                 {ch.isHD && (
// //                                   <span className="shrink-0 rounded border border-white/[0.16] bg-white/[0.06] px-1 text-[10px] font-semibold leading-[15px] text-white/65">
// //                                     HD
// //                                   </span>
// //                                 )}
// //                               </span>

// //                               <span className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[13px] text-white/48">
// //                                 {isCurrent && (
// //                                   <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#7FC8A0]">
// //                                     <span className="h-[6px] w-[6px] rounded-full bg-[#7FC8A0]" />
// //                                     Playing
// //                                     <span className="text-white/32">·</span>
// //                                   </span>
// //                                 )}
// //                                 <span className="truncate">
// //                                   {chNow ? chNow.title : `${ch.language} · ${ch.genre}`}
// //                                 </span>
// //                               </span>

// //                               {chNow && (
// //                                 <span
// //                                   aria-hidden="true"
// //                                   className="mt-1.5 block h-[2px] w-full max-w-[190px] overflow-hidden rounded-full bg-white/10"
// //                                 >
// //                                   <span
// //                                     className={`block h-full rounded-full ${isCurrent ? 'bg-white' : 'bg-white/42'
// //                                       }`}
// //                                     style={{ width: `${progress}%` }}
// //                                   />
// //                                 </span>
// //                               )}
// //                             </span>
// //                           </button>
// //                         );
// //                       })}
// //                     </div>
// //                   )}
// //                 </div>
// //               </aside>
// //             </div>
// //           );

// //           if (!isFullscreen && typeof document !== 'undefined') {
// //             return createPortal(channelGuideDrawer, document.body);
// //           }
// //           return channelGuideDrawer;
// //         })()}
// //     </div>
// //   );
// // };
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Hls from 'hls.js';
import shaka from 'shaka-player';
import {
  CategorySelection,
  Channel,
  EpgSummaryEntry,
  PlaylistSourceId,
  PlaylistSourceInfo,
} from '../types';
import { ChannelLogo } from './ChannelLogo';
import { formatTimeIST, formatRemaining, getProgressPercent } from '../utils/time';

interface VideoPlayerProps {
  channel: Channel | null;
  epgSummary: EpgSummaryEntry | null;
  allChannels: Channel[];
  allEpgSummary: Record<string, EpgSummaryEntry>;
  activeCategory: CategorySelection;
  quickCategories: CategorySelection[];
  favorites: Set<string>;
  recentIds: string[];
  nowMs: number;
  isFavorite: boolean;
  onToggleFavorite: (channelId: string) => void;
  onSelectChannel: (ch: Channel) => void;
  onSelectCategory: (cat: CategorySelection) => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  theaterMode: boolean;
  onToggleTheater: () => void;
  onRefreshTokens: () => Promise<void>;
  onQuickPlayGlobalTest?: () => void;
  activeSourceId?: PlaylistSourceId;
  sources?: PlaylistSourceInfo[];
  onSelectSource?: (sourceId: PlaylistSourceId) => void;
}

interface QualityTrack {
  id: number;
  height: number;
  bandwidth: number;
  active: boolean;
}

interface AudioTrackOption {
  code: string;
  label: string;
}

interface StreamErrorState {
  code?: number;
  httpStatus?: number;
  title: string;
  message: string;
}

interface BrowserMediaCapabilities {
  isBrowserSupported: boolean;
  hasMediaSource: boolean;
  isSecureContext: boolean;
  h264Supported: boolean;
  aacSupported: boolean;
  hevcSupported: boolean;
  ac3Supported: boolean;
  eac3Supported: boolean;
  dashSupported: boolean;
  hlsSupported: boolean;
  clearKeySupported: boolean;
}

type VideoFitMode = 'contain' | 'cover' | 'fill';
type SoundBoostLevel = 100 | 150 | 200 | 300;

const FIT_MODE_META: Record<VideoFitMode, { label: string; short: string }> = {
  contain: { label: 'Original', short: 'Fit' },
  cover: { label: 'Zoom to fill', short: 'Zoom' },
  fill: { label: 'Stretch', short: 'Stretch' },
};

const BOOST_CYCLE: readonly SoundBoostLevel[] = [100, 150, 200, 300];

const OK = '#7FC8A0';
const FAV = '#E5B85C';

const LANG_NAMES: Record<string, string> = {
  hi: 'Hindi', hin: 'Hindi', hindi: 'Hindi',
  en: 'English', eng: 'English', english: 'English',
  ta: 'Tamil', tam: 'Tamil', tamil: 'Tamil',
  te: 'Telugu', tel: 'Telugu', telugu: 'Telugu',
  or: 'Odia', ori: 'Odia', odia: 'Odia', oriya: 'Odia',
  bn: 'Bengali', ben: 'Bengali', bengali: 'Bengali',
  mr: 'Marathi', mar: 'Marathi', marathi: 'Marathi',
  gu: 'Gujarati', guj: 'Gujarati', gujarati: 'Gujarati',
  kn: 'Kannada', kan: 'Kannada', kannada: 'Kannada',
  ml: 'Malayalam', mal: 'Malayalam', malayalam: 'Malayalam',
  pa: 'Punjabi', pan: 'Punjabi', punjabi: 'Punjabi',
  bho: 'Bhojpuri',
  ur: 'Urdu', urd: 'Urdu',
  und: 'Default',
};

function formatAudioLabel(code: string): string {
  const clean = code.trim().toLowerCase();
  const base = clean.split('-')[0];
  if (LANG_NAMES[clean]) return LANG_NAMES[clean];
  if (LANG_NAMES[base]) return LANG_NAMES[base];
  try {
    const display = new Intl.DisplayNames(['en'], { type: 'language' }).of(base);
    if (display && display.toLowerCase() !== base) {
      return display.charAt(0).toUpperCase() + display.slice(1);
    }
  } catch {
    // ignore
  }
  return code.toUpperCase();
}

function isHindiCode(code: string): boolean {
  const c = code.trim().toLowerCase();
  return c === 'hi' || c === 'hin' || c === 'hindi' || c.startsWith('hi-');
}

let polyfillInstalled = false;
let cachedCapabilitiesPromise: Promise<BrowserMediaCapabilities> | null = null;

function isMediaTypeSupported(mimeType: string): boolean {
  if (typeof MediaSource === 'undefined' || typeof MediaSource.isTypeSupported !== 'function') {
    return false;
  }
  try {
    return MediaSource.isTypeSupported(mimeType);
  } catch {
    return false;
  }
}

async function detectClearKeySupport(
  shakaDrmSupport?: shaka.extern.DrmSupportType | null
): Promise<boolean> {
  if (typeof navigator === 'undefined' || typeof navigator.requestMediaKeySystemAccess !== 'function') {
    return Boolean(shakaDrmSupport);
  }
  const configs: MediaKeySystemConfiguration[] = [
    {
      initDataTypes: ['cenc', 'keyids', 'webm'],
      videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.4D401F"' }],
      audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }],
    },
    {
      initDataTypes: ['keyids', 'cenc'],
      videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }],
    },
  ];
  try {
    await navigator.requestMediaKeySystemAccess('org.w3.clearkey', configs);
    return true;
  } catch {
    return Boolean(shakaDrmSupport);
  }
}

function detectBrowserCapabilities(): Promise<BrowserMediaCapabilities> {
  if (cachedCapabilitiesPromise) return cachedCapabilitiesPromise;
  cachedCapabilitiesPromise = (async () => {
    const isBrowserSupported = shaka.Player.isBrowserSupported();
    const hasMediaSource =
      typeof MediaSource !== 'undefined' && typeof MediaSource.isTypeSupported === 'function';
    const isSecureContext = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
    const h264Supported = isMediaTypeSupported('video/mp4; codecs="avc1.4D401F"');
    const aacSupported = isMediaTypeSupported('audio/mp4; codecs="mp4a.40.2"');
    const hevcSupported =
      isMediaTypeSupported('video/mp4; codecs="hvc1.1.6.L93.B0"') ||
      isMediaTypeSupported('video/mp4; codecs="hev1.1.6.L93.B0"');
    const ac3Supported = isMediaTypeSupported('audio/mp4; codecs="ac-3"');
    const eac3Supported = isMediaTypeSupported('audio/mp4; codecs="ec-3"');
    let dashSupported = hasMediaSource;
    let hlsSupported = hasMediaSource;
    let clearKeyFromProbe: shaka.extern.DrmSupportType | null | undefined;
    try {
      const support = await shaka.Player.probeSupport();
      dashSupported = Boolean(support.manifest?.['application/dash+xml'] ?? hasMediaSource);
      hlsSupported = Boolean(
        support.manifest?.['application/x-mpegurl'] ||
        support.manifest?.['application/vnd.apple.mpegurl'] ||
        hasMediaSource
      );
      clearKeyFromProbe = support.drm?.['org.w3.clearkey'];
    } catch {
      // ignore
    }
    const clearKeySupported = await detectClearKeySupport(clearKeyFromProbe);
    return {
      isBrowserSupported,
      hasMediaSource,
      isSecureContext,
      h264Supported,
      aacSupported,
      hevcSupported,
      ac3Supported,
      eac3Supported,
      dashSupported,
      hlsSupported,
      clearKeySupported,
    };
  })();
  return cachedCapabilitiesPromise;
}

function mergeChannelClearKeys(channel: Channel): Record<string, string> {
  const merged: Record<string, string> = { ...(channel.clearKeys || {}) };
  if (channel.drm?.type === 'clearkey' && channel.drm.keyId && channel.drm.key) {
    merged[channel.drm.keyId] = channel.drm.key;
  }
  return merged;
}

type PlaybackEngine = 'hls' | 'shaka' | 'native';
type StreamProxyMode = 'direct' | 'relay' | 'corsproxy';

function choosePlaybackEngine(channel: Channel, hasClearKey: boolean): PlaybackEngine {
  const targetUrl = channel.innerUrl || channel.streamUrl || '';
  const isDash = channel.manifestType === 'mpd' || /\.mpd(\?|#|$)/i.test(targetUrl);
  if (isDash || hasClearKey) {
    return 'shaka';
  }
  const isDirectVideo =
    channel.manifestType === 'direct' || /\.(mp4|mkv|webm|mov|avi|flv)(\?|#|$)/i.test(targetUrl);
  if (!isDirectVideo && Hls.isSupported()) {
    return 'hls';
  }
  return 'native';
}

function canPlayDirectWithQueryToken(channel: Channel): boolean {
  const target = channel.innerUrl || channel.streamUrl || '';
  const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const isHttpStream = /^http:\/\//i.test(target);
  if (isHttpsPage && isHttpStream) return false;
  if (!/^https?:\/\//i.test(target)) return false;
  if (!channel.cookie || !channel.cookie.includes('__hdnea__=')) return false;
  return (
    target.includes('cdn.jio.com') ||
    target.includes('vgcdn.net') ||
    target.includes('sflex.fun')
  );
}

function getInitialProxyMode(channel: Channel): StreamProxyMode {
  if (canPlayDirectWithQueryToken(channel)) {
    return 'direct';
  }
  const target = channel.innerUrl || channel.streamUrl || '';
  const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const isHttpStream = /^http:\/\//i.test(target);
  const needsAuthOrCustomHeaders = Boolean(
    channel.cookie ||
    channel.userAgent ||
    channel.referrer ||
    channel.proxyBase ||
    (channel.headers && Object.keys(channel.headers).length > 0)
  );
  if ((isHttpsPage && isHttpStream) || needsAuthOrCustomHeaders) {
    return 'relay';
  }
  return 'direct';
}

function rewriteUriForProxyMode(
  uri: string,
  channel: Channel,
  mode: StreamProxyMode,
  appendCookieQuery: boolean,
  sourceId?: string
): string {
  if (!/^https?:\/\//i.test(uri)) return uri;
  if (uri.includes('/api/stream-proxy?') || uri.includes('/api/stream?')) return uri;
  if (mode === 'relay' && typeof window !== 'undefined') {
    const srcParam = sourceId ? `&src=${encodeURIComponent(sourceId)}` : '';
    return `${window.location.origin}/api/stream-proxy?ch=${encodeURIComponent(
      channel.id
    )}${srcParam}&url=${encodeURIComponent(uri)}`;
  }
  if (mode === 'corsproxy') {
    if (uri.startsWith('https://corsproxy.io/?')) return uri;
    return `https://corsproxy.io/?url=${encodeURIComponent(uri)}`;
  }

  let target = uri;
  if (
    appendCookieQuery &&
    channel.cookie &&
    !target.includes('__hdnea__=') &&
    (target.includes('cdn.jio.com') || target.includes('vgcdn.net') || target.includes('sflex.fun'))
  ) {
    target += (target.includes('?') ? '&' : '?') + channel.cookie;
  }

  if (channel.proxyBase && !target.startsWith(channel.proxyBase)) {
    return `${channel.proxyBase}${encodeURIComponent(target)}`;
  }
  return target;
}

/* -------------------------------------------------------------------------- */
/* Clean geometric icons                                                       */
/* -------------------------------------------------------------------------- */
const Icon = {
  Close: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  ),
  PiP: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <rect x="11.5" y="11" width="7" height="5.5" rx="1.5" fill="currentColor" stroke="none" />
    </svg>
  ),
  Channels: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  ),
  Star: ({ filled = false, className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" className={className}>
      <path d="M12 2.8l2.85 5.78 6.38.93-4.61 4.5 1.09 6.35L12 17.35l-5.71 3.01 1.09-6.35-4.61-4.5 6.38-.93L12 2.8z" />
    </svg>
  ),
  SoundBoost: ({ active = false, className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M11 5L6.5 9H3.5a1 1 0 00-1 1v4a1 1 0 001 1h3L11 19V5z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 010 7" />
      {active && <path d="M18.5 5.5a9.2 9.2 0 010 13" />}
    </svg>
  ),
  VolumeMute: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M11 5L6.5 9H3.5a1 1 0 00-1 1v4a1 1 0 001 1h3L11 19V5z" fill="currentColor" />
      <path d="M21 9.5l-5 5M16 9.5l5 5" />
    </svg>
  ),
  Play: ({ className = 'w-6 h-6' }) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M7.5 5.2c0-1.15 1.25-1.86 2.24-1.27l10.2 6.13c.96.58.96 1.96 0 2.54l-10.2 6.13c-.99.59-2.24-.12-2.24-1.27V5.2z" />
    </svg>
  ),
  Pause: ({ className = 'w-6 h-6' }) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <rect x="6.2" y="4.8" width="4.2" height="14.4" rx="1.6" />
      <rect x="13.6" y="4.8" width="4.2" height="14.4" rx="1.6" />
    </svg>
  ),
  PrevChannel: ({ className = 'w-5 h-5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M18 6l-7 6 7 6M9 6v12" />
    </svg>
  ),
  NextChannel: ({ className = 'w-5 h-5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M6 6l7 6-7 6M15 6v12" />
    </svg>
  ),
  AudioWave: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
      <path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />
    </svg>
  ),
  Settings: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.6 1.6 0 00.32 1.76l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.6 1.6 0 00-1.76-.32 1.6 1.6 0 00-.97 1.47V21a2 2 0 01-4 0v-.1a1.6 1.6 0 00-1.03-1.47 1.6 1.6 0 00-1.76.32l-.06.06A2 2 0 014.28 16.98l.06-.06a1.6 1.6 0 00.32-1.76 1.6 1.6 0 00-1.47-.97H3a2 2 0 010-4h.1a1.6 1.6 0 001.47-1.03 1.6 1.6 0 00-.32-1.76l-.06-.06A2 2 0 017.02 4.3l.06.06a1.6 1.6 0 001.76.32H9a1.6 1.6 0 00.97-1.47V3a2 2 0 014 0v.1a1.6 1.6 0 00.97 1.47 1.6 1.6 0 001.76-.32l.06-.06a2 2 0 112.83 2.83l-.06.06a1.6 1.6 0 00-.32 1.76V9a1.6 1.6 0 001.47.97H21a2 2 0 010 4h-.1a1.6 1.6 0 00-1.47.97z" />
    </svg>
  ),
  Quality: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="6" width="18" height="12" rx="2.5" />
      <path d="M8 10v4M12 10v4M16 10v4" />
    </svg>
  ),
  AspectFit: ({ mode = 'contain', className = 'w-4 h-4' }: { mode?: VideoFitMode; className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      {mode === 'contain' && <rect x="6.5" y="8" width="11" height="8" rx="1" strokeDasharray="2 1.5" />}
      {mode === 'cover' && <path d="M7 9l-2-2m12 2l2-2M7 15l-2 2m12-2l2 2" />}
      {mode === 'fill' && <path d="M6 12h12M8.5 9.5L6 12l2.5 2.5M15.5 9.5L18 12l-2.5 2.5" />}
    </svg>
  ),
  Fullscreen: ({ active = false, className = 'w-4 h-4' }) =>
    active ? (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
      </svg>
    ) : (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M4 9V5a1 1 0 011-1h4M20 9V5a1 1 0 00-1-1h-4M4 15v4a1 1 0 001 1h4M20 15v4a1 1 0 01-1 1h-4" />
      </svg>
    ),
  Theater: ({ className = 'w-4 h-4' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" className={className}>
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
    </svg>
  ),
  Search: ({ className = 'w-3.5 h-3.5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  ),
  Refresh: ({ className = 'w-3.5 h-3.5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 11a8.1 8.1 0 00-15.5-2M4 5v4h4M4 13a8.1 8.1 0 0015.5 2m.5 4v-4h-4" />
    </svg>
  ),
  Tv: ({ className = 'w-6 h-6' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2.5" y="6" width="19" height="13" rx="3" />
      <path d="M8 3l4 3 4-3" />
    </svg>
  ),
  Check: ({ className = 'w-3.5 h-3.5' }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12l5 5L20 7" />
    </svg>
  ),
};

/* Transparent glass with solid fallback. Same system as the rest of the app. */
const PlayerStyles: React.FC = () => (
  <style>{`
.vp-glass {
  background: rgba(21, 24, 28, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.11);
}
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .vp-glass {
    background: rgba(21, 24, 28, 0.42);
    backdrop-filter: blur(22px) saturate(118%);
    -webkit-backdrop-filter: blur(22px) saturate(118%);
  }
}
@media (prefers-reduced-transparency: reduce) {
  .vp-glass {
    background: rgba(21, 24, 28, 0.9) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}

.vp-sheet { background: rgba(29, 32, 37, 0.97); }
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .vp-sheet {
    background: rgba(29, 32, 37, 0.88);
    backdrop-filter: blur(24px) saturate(118%);
    -webkit-backdrop-filter: blur(24px) saturate(118%);
  }
}
@media (prefers-reduced-transparency: reduce) {
  .vp-sheet {
    background: rgba(29, 32, 37, 0.98) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}

.vp-scroll {
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  touch-action: pan-y;
  scrollbar-width: none;
}
.vp-scroll::-webkit-scrollbar {
  display: none;
}

@keyframes vpFade { from { opacity: 0 } to { opacity: 1 } }
@keyframes vpSlideUp { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: translateY(0) } }
.vp-fade { animation: vpFade .16s ease-out both; }
.vp-slide-up { animation: vpSlideUp .2s cubic-bezier(0.22, 1, 0.36, 1) both; }
@media (prefers-reduced-motion: reduce) {
  .vp-fade, .vp-slide-up { animation: none !important; }
}
`}</style>
);

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  channel,
  epgSummary,
  allChannels,
  allEpgSummary,
  activeCategory,
  quickCategories,
  favorites,
  recentIds,
  nowMs,
  isFavorite,
  onToggleFavorite,
  onSelectChannel,
  onSelectCategory,
  onPrevChannel,
  onNextChannel,
  theaterMode,
  onToggleTheater,
  onRefreshTokens,
  activeSourceId,
  sources,
  onSelectSource,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<shaka.Player | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const activeEngineRef = useRef<PlaybackEngine | null>(null);
  const shakaAttachedRef = useRef(false);
  const capabilitiesRef = useRef<BrowserMediaCapabilities | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const bufferingDebounceTimerRef = useRef<number | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const audioGraphConnectedRef = useRef(false);

  const autoAttemptsRef = useRef(0);
  const hlsMediaRecoveryCountRef = useRef(0);
  const lastVideoTimeRef = useRef(0);
  const lastTimeProgressAtRef = useRef(Date.now());
  const stuckNudgeCountRef = useRef(0);
  const forceAvcOnlyRef = useRef(false);
  const userPausedRef = useRef(false);
  const hindiAppliedForChRef = useRef<string>('');
  const channelRef = useRef<Channel | null>(channel);
  channelRef.current = channel;
  const onRefreshTokensRef = useRef(onRefreshTokens);
  onRefreshTokensRef.current = onRefreshTokens;

  const [playerReady, setPlayerReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [autoplayMutedHint, setAutoplayMutedHint] = useState(false);
  const [soundBoost, setSoundBoost] = useState<SoundBoostLevel>(100);
  const [boostToast, setBoostToast] = useState<string | null>(null);
  const [fitMode, setFitMode] = useState<VideoFitMode>('contain');
  const [fitToast, setFitToast] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideDrawerOpen, setGuideDrawerOpen] = useState(false);
  const [drawerFilter, setDrawerFilter] = useState('');
  const [qualities, setQualities] = useState<QualityTrack[]>([]);
  const [autoQuality, setAutoQuality] = useState(true);
  const [currentResolution, setCurrentResolution] = useState<string>('');
  const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
  const [activeAudioLang, setActiveAudioLang] = useState<string>('');
  const [streamError, setStreamError] = useState<StreamErrorState | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [refreshingTokens, setRefreshingTokens] = useState(false);

  const applySoundBoost = useCallback((boostPercent: SoundBoostLevel) => {
    const video = videoRef.current;
    if (!video) return;
    const multiplier = boostPercent / 100;

    if (multiplier === 1 && !audioGraphConnectedRef.current) {
      return;
    }

    try {
      if (!audioGraphConnectedRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const source = ctx.createMediaElementSource(video);
        const gainNode = ctx.createGain();
        source.connect(gainNode);
        gainNode.connect(ctx.destination);

        audioCtxRef.current = ctx;
        gainNodeRef.current = gainNode;
        audioGraphConnectedRef.current = true;
      }

      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => { });
      }
      if (gainNodeRef.current && audioCtxRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(
          multiplier,
          audioCtxRef.current.currentTime,
          0.03
        );
      }
    } catch {
      // ignore if browser blocks WebAudio on cross-origin stream
    }
  }, []);

  useEffect(() => {
    applySoundBoost(soundBoost);
  }, [soundBoost, applySoundBoost]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => { });
        audioCtxRef.current = null;
        gainNodeRef.current = null;
        audioGraphConnectedRef.current = false;
      }
    };
  }, []);

  const cycleFitMode = useCallback(() => {
    setFitMode((prev) => {
      const next: VideoFitMode =
        prev === 'contain' ? 'cover' : prev === 'cover' ? 'fill' : 'contain';
      setFitToast(FIT_MODE_META[next].label);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!fitToast) return;
    const t = window.setTimeout(() => setFitToast(null), 1300);
    return () => window.clearTimeout(t);
  }, [fitToast]);

  useEffect(() => {
    if (!boostToast) return;
    const t = window.setTimeout(() => setBoostToast(null), 1200);
    return () => window.clearTimeout(t);
  }, [boostToast]);

  const setBufferingDebounced = useCallback((buffering: boolean, delay = 600) => {
    if (bufferingDebounceTimerRef.current) {
      window.clearTimeout(bufferingDebounceTimerRef.current);
      bufferingDebounceTimerRef.current = null;
    }
    if (buffering) {
      bufferingDebounceTimerRef.current = window.setTimeout(() => {
        setIsBuffering(true);
      }, delay);
    } else {
      setIsBuffering(false);
    }
  }, []);

  useEffect(() => {
    autoAttemptsRef.current = 0;
    hlsMediaRecoveryCountRef.current = 0;
    stuckNudgeCountRef.current = 0;
    lastVideoTimeRef.current = 0;
    lastTimeProgressAtRef.current = Date.now();
    forceAvcOnlyRef.current = false;
    userPausedRef.current = false;
    hindiAppliedForChRef.current = '';
    setIsReconnecting(false);
    setBufferingDebounced(false, 0);
  }, [channel?.id, channel?.streamUrl, setBufferingDebounced]);

  const scheduleHideControls = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setShowControls(false);
    }, 3400);
  }, []);

  const cycleSoundBoost = useCallback(() => {
    const video = videoRef.current;
    if (video && video.muted) {
      video.muted = false;
      setAutoplayMutedHint(false);
    }
    setSoundBoost((prev) => {
      const idx = BOOST_CYCLE.indexOf(prev);
      const next = BOOST_CYCLE[(idx + 1) % BOOST_CYCLE.length];
      setBoostToast(`Sound ${next}%`);
      return next;
    });
    scheduleHideControls();
  }, [scheduleHideControls]);

  const selectFitMode = useCallback(
    (mode: VideoFitMode) => {
      setFitMode(mode);
      setFitToast(FIT_MODE_META[mode].label);
      setSettingsOpen(false);
      scheduleHideControls();
    },
    [scheduleHideControls]
  );

  useEffect(() => {
    if (channel?.id) {
      scheduleHideControls();
    }
  }, [channel?.id, scheduleHideControls]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (bufferingDebounceTimerRef.current) window.clearTimeout(bufferingDebounceTimerRef.current);
    };
  }, []);

  const refreshTracksInfo = useCallback(() => {
    const engine = activeEngineRef.current;
    const video = videoRef.current;
    if (engine === 'hls') {
      const hls = hlsRef.current;
      if (!hls) return;
      try {
        const seenQualities = new Map<number, QualityTrack>();
        hls.levels.forEach((lvl, idx) => {
          if (!lvl.height) return;
          const existing = seenQualities.get(lvl.height);
          const bw = lvl.bitrate || 0;
          if (!existing || bw > existing.bandwidth) {
            seenQualities.set(lvl.height, {
              id: idx,
              height: lvl.height,
              bandwidth: bw,
              active: idx === hls.currentLevel || (hls.autoLevelEnabled && idx === hls.loadLevel),
            });
          }
        });
        setQualities(Array.from(seenQualities.values()).sort((a, b) => b.height - a.height));
        const activeIdx = hls.currentLevel >= 0 ? hls.currentLevel : hls.loadLevel;
        const activeLvl = hls.levels[activeIdx];
        if (activeLvl?.height) {
          setCurrentResolution(`${activeLvl.height}p`);
        }
        const audioCodeMap = new Map<string, AudioTrackOption>();
        hls.audioTracks.forEach((t, idx) => {
          const code = (t.lang || t.name || `trk-${idx}`).trim();
          if (!audioCodeMap.has(code)) {
            audioCodeMap.set(code, {
              code,
              label: t.name && !LANG_NAMES[code.toLowerCase()] ? t.name : formatAudioLabel(code),
            });
          }
        });
        const mappedAudio = Array.from(audioCodeMap.values()).sort((a, b) => {
          if (isHindiCode(a.code) && !isHindiCode(b.code)) return -1;
          if (!isHindiCode(a.code) && isHindiCode(b.code)) return 1;
          return a.label.localeCompare(b.label);
        });
        setAudioTracks(mappedAudio);
        const chId = channelRef.current?.id || '';
        const hindiIdx = hls.audioTracks.findIndex((t) => isHindiCode(t.lang || t.name || ''));
        if (hindiIdx >= 0 && chId && hindiAppliedForChRef.current !== chId) {
          hindiAppliedForChRef.current = chId;
          if (hls.audioTrack !== hindiIdx) {
            hls.audioTrack = hindiIdx;
          }
          setActiveAudioLang(hls.audioTracks[hindiIdx].lang || hls.audioTracks[hindiIdx].name || '');
          return;
        }
        const activeHlsAudio = hls.audioTracks[hls.audioTrack];
        if (activeHlsAudio) {
          setActiveAudioLang(activeHlsAudio.lang || activeHlsAudio.name || '');
        } else if (mappedAudio.length > 0) {
          setActiveAudioLang(mappedAudio[0].code);
        }
      } catch {
        // ignore
      }
      return;
    }
    const player = playerRef.current;
    if (!player || engine !== 'shaka') return;
    try {
      const variants = player.getVariantTracks();
      const activeTrack = variants.find((v) => v.active);
      if (
        activeTrack &&
        (activeTrack.videoCodec || '').toLowerCase().match(/^(hvc1|hev1)/) &&
        video &&
        video.readyState >= 2 &&
        video.videoWidth === 0
      ) {
        const avcFallback = variants.find((t) =>
          (t.videoCodec || '').toLowerCase().startsWith('avc')
        );
        if (avcFallback) {
          forceAvcOnlyRef.current = true;
          player.selectVariantTrack(avcFallback, true);
          return;
        }
      }
      const seenQualities = new Map<number, QualityTrack>();
      for (const v of variants) {
        if (!v.height) continue;
        const existing = seenQualities.get(v.height);
        if (!existing || v.bandwidth > existing.bandwidth) {
          seenQualities.set(v.height, {
            id: v.id,
            height: v.height,
            bandwidth: v.bandwidth,
            active: v.active,
          });
        }
      }
      const sorted = Array.from(seenQualities.values()).sort((a, b) => b.height - a.height);
      setQualities(sorted);
      if (activeTrack && activeTrack.height) {
        setCurrentResolution(`${activeTrack.height}p`);
      }
      const rawLangs = Array.from(new Set(player.getAudioLanguages().filter(Boolean)));
      const mappedAudio: AudioTrackOption[] = rawLangs.map((code) => ({
        code,
        label: formatAudioLabel(code),
      }));
      mappedAudio.sort((a, b) => {
        if (isHindiCode(a.code) && !isHindiCode(b.code)) return -1;
        if (!isHindiCode(a.code) && isHindiCode(b.code)) return 1;
        return a.label.localeCompare(b.label);
      });
      setAudioTracks(mappedAudio);
      const chId = channelRef.current?.id || '';
      const hindiOption = mappedAudio.find((a) => isHindiCode(a.code));
      if (hindiOption && chId && hindiAppliedForChRef.current !== chId) {
        hindiAppliedForChRef.current = chId;
        if (activeTrack?.language !== hindiOption.code) {
          player.selectAudioLanguage(hindiOption.code);
          setActiveAudioLang(hindiOption.code);
          return;
        }
      }
      if (activeTrack?.language) {
        setActiveAudioLang(activeTrack.language);
      } else if (mappedAudio.length > 0) {
        setActiveAudioLang(mappedAudio[0].code);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!polyfillInstalled) {
      shaka.polyfill.installAll();
      polyfillInstalled = true;
    }
    const video = videoRef.current;
    if (!video) return;
    const player = new shaka.Player();
    playerRef.current = player;
    let mounted = true;
    setPlayerReady(true);

    const triggerSilentRecovery = (reasonHttp?: number, isCodecIssue = false) => {
      if (!mounted) return;
      if (isCodecIssue) {
        forceAvcOnlyRef.current = true;
      }
      if (autoAttemptsRef.current < 3) {
        autoAttemptsRef.current += 1;
        const attempt = autoAttemptsRef.current;
        setIsReconnecting(true);
        setBufferingDebounced(true, 0);
        setStreamError(null);
        const activeCh = channelRef.current;
        const needsTokenRefresh =
          Boolean(activeCh?.cookie) &&
          (reasonHttp === 403 || reasonHttp === 401 || attempt === 2);
        window.setTimeout(() => {
          if (!mounted) return;
          if (needsTokenRefresh) {
            onRefreshTokensRef
              .current()
              .catch(() => { })
              .finally(() => {
                if (mounted) setRetryCount((c) => c + 1);
              });
          } else {
            setRetryCount((c) => c + 1);
          }
        }, attempt * 500);
        return;
      }
      setBufferingDebounced(false, 0);
      setIsReconnecting(false);
      setStreamError({
        httpStatus: reasonHttp,
        title: 'Stream paused',
        message: 'The live stream was interrupted.',
      });
    };

    const onErrorEvent = (event: Event) => {
      if (!mounted || activeEngineRef.current !== 'shaka') return;
      const detail = (event as CustomEvent).detail as {
        severity?: number;
        code?: number;
        data?: unknown[];
      };
      const httpStatus =
        detail?.code === 1001 && Array.isArray(detail.data)
          ? Number(detail.data[1])
          : undefined;
      if (detail?.code === 3016) {
        try {
          const variants = player.getVariantTracks();
          const avcTrack = variants.find((t) =>
            (t.videoCodec || '').toLowerCase().startsWith('avc')
          );
          if (avcTrack && !forceAvcOnlyRef.current) {
            forceAvcOnlyRef.current = true;
            player.configure({ preferredVideoCodecs: ['avc1'] });
            player.selectVariantTrack(avcTrack, true);
            video.play().catch(() => { });
            return;
          }
        } catch {
          // ignore
        }
        triggerSilentRecovery(httpStatus, true);
        return;
      }
      if (detail && detail.severity === shaka.util.Error.Severity.CRITICAL) {
        triggerSilentRecovery(httpStatus, false);
      }
    };

    const onBuffering = (event: Event) => {
      if (!mounted || activeEngineRef.current !== 'shaka') return;
      const detail = (event as CustomEvent).detail;
      const buffering = Boolean(detail?.buffering);
      setBufferingDebounced(buffering, buffering ? 600 : 0);
      if (!buffering) {
        setIsReconnecting(false);
      }
    };

    const onAdaptation = () => {
      if (mounted && activeEngineRef.current === 'shaka') refreshTracksInfo();
    };

    player.addEventListener('error', onErrorEvent);
    player.addEventListener('buffering', onBuffering);
    player.addEventListener('adaptation', onAdaptation);
    player.addEventListener('trackschanged', onAdaptation);

    const onPlay = () => {
      if (!mounted) return;
      setIsPlaying(true);
      setIsReconnecting(false);
      lastTimeProgressAtRef.current = Date.now();
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => { });
      }
    };

    const onPlaying = () => {
      if (!mounted) return;
      setIsPlaying(true);
      setBufferingDebounced(false, 0);
      setIsReconnecting(false);
      lastTimeProgressAtRef.current = Date.now();
      stuckNudgeCountRef.current = 0;
    };

    const onTimeUpdate = () => {
      if (!mounted || !video) return;
      if (Math.abs(video.currentTime - lastVideoTimeRef.current) > 0.05) {
        lastVideoTimeRef.current = video.currentTime;
        lastTimeProgressAtRef.current = Date.now();
        stuckNudgeCountRef.current = 0;
        setBufferingDebounced(false, 0);
      }
    };

    const onPause = () => {
      if (!mounted) return;
      setIsPlaying(false);
    };

    const onStalledOrWaiting = () => {
      if (!mounted || userPausedRef.current) return;
      setBufferingDebounced(true, 800);
    };

    const onLoadedMetadata = () => {
      if (!mounted || !video) return;
      window.setTimeout(() => {
        if (!mounted || !videoRef.current) return;
        if (
          videoRef.current.readyState >= 2 &&
          videoRef.current.videoWidth === 0 &&
          !forceAvcOnlyRef.current
        ) {
          if (activeEngineRef.current === 'hls' && hlsRef.current) {
            hlsRef.current.swapAudioCodec();
            hlsRef.current.recoverMediaError();
          } else {
            triggerSilentRecovery(undefined, true);
          }
        }
      }, 1600);
    };

    const onVideoError = () => {
      if (!mounted) return;
      if (
        activeEngineRef.current === 'hls' &&
        hlsRef.current &&
        hlsMediaRecoveryCountRef.current < 2
      ) {
        hlsMediaRecoveryCountRef.current += 1;
        if (hlsMediaRecoveryCountRef.current === 2) {
          hlsRef.current.swapAudioCodec();
        }
        hlsRef.current.recoverMediaError();
        return;
      }
      triggerSilentRecovery(undefined, true);
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('pause', onPause);
    video.addEventListener('waiting', onStalledOrWaiting);
    video.addEventListener('stalled', onStalledOrWaiting);
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('error', onVideoError);

    return () => {
      mounted = false;
      video.removeEventListener('play', onPlay);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('waiting', onStalledOrWaiting);
      video.removeEventListener('stalled', onStalledOrWaiting);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('error', onVideoError);
      player.removeEventListener('error', onErrorEvent);
      player.removeEventListener('buffering', onBuffering);
      player.removeEventListener('adaptation', onAdaptation);
      player.removeEventListener('trackschanged', onAdaptation);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      shakaAttachedRef.current = false;
      player.destroy().catch(() => { });
      playerRef.current = null;
    };
  }, [refreshTracksInfo, setBufferingDebounced]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const video = videoRef.current;
      const engine = activeEngineRef.current;
      if (!video || !channel || streamError || userPausedRef.current || !engine) return;
      const now = Date.now();
      const stuckMs = now - lastTimeProgressAtRef.current;
      if (stuckMs > 8000 && !video.paused) {
        lastTimeProgressAtRef.current = now;
        stuckNudgeCountRef.current += 1;
        if (engine === 'hls' && hlsRef.current) {
          try {
            const current = video.currentTime;
            let hasBufferAhead = false;
            for (let i = 0; i < video.buffered.length; i++) {
              if (video.buffered.start(i) <= current && current < video.buffered.end(i) - 0.2) {
                hasBufferAhead = true;
                break;
              }
            }
            if (!hasBufferAhead && hlsRef.current.liveSyncPosition) {
              video.currentTime = hlsRef.current.liveSyncPosition;
            }
            hlsRef.current.startLoad();
          } catch {
            // ignore
          }
        } else if (engine === 'shaka' && playerRef.current) {
          try {
            const range = playerRef.current.seekRange();
            if (range.end > 0 && range.end - video.currentTime > 15) {
              video.currentTime = Math.max(range.start, range.end - 3);
            }
          } catch {
            // ignore
          }
        }
        video.play().catch(() => { });
      }
    }, 1500);
    return () => window.clearInterval(interval);
  }, [channel, streamError]);

  useEffect(() => {
    const shakaPlayer = playerRef.current;
    const video = videoRef.current;
    if (!playerReady || !shakaPlayer || !video || !channel) return;
    if (!channel.streamUrl) {
      setBufferingDebounced(false, 0);
      setStreamError({
        title: 'Channel is offline',
        message: 'This channel has no stream source set.',
      });
      return;
    }
    let cancelled = false;
    setStreamError(null);
    setBufferingDebounced(true, 300);
    setQualities([]);
    setCurrentResolution('');
    setAudioTracks([]);
    setAutoQuality(true);
    setSettingsOpen(false);
    setAutoplayMutedHint(false);
    lastTimeProgressAtRef.current = Date.now();
    stuckNudgeCountRef.current = 0;
    hlsMediaRecoveryCountRef.current = 0;

    const activeChannel: Channel = channel;
    const clearKeys = mergeChannelClearKeys(activeChannel);
    const hasClearKey = Object.keys(clearKeys).length > 0;
    const targetEngine = choosePlaybackEngine(activeChannel, hasClearKey);

    const tearDownActiveEngines = async () => {
      if (hlsRef.current) {
        try {
          hlsRef.current.destroy();
        } catch {
          // ignore
        }
        hlsRef.current = null;
      }
      if (shakaAttachedRef.current) {
        try {
          await shakaPlayer.unload();
        } catch {
          // ignore
        }
      }
    };

    const attemptAutoplay = async () => {
      if (cancelled || userPausedRef.current) return;
      video.volume = 1;
      try {
        video.muted = false;
        await video.play();
        setAutoplayMutedHint(false);
      } catch {
        try {
          video.muted = true;
          await video.play();
          setAutoplayMutedHint(true);
        } catch {
          // ignore
        }
      }
    };

    const triedModes = new Set<StreamProxyMode>();

    const getNextProxyMode = (currentMode: StreamProxyMode): StreamProxyMode | null => {
      if (currentMode === 'direct') {
        if (!triedModes.has('relay')) return 'relay';
        if (!triedModes.has('corsproxy')) return 'corsproxy';
        return null;
      }
      if (currentMode === 'relay') {
        if (canPlayDirectWithQueryToken(activeChannel) && !triedModes.has('direct')) return 'direct';
        if (!triedModes.has('corsproxy')) return 'corsproxy';
        return null;
      }
      return null;
    };

    const handleLoadFailure = async (
      proxyMode: StreamProxyMode,
      httpStatus?: number,
      shakaCode?: number
    ) => {
      if (cancelled) return;
      const nextProxy = getNextProxyMode(proxyMode);
      if (nextProxy) {
        const useQueryCookie = nextProxy === 'direct' && canPlayDirectWithQueryToken(activeChannel);
        await loadWithEngine(useQueryCookie, nextProxy);
        return;
      }
      if (autoAttemptsRef.current < 3) {
        autoAttemptsRef.current += 1;
        const attempt = autoAttemptsRef.current;
        setIsReconnecting(true);
        if (channel.cookie && (httpStatus === 403 || httpStatus === 401 || attempt === 2)) {
          await onRefreshTokensRef.current().catch(() => { });
        }
        if (!cancelled) {
          window.setTimeout(() => {
            if (!cancelled) setRetryCount((c) => c + 1);
          }, attempt * 500);
        }
        return;
      }
      setBufferingDebounced(false, 0);
      setIsReconnecting(false);
      setStreamError({
        code: shakaCode,
        httpStatus,
        title: 'Channel not reachable',
        message: 'The live feed could not be reached right now.',
      });
    };

    const loadWithEngine = async (appendCookieQuery: boolean, proxyMode: StreamProxyMode) => {
      triedModes.add(proxyMode);
      await tearDownActiveEngines();
      if (cancelled) return;
      const rawTarget = channel.proxyBase ? channel.innerUrl : channel.streamUrl;
      const resolvedTarget =
        proxyMode === 'direct'
          ? rewriteUriForProxyMode(rawTarget, activeChannel, 'direct', appendCookieQuery, activeSourceId)
          : rawTarget;

      if (targetEngine === 'hls') {
        activeEngineRef.current = 'hls';
        const BaseLoader = Hls.DefaultConfig.loader;
        class ProxyAwareHlsLoader extends BaseLoader {
          load(
            context: Parameters<InstanceType<typeof BaseLoader>['load']>[0],
            config: Parameters<InstanceType<typeof BaseLoader>['load']>[1],
            callbacks: Parameters<InstanceType<typeof BaseLoader>['load']>[2]
          ) {
            const rewrittenUrl = rewriteUriForProxyMode(
              context.url,
              activeChannel,
              proxyMode,
              appendCookieQuery,
              activeSourceId
            );
            super.load({ ...context, url: rewrittenUrl }, config, callbacks);
          }
        }

        const hls = new Hls({
          lowLatencyMode: true,
          liveSyncDurationCount: 3,
          liveMaxLatencyDurationCount: 8,
          maxBufferLength: 12,
          maxMaxBufferLength: 24,
          backBufferLength: 10,
          maxBufferHole: 0.5,
          highBufferWatchdogPeriod: 2,
          nudgeMaxRetry: 10,
          manifestLoadingMaxRetry: 4,
          manifestLoadingRetryDelay: 800,
          levelLoadingMaxRetry: 4,
          levelLoadingRetryDelay: 800,
          fragLoadingMaxRetry: 6,
          fragLoadingRetryDelay: 800,
          enableWorker: true,
          startFragPrefetch: true,
          loader: ProxyAwareHlsLoader as unknown as typeof Hls.DefaultConfig.loader,
        });

        hlsRef.current = hls;

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (cancelled || hlsRef.current !== hls) return;
          autoAttemptsRef.current = 0;
          lastTimeProgressAtRef.current = Date.now();
          refreshTracksInfo();
          setBufferingDebounced(false, 0);
          setIsReconnecting(false);
          attemptAutoplay();
        });

        hls.on(Hls.Events.LEVEL_SWITCHED, () => {
          if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
        });

        hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
          if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
        });

        hls.on(Hls.Events.AUDIO_TRACK_SWITCHED, () => {
          if (!cancelled && hlsRef.current === hls) refreshTracksInfo();
        });

        hls.on(Hls.Events.ERROR, (_evt, data) => {
          if (cancelled || hlsRef.current !== hls) return;
          if (!data.fatal) {
            if (
              data.details === Hls.ErrorDetails.BUFFER_ADD_CODEC_ERROR &&
              hlsMediaRecoveryCountRef.current < 2
            ) {
              hlsMediaRecoveryCountRef.current += 1;
              hls.swapAudioCodec();
              hls.recoverMediaError();
            }
            return;
          }
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            if (hlsMediaRecoveryCountRef.current < 2) {
              hlsMediaRecoveryCountRef.current += 1;
              if (hlsMediaRecoveryCountRef.current === 2) {
                hls.swapAudioCodec();
              }
              hls.recoverMediaError();
              return;
            }
          }
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();
          }
          const httpStatus = data.response?.code ? Number(data.response.code) : undefined;
          handleLoadFailure(proxyMode, httpStatus).catch(() => { });
        });

        hls.attachMedia(video);
        hls.loadSource(rawTarget);
        return;
      }

      if (targetEngine === 'shaka') {
        activeEngineRef.current = 'shaka';
        let caps: BrowserMediaCapabilities | null = capabilitiesRef.current;
        try {
          caps = await detectBrowserCapabilities();
          capabilitiesRef.current = caps;
          if (cancelled) return;
          if (!shakaAttachedRef.current) {
            await shakaPlayer.attach(video);
            shakaAttachedRef.current = true;
          }
          if (cancelled) return;
          await shakaPlayer.unload();
          if (cancelled) return;
          shakaPlayer.resetConfiguration();
          const netEngine = shakaPlayer.getNetworkingEngine();
          if (netEngine) {
            netEngine.clearAllRequestFilters();
            netEngine.clearAllResponseFilters();
            netEngine.registerRequestFilter((type, request) => {
              const reqType = shaka.net.NetworkingEngine.RequestType;
              if (
                type !== reqType.MANIFEST &&
                type !== reqType.SEGMENT &&
                type !== reqType.KEY
              ) {
                return;
              }
              request.uris = request.uris.map((uri) =>
                rewriteUriForProxyMode(uri, channel, proxyMode, appendCookieQuery, activeSourceId)
              );
            });
            netEngine.registerResponseFilter((type, response) => {
              if (type !== shaka.net.NetworkingEngine.RequestType.MANIFEST) return;
              const finalUrl = response.headers['x-final-url'] || response.headers['X-Final-Url'];
              if (finalUrl) {
                response.uri = finalUrl;
              } else if (channel.manifestType === 'mpd' && channel.innerUrl) {
                response.uri = channel.innerUrl;
              }
            });
          }
          const retryParameters: shaka.extern.RetryParameters = {
            maxAttempts: 4,
            baseDelay: 400,
            backoffFactor: 1.5,
            fuzzFactor: 0.3,
            timeout: 16000,
            stallTimeout: 10000,
            connectionTimeout: 10000,
          };
          const preferredVideoCodecs =
            !caps.hevcSupported || forceAvcOnlyRef.current ? ['avc1'] : [];
          const preferredAudioCodecs =
            caps.ac3Supported || caps.eac3Supported ? [] : ['mp4a.40.2', 'mp4a.40.5'];
          shakaPlayer.configure({
            drm: {
              clearKeys,
            },
            preferredAudioLanguage: 'hi',
            preferredVideoCodecs,
            preferredAudioCodecs,
            abr: {
              enabled: true,
              defaultBandwidthEstimate: 2_600_000,
            },
            streaming: {
              bufferingGoal: 15,
              rebufferingGoal: 1.5,
              segmentPrefetchLimit: 2,
              stallEnabled: true,
              stallThreshold: 2.0,
              gapDetectionThreshold: 0.3,
              gapJumpTimerTime: 0.3,
              allowMediaSourceRecoveries: true,
              ignoreTextStreamFailures: true,
              alwaysStreamText: false,
              retryParameters,
            },
            manifest: {
              dash: {
                ignoreMinBufferTime: true,
                autoCorrectDrift: true,
              },
              hls: {
                ignoreTextStreamFailures: true,
              },
              retryParameters,
            },
          });
          await shakaPlayer.load(resolvedTarget);
          if (cancelled) return;
          autoAttemptsRef.current = 0;
          lastTimeProgressAtRef.current = Date.now();
          refreshTracksInfo();
          setBufferingDebounced(false, 0);
          setIsReconnecting(false);
          await attemptAutoplay();
        } catch (err: unknown) {
          if (cancelled) return;
          const shakaErr = err as { code?: number; data?: unknown[] };
          const httpStatus =
            shakaErr?.code === 1001 && Array.isArray(shakaErr.data)
              ? Number(shakaErr.data[1])
              : undefined;
          await handleLoadFailure(proxyMode, httpStatus, shakaErr?.code);
        }
        return;
      }

      activeEngineRef.current = 'native';
      video.src = rewriteUriForProxyMode(
        rawTarget,
        channel,
        proxyMode,
        appendCookieQuery,
        activeSourceId
      );
      autoAttemptsRef.current = 0;
      lastTimeProgressAtRef.current = Date.now();
      setBufferingDebounced(false, 0);
      setIsReconnecting(false);
      await attemptAutoplay();
    };

    const initialProxyMode = getInitialProxyMode(channel);
    const initialAppendCookie =
      initialProxyMode === 'direct' && canPlayDirectWithQueryToken(channel);
    loadWithEngine(initialAppendCookie, initialProxyMode).catch(() => { });

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        try {
          hlsRef.current.destroy();
        } catch {
          // ignore
        }
        hlsRef.current = null;
      }
    };
  }, [
    playerReady,
    channel?.id,
    channel?.streamUrl,
    retryCount,
    refreshTracksInfo,
    setBufferingDebounced,
    activeSourceId,
  ]);

  useEffect(() => {
    const unlockOrientation = () => {
      try {
        const orientation = (
          screen as Screen & { orientation?: { unlock?: () => void } }
        ).orientation;
        orientation?.unlock?.();
      } catch {
        // ignore
      }
    };

    const onFs = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element;
        msFullscreenElement?: Element;
      };
      const isFs = Boolean(
        document.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement
      );
      setIsFullscreen(isFs);
      if (!isFs) {
        unlockOrientation();
      }
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    document.addEventListener('MSFullscreenChange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      document.removeEventListener('MSFullscreenChange', onFs);
      unlockOrientation();
    };
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      video.play().catch(() => { });
    } else {
      userPausedRef.current = true;
      video.pause();
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  const unmuteVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    video.volume = 1;
    setAutoplayMutedHint(false);
    scheduleHideControls();
  }, [scheduleHideControls]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    const video = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!el && !video) return;

    const doc = document as Document & {
      webkitFullscreenElement?: Element;
      msFullscreenElement?: Element;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const orientation = (
      screen as Screen & {
        orientation?: {
          lock?: (orientation: 'landscape' | 'landscape-primary') => Promise<void>;
          unlock?: () => void;
        };
      }
    ).orientation;

    const currentlyFs = Boolean(
      document.fullscreenElement || doc.webkitFullscreenElement || doc.msFullscreenElement
    );

    try {
      if (!currentlyFs) {
        let entered = false;
        if (el?.requestFullscreen) {
          await el.requestFullscreen();
          entered = true;
        } else if (el?.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
          entered = true;
        } else if (video?.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
          entered = true;
        }

        if (entered && orientation?.lock) {
          try {
            await orientation.lock('landscape');
          } catch {
            // ignore
          }
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        try {
          orientation?.unlock?.();
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  const handleVideoSurfaceClick = useCallback(
    (e: React.MouseEvent<HTMLVideoElement>) => {
      const isTouchDevice =
        (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) ||
        window.innerWidth < 768;
      if (isTouchDevice) {
        if (showControls || settingsOpen) {
          setSettingsOpen(false);
          setShowControls(false);
        } else {
          scheduleHideControls();
        }
      } else {
        e.preventDefault();
        togglePlay();
      }
    },
    [showControls, settingsOpen, scheduleHideControls, togglePlay]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        cycleFitMode();
      } else if (e.key === 'Escape' && settingsOpen) {
        e.preventDefault();
        setSettingsOpen(false);
      }
    };
    const onRemotePlayPause = () => togglePlay();
    const onRemoteMute = () => cycleSoundBoost();
    const onRemoteFullscreen = () => toggleFullscreen();
    const onWakeOsd = () => scheduleHideControls();
    const onRemoteBack = (e: Event) => {
      if (guideDrawerOpen) {
        e.preventDefault();
        setGuideDrawerOpen(false);
        return;
      }
      if (settingsOpen) {
        e.preventDefault();
        setSettingsOpen(false);
        return;
      }
      if (document.fullscreenElement && document.exitFullscreen) {
        e.preventDefault();
        document.exitFullscreen().catch(() => { });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('snv-tv-playpause', onRemotePlayPause);
    window.addEventListener('snv-tv-mute', onRemoteMute);
    window.addEventListener('snv-tv-fullscreen', onRemoteFullscreen);
    window.addEventListener('snv-tv-wake-osd', onWakeOsd);
    window.addEventListener('snv-tv-back', onRemoteBack);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('snv-tv-playpause', onRemotePlayPause);
      window.removeEventListener('snv-tv-mute', onRemoteMute);
      window.removeEventListener('snv-tv-fullscreen', onRemoteFullscreen);
      window.removeEventListener('snv-tv-wake-osd', onWakeOsd);
      window.removeEventListener('snv-tv-back', onRemoteBack);
    };
  }, [togglePlay, cycleSoundBoost, toggleFullscreen, cycleFitMode, scheduleHideControls, guideDrawerOpen, settingsOpen]);

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // ignore
    }
  };

  const jumpToLive = () => {
    const video = videoRef.current;
    if (!video) return;
    userPausedRef.current = false;
    if (activeEngineRef.current === 'hls' && hlsRef.current) {
      const syncPos = hlsRef.current.liveSyncPosition;
      if (typeof syncPos === 'number' && Number.isFinite(syncPos)) {
        video.currentTime = syncPos;
      } else if (video.seekable.length > 0) {
        video.currentTime = Math.max(0, video.seekable.end(video.seekable.length - 1) - 2);
      }
      video.play().catch(() => { });
      scheduleHideControls();
      return;
    }
    const player = playerRef.current;
    if (!player) return;
    const range = player.seekRange();
    if (range.end > 0) {
      video.currentTime = Math.max(range.start, range.end - 2);
      video.play().catch(() => { });
    }
    scheduleHideControls();
  };

  const selectQuality = (trackId: number | 'auto') => {
    if (activeEngineRef.current === 'hls' && hlsRef.current) {
      const hls = hlsRef.current;
      if (trackId === 'auto') {
        hls.currentLevel = -1;
        setAutoQuality(true);
      } else {
        hls.currentLevel = trackId;
        const lvl = hls.levels[trackId];
        setAutoQuality(false);
        if (lvl?.height) {
          setCurrentResolution(`${lvl.height}p`);
        }
      }
      setSettingsOpen(false);
      scheduleHideControls();
      return;
    }
    const player = playerRef.current;
    if (!player) return;
    if (trackId === 'auto') {
      player.configure({ abr: { enabled: true } });
      setAutoQuality(true);
    } else {
      player.configure({ abr: { enabled: false } });
      const track = player.getVariantTracks().find((t) => t.id === trackId);
      if (track) {
        player.selectVariantTrack(track, true);
        setAutoQuality(false);
        setCurrentResolution(`${track.height}p`);
      }
    }
    setSettingsOpen(false);
    scheduleHideControls();
  };

  const selectAudioLanguage = (lang: string) => {
    if (activeEngineRef.current === 'hls' && hlsRef.current) {
      const hls = hlsRef.current;
      const idx = hls.audioTracks.findIndex(
        (t) => (t.lang || t.name || '').toLowerCase() === lang.toLowerCase()
      );
      if (idx >= 0) {
        hls.audioTrack = idx;
        setActiveAudioLang(lang);
      }
      setSettingsOpen(false);
      scheduleHideControls();
      return;
    }
    const player = playerRef.current;
    if (!player) return;
    player.selectAudioLanguage(lang);
    setActiveAudioLang(lang);
    setSettingsOpen(false);
    scheduleHideControls();
  };

  const handleRefreshAndRetry = async () => {
    setRefreshingTokens(true);
    autoAttemptsRef.current = 0;
    try {
      await onRefreshTokens();
      setRetryCount((c) => c + 1);
    } finally {
      setRefreshingTokens(false);
    }
  };

  const drawerChannels = useMemo(() => {
    const q = drawerFilter.trim().toLowerCase();
    let list: Channel[];
    if (q) {
      list = allChannels.filter(
        (ch) =>
          ch.name.toLowerCase().includes(q) ||
          String(ch.channelNumber ?? ch.channelNo).includes(q) ||
          ch.id === q ||
          allEpgSummary[ch.id]?.now?.title.toLowerCase().includes(q)
      );
    } else if (activeCategory.type === 'all') {
      list = allChannels;
    } else if (activeCategory.type === 'favorites') {
      list = allChannels.filter((c) => favorites.has(c.id));
    } else if (activeCategory.type === 'recent') {
      list = recentIds
        .map((id) => allChannels.find((c) => c.id === id))
        .filter((c): c is Channel => Boolean(c));
    } else if (activeCategory.type === 'language') {
      list = allChannels.filter((c) => c.language === activeCategory.value);
    } else {
      list = allChannels.filter((c) => c.genre === activeCategory.value);
    }
    return list.slice(0, 80);
  }, [allChannels, allEpgSummary, activeCategory, favorites, recentIds, drawerFilter]);

  const nowProg = epgSummary?.now || null;
  const progressPct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
  const osdVisible =
    showControls || !isPlaying || Boolean(streamError) || guideDrawerOpen || settingsOpen;

  const FOCUS_RING =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/85';

  const iconBtn = (active = false) =>
    `flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-150 ${FOCUS_RING} ${active ? 'bg-white text-[#1D2025]' : 'text-white/85 hover:bg-white/[0.14] hover:text-white'
    }`;

  const objectFitClass =
    fitMode === 'cover' ? 'object-cover' : fitMode === 'fill' ? 'object-fill' : 'object-contain';

  const menuRow = (selected: boolean) =>
    `flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-[14px] transition-colors duration-150 active:scale-[0.99] ${FOCUS_RING} ${selected
      ? 'bg-white font-semibold text-[#1D2025]'
      : 'font-medium text-white/85 hover:bg-white/[0.09] hover:text-white'
    }`;

  return (
    <div
      ref={containerRef}
      data-nav-zone="player"
      data-player-surface="true"
      data-nav-focusable="true"
      tabIndex={0}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying && !settingsOpen && !guideDrawerOpen) {
          setShowControls(false);
        }
      }}
      className={`relative w-full select-none overflow-hidden bg-black ${isFullscreen
          ? 'fixed inset-0 z-50 h-[100dvh] w-[100vw] rounded-none'
          : theaterMode
            ? 'aspect-video max-h-[72dvh] border-y border-white/[0.10] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] lg:rounded-2xl lg:border'
            : 'aspect-video max-h-[58dvh] border-y border-white/[0.10] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] lg:rounded-2xl lg:border'
        }`}
    >
      <PlayerStyles />

      <video
        ref={videoRef}
        playsInline
        crossOrigin="anonymous"
        onClick={handleVideoSurfaceClick}
        style={{ objectFit: fitMode, objectPosition: 'center' }}
        className={`absolute inset-0 h-full w-full max-h-none max-w-none cursor-pointer bg-black ${objectFitClass}`}
      />

      {/* Empty state */}
      {!channel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#121214] p-4 text-center">
          <div className="vp-glass mb-3 flex h-12 w-12 items-center justify-center rounded-2xl">
            <Icon.Tv className="h-6 w-6 text-white/70" />
          </div>
          <p className="text-[14px] font-medium text-white/85">Pick a channel to start watching</p>
        </div>
      )}

      {/* Screen fit / Sound toast */}
      {(fitToast || boostToast) && (
        <div className="pointer-events-none absolute left-1/2 top-14 z-30 -translate-x-1/2">
          <div className="vp-glass rounded-full px-3.5 py-1.5 text-[12px] font-semibold text-white">
            {boostToast || fitToast}
          </div>
        </div>
      )}

      {/* Tuning pill */}
      {channel && (isBuffering || isReconnecting) && !streamError && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="vp-glass flex items-center gap-2.5 rounded-full px-4 py-2">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/25 border-t-white" />
            <span className="text-[13px] font-medium text-white">
              {isReconnecting ? 'Reconnecting' : `Tuning ${channel.name}`}
            </span>
          </div>
        </div>
      )}

      {/* Unmute hint */}
      {autoplayMutedHint && isPlaying && !streamError && (
        <button
          type="button"
          onClick={unmuteVideo}
          className={`absolute right-3 top-14 z-20 flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-[#1D2025] shadow-[0_10px_28px_-12px_rgba(0,0,0,0.8)] sm:right-5 sm:top-16 ${FOCUS_RING}`}
        >
          <Icon.VolumeMute className="h-4 w-4" />
          Tap for sound
        </button>
      )}

      {/* Error card */}
      {channel && streamError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4">
          <div className="vp-sheet w-full max-w-[330px] rounded-2xl border border-white/[0.12] p-5 text-center shadow-[0_24px_64px_-28px_rgba(0,0,0,0.95)]">
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-white">
              {streamError.title}
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/55">{streamError.message}</p>

            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  autoAttemptsRef.current = 0;
                  if (channel.cookie) {
                    handleRefreshAndRetry();
                  } else {
                    setRetryCount((c) => c + 1);
                  }
                }}
                disabled={refreshingTokens}
                className={`inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-[#1D2025] transition-opacity hover:opacity-90 disabled:opacity-60 ${FOCUS_RING}`}
              >
                <Icon.Refresh className={`h-3.5 w-3.5 ${refreshingTokens ? 'animate-spin' : ''}`} />
                {refreshingTokens ? 'Retrying' : 'Try again'}
              </button>

              <button
                type="button"
                onClick={onNextChannel}
                className={`inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-4 text-[13px] font-medium text-white transition-colors hover:bg-white/[0.12] ${FOCUS_RING}`}
              >
                Next channel
                <Icon.NextChannel className="h-3.5 w-3.5" />
              </button>
            </div>

            {onSelectSource && sources && sources.length > 1 && (
              <div className="mt-4 border-t border-white/[0.08] pt-3">
                <p className="mb-2 text-[12px] text-white/42">Try another server</p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {sources
                    .filter((s) => s.id !== activeSourceId && s.ok)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectSource(s.id as PlaylistSourceId)}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.14] bg-white/[0.06] px-3 text-[12px] font-medium text-white/85 transition-colors hover:bg-white hover:text-[#1D2025] ${FOCUS_RING}`}
                      >
                        <span className="h-[6px] w-[6px] rounded-full" style={{ background: OK }} />
                        {s.label}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ON SCREEN CONTROLS                                                     */}
      {/* ===================================================================== */}
      {channel && !streamError && (
        <div
          data-nav-hidden={!osdVisible ? 'true' : undefined}
          className={`absolute inset-0 z-10 flex flex-col justify-between transition-opacity duration-200 ${osdVisible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
            }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/55 to-transparent"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 to-transparent"
          />

          {/* TOP BAR */}
          <div className="relative z-10 flex items-start justify-between gap-2 p-3 sm:p-4">
            {/* Channel identity */}
            <div className="vp-glass flex min-w-0 items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-3.5">
              <ChannelLogo src={channel.logo} name={channel.name} size="xs" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight text-white">
                  {channel.name}
                </p>
                <p className="truncate text-[11px] tabular-nums leading-tight text-white/55">
                  CH {channel.channelNumber ?? channel.channelNo}
                  {currentResolution ? ` · ${currentResolution}` : ''}
                </p>
              </div>
            </div>

            {/* Right icons */}
            <div className="vp-glass flex shrink-0 items-center gap-0.5 rounded-full p-1">
              <button
                type="button"
                onClick={() => onToggleFavorite(channel.id)}
                aria-pressed={isFavorite}
                aria-label={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
                title={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
                className={iconBtn()}
                style={isFavorite ? { color: FAV } : undefined}
              >
                <Icon.Star filled={isFavorite} className="h-[17px] w-[17px]" />
              </button>

              <button
                type="button"
                onClick={togglePiP}
                aria-label="Picture in picture"
                title="Picture in picture"
                className={`hidden sm:flex ${iconBtn()}`}
              >
                <Icon.PiP className="h-[17px] w-[17px]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setGuideDrawerOpen((v) => !v);
                  setSettingsOpen(false);
                  scheduleHideControls();
                }}
                aria-label="Channels"
                title="Channels"
                className={iconBtn(guideDrawerOpen)}
              >
                <Icon.Channels className="h-[17px] w-[17px]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((v) => !v);
                  scheduleHideControls();
                }}
                aria-label="Player settings"
                aria-expanded={settingsOpen}
                title="Settings"
                className={iconBtn(settingsOpen)}
              >
                <Icon.Settings className="h-[17px] w-[17px]" />
              </button>
            </div>
          </div>

          {/* CENTRE TRANSPORT */}
          <div className="pointer-events-none relative z-10 flex items-center justify-center gap-7 sm:gap-10">
            <button
              type="button"
              onClick={() => {
                onPrevChannel();
                scheduleHideControls();
              }}
              aria-label="Previous channel"
              title="Previous channel"
              className={`vp-glass pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform active:scale-95 sm:h-12 sm:w-12 ${FOCUS_RING}`}
            >
              <Icon.PrevChannel className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              title={isPlaying ? 'Pause' : 'Play'}
              className={`pointer-events-auto flex h-[66px] w-[66px] items-center justify-center rounded-full bg-white text-[#1D2025] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.9)] transition-transform active:scale-95 sm:h-[72px] sm:w-[72px] ${FOCUS_RING}`}
            >
              {isPlaying ? (
                <Icon.Pause className="h-7 w-7" />
              ) : (
                <Icon.Play className="ml-1 h-7 w-7" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onNextChannel();
                scheduleHideControls();
              }}
              aria-label="Next channel"
              title="Next channel"
              className={`vp-glass pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full text-white transition-transform active:scale-95 sm:h-12 sm:w-12 ${FOCUS_RING}`}
            >
              <Icon.NextChannel className="h-5 w-5" />
            </button>
          </div>

          {/* BOTTOM BAR */}
          <div className="relative z-10 p-3 sm:p-4">
            <div className="mb-2 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="truncate text-[15px] font-semibold tracking-[-0.015em] text-white sm:text-[17px]">
                  {nowProg ? nowProg.title : `${channel.language} · ${channel.genre}`}
                </h2>
                {nowProg && (
                  <p className="mt-0.5 truncate text-[12px] tabular-nums text-white/60">
                    {formatTimeIST(nowProg.start)} to {formatTimeIST(nowProg.stop)}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {/* Sound boost cycle pill: 100% -> 150% -> 200% -> 300% -> 100% */}
                <button
                  type="button"
                  onClick={cycleSoundBoost}
                  aria-label={`Sound boost ${soundBoost}%`}
                  title="Tap to cycle sound boost (100% → 150% → 200% → 300%)"
                  className={`flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold tabular-nums transition-colors active:scale-95 ${FOCUS_RING} ${soundBoost > 100
                      ? 'bg-white text-[#1D2025]'
                      : 'vp-glass text-white hover:bg-white/[0.14]'
                    }`}
                >
                  <Icon.SoundBoost active={soundBoost > 100} className="h-4 w-4 shrink-0" />
                  <span>{soundBoost}%</span>
                </button>

                <div className="vp-glass flex items-center gap-0.5 rounded-full p-1">
                  <button
                    type="button"
                    onClick={onToggleTheater}
                    aria-label={theaterMode ? 'Smaller player' : 'Bigger player'}
                    title={theaterMode ? 'Smaller player' : 'Bigger player'}
                    className={`hidden xl:flex ${iconBtn(theaterMode)}`}
                  >
                    <Icon.Theater className="h-[17px] w-[17px]" />
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Leave full screen' : 'Full screen'}
                    title={isFullscreen ? 'Leave full screen' : 'Full screen'}
                    className={iconBtn()}
                  >
                    <Icon.Fullscreen active={isFullscreen} className="h-[17px] w-[17px]" />
                  </button>
                </div>
              </div>
            </div>

            {/* Progress */}
            <div
              className="h-[3px] w-full overflow-hidden rounded-full bg-white/20"
              role="progressbar"
              aria-label="Show progress"
              aria-valuenow={Math.round(nowProg ? progressPct : 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-white transition-[width] duration-1000 ease-linear"
                style={{ width: `${nowProg ? Math.max(2, progressPct) : 100}%` }}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11.5px] tabular-nums text-white/55">
              <button
                type="button"
                onClick={jumpToLive}
                className={`inline-flex items-center gap-1.5 rounded-full font-semibold text-white/90 transition-colors hover:text-white ${FOCUS_RING}`}
              >
                <span className="h-[6px] w-[6px] rounded-full" style={{ background: OK }} />
                Live
              </button>
              {nowProg && <span>{formatRemaining(nowProg.stop, nowMs)} left</span>}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SETTINGS SHEET (Portal on non-fullscreen so mobile never clips/sticks) */}
      {/* ===================================================================== */}

      {settingsOpen &&
        (() => {
          const settingsModal = (
            <div
              className={
                isFullscreen
                  ? 'absolute inset-0 z-40 flex items-end justify-center sm:items-center sm:justify-center'
                  : 'fixed inset-0 z-[85] flex items-end justify-center sm:items-center sm:justify-center'
              }
            >
              {/* Backdrop */}
              <div
                className="vp-fade absolute inset-0 bg-black/60"
                onClick={() => setSettingsOpen(false)}
              />

              {/* Sheet */}
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Player settings"
                data-nav-trap="true"
                className="vp-sheet vp-slide-up relative z-10 flex max-h-[82svh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.14] shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.95)] sm:m-4 sm:max-h-[85vh] sm:w-[340px] sm:rounded-2xl sm:border sm:shadow-[0_24px_64px_-26px_rgba(0,0,0,0.95)]"
              >
                {/* Mobile drag handle */}
                <div className="flex shrink-0 justify-center pt-2 sm:hidden">
                  <span className="h-1 w-9 rounded-full bg-white/25" />
                </div>

                {/* Header */}
                <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-2.5">
                  <p className="text-[15px] font-semibold tracking-[-0.01em] text-white">
                    Player Settings
                  </p>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    aria-label="Close settings"
                    className={`flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-white/75 transition-colors hover:bg-white/[0.14] hover:text-white ${FOCUS_RING}`}
                  >
                    <Icon.Close className="h-4 w-4" />
                  </button>
                </div>

                {/* Scrollable options with extra bottom clearance for mobile bars */}
                <div className="vp-scroll min-h-0 flex-1 space-y-4 px-3.5 pt-3 pb-[calc(1.75rem+env(safe-area-inset-bottom))]">
                  {/* Sound Boost */}
                  <section>
                    <p className="flex items-center justify-between px-1 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/45">
                      <span className="flex items-center gap-1.5">
                        <Icon.SoundBoost active={soundBoost > 100} className="h-3.5 w-3.5" />
                        Sound Boost
                      </span>
                      <span className="tabular-nums text-white/70">{soundBoost}%</span>
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {BOOST_CYCLE.map((pct) => {
                        const selected = soundBoost === pct;
                        return (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => {
                              setSoundBoost(pct);
                              setBoostToast(`Sound ${pct}%`);
                              scheduleHideControls();
                            }}
                            className={`flex h-10 items-center justify-center rounded-xl text-[13px] font-semibold tabular-nums transition-colors active:scale-95 ${FOCUS_RING} ${
                              selected
                                ? 'bg-white text-[#1D2025]'
                                : 'border border-white/[0.10] bg-white/[0.06] text-white/85 hover:bg-white/[0.14]'
                            }`}
                          >
                            {pct}%
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Screen Fit (Compact 3-column pills so it never gets cut off) */}
                  <section>
                    <p className="flex items-center gap-1.5 px-1 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/45">
                      <Icon.AspectFit mode={fitMode} className="h-3.5 w-3.5" />
                      Screen Fit
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['contain', 'cover', 'fill'] as VideoFitMode[]).map((mode) => {
                        const selected = fitMode === mode;
                        return (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => selectFitMode(mode)}
                            className={`flex h-10 items-center justify-center rounded-xl px-2 text-[12.5px] font-semibold transition-colors active:scale-95 ${FOCUS_RING} ${
                              selected
                                ? 'bg-white text-[#1D2025]'
                                : 'border border-white/[0.10] bg-white/[0.06] text-white/85 hover:bg-white/[0.14]'
                            }`}
                          >
                            {FIT_MODE_META[mode].label}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Quality */}
                  {qualities.length > 0 && (
                    <section>
                      <p className="flex items-center gap-1.5 px-1 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/45">
                        <Icon.Quality className="h-3.5 w-3.5" />
                        Video Quality
                      </p>
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => selectQuality('auto')}
                          className={menuRow(autoQuality)}
                        >
                          <span>Auto {currentResolution ? `(${currentResolution})` : ''}</span>
                          {autoQuality && <Icon.Check className="h-4 w-4 shrink-0" />}
                        </button>
                        {qualities.map((q) => {
                          const selected = !autoQuality && q.active;
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => selectQuality(q.id)}
                              className={menuRow(selected)}
                            >
                              <span className="tabular-nums">{q.height}p</span>
                              {selected ? (
                                <Icon.Check className="h-4 w-4 shrink-0" />
                              ) : (
                                <span className="text-[12px] tabular-nums opacity-50">
                                  {(q.bandwidth / 1_000_000).toFixed(1)} Mbps
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Audio Language */}
                  {audioTracks.length > 0 && (
                    <section>
                      <p className="flex items-center gap-1.5 px-1 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/45">
                        <Icon.AudioWave className="h-3.5 w-3.5" />
                        Audio Language
                      </p>
                      <div className="space-y-1">
                        {audioTracks.map((track) => {
                          const selected = activeAudioLang === track.code;
                          return (
                            <button
                              key={track.code}
                              type="button"
                              onClick={() => selectAudioLanguage(track.code)}
                              className={menuRow(selected)}
                            >
                              <span className="truncate">{track.label}</span>
                              {selected && <Icon.Check className="h-4 w-4 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </div>
          );

          if (!isFullscreen && typeof document !== 'undefined') {
            return createPortal(settingsModal, document.body);
          }
          return settingsModal;
        })()}

      {/* ===================================================================== */}
      {/* CHANNEL DRAWER                                                         */}
      {/* ===================================================================== */}
      {guideDrawerOpen &&
        (() => {
          const channelGuideDrawer = (
            <div
              className={
                isFullscreen
                  ? 'absolute inset-0 z-30 flex justify-end'
                  : 'fixed inset-0 z-[80] flex justify-end'
              }
            >
              <div
                className="vp-fade flex-1 bg-black/50"
                onClick={() => setGuideDrawerOpen(false)}
              />

              <aside
                role="dialog"
                aria-modal="true"
                aria-label="Channels"
                data-nav-trap="true"
                className="vp-sheet vp-fade relative flex h-full max-h-[100dvh] w-[88vw] max-w-[380px] flex-col border-l border-white/[0.12] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-[-24px_0_64px_-30px_rgba(0,0,0,0.95)] sm:w-[380px]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/18"
                />

                <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-4">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-white">
                      Channels
                    </h3>
                    <p className="mt-0.5 truncate text-[12.5px] tabular-nums text-white/50">
                      {activeCategory.label} · {drawerChannels.length.toLocaleString()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setGuideDrawerOpen(false)}
                    aria-label="Close channels"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-white/70 transition-colors hover:bg-white/[0.14] hover:text-white ${FOCUS_RING}`}
                  >
                    <Icon.Close className="h-[18px] w-[18px]" />
                  </button>
                </div>

                <div className="shrink-0 px-4 pb-3">
                  <div className="relative">
                    <Icon.Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/42" />
                    <input
                      type="text"
                      value={drawerFilter}
                      onChange={(e) => setDrawerFilter(e.target.value)}
                      placeholder="Search channel or number"
                      aria-label="Search channels"
                      enterKeyHint="search"
                      className="h-10 w-full rounded-full border border-white/[0.12] bg-white/[0.06] pl-10 pr-10 text-[14px] text-white outline-none transition-colors placeholder:text-white/40 focus:border-white/30 focus:bg-white/[0.10]"
                    />
                    {drawerFilter && (
                      <button
                        type="button"
                        onClick={() => setDrawerFilter('')}
                        aria-label="Clear search"
                        className={`absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/[0.10] hover:text-white ${FOCUS_RING}`}
                      >
                        <Icon.Close className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="shrink-0 border-y border-white/[0.07] bg-black/[0.08] py-2.5">
                  <div className="flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {quickCategories.map((cat) => {
                      const active =
                        activeCategory.type === cat.type && activeCategory.value === cat.value;
                      return (
                        <button
                          key={`${cat.type}_${cat.value}`}
                          type="button"
                          onClick={() => onSelectCategory(cat)}
                          aria-pressed={active}
                          className={`h-9 shrink-0 rounded-full px-3.5 text-[13px] transition-colors ${FOCUS_RING} ${active
                              ? 'bg-white font-semibold text-[#1D2025]'
                              : 'border border-white/[0.12] bg-white/[0.05] font-medium text-white/70 hover:bg-white/[0.11] hover:text-white'
                            }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="vp-scroll min-h-0 flex-1 px-2 pb-5 pt-2">
                  {drawerChannels.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                      <p className="text-[15px] font-medium text-white/85">No channels found</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-white/45">
                        {drawerFilter
                          ? 'Try a shorter name or the channel number.'
                          : 'Pick another category.'}
                      </p>
                      {drawerFilter && (
                        <button
                          type="button"
                          onClick={() => setDrawerFilter('')}
                          className={`mt-4 inline-flex h-10 items-center rounded-full border border-white/15 px-4 text-[13px] font-semibold text-white transition-colors hover:bg-white hover:text-[#1D2025] ${FOCUS_RING}`}
                        >
                          Clear search
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {drawerChannels.map((ch) => {
                        const isCurrent = ch.id === channel?.id;
                        const chNow = allEpgSummary[ch.id]?.now || null;
                        const pct =
                          chNow && chNow.stop > chNow.start
                            ? Math.min(
                              100,
                              Math.max(0, ((nowMs - chNow.start) / (chNow.stop - chNow.start)) * 100)
                            )
                            : 0;

                        return (
                          <button
                            key={ch.id}
                            type="button"
                            aria-current={isCurrent ? 'true' : undefined}
                            onClick={() => {
                              onSelectChannel(ch);
                              scheduleHideControls();
                            }}
                            className={`group relative flex min-h-[62px] w-full items-center gap-3 rounded-2xl border px-2.5 py-2 text-left transition-colors ${FOCUS_RING} ${isCurrent
                                ? 'currently-playing border-white/[0.20] bg-white/[0.10]'
                                : 'border-transparent bg-white/[0.02] hover:border-white/[0.10] hover:bg-white/[0.07]'
                              }`}
                          >
                            {isCurrent && (
                              <span
                                aria-hidden="true"
                                className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-white"
                              />
                            )}

                            <span
                              className={`w-8 shrink-0 text-right text-[13px] tabular-nums ${isCurrent ? 'font-semibold text-white/80' : 'font-medium text-white/35'
                                }`}
                            >
                              {ch.channelNumber ?? ch.channelNo}
                            </span>

                            <ChannelLogo src={ch.logo} name={ch.name} size="sm" />

                            <span className="min-w-0 flex-1">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span
                                  className={`truncate text-[14.5px] font-medium ${isCurrent ? 'text-white' : 'text-white/90'
                                    }`}
                                >
                                  {ch.name}
                                </span>
                                {ch.isHD && (
                                  <span className="shrink-0 rounded border border-white/[0.16] px-1 text-[10px] font-semibold leading-[15px] text-white/60">
                                    HD
                                  </span>
                                )}
                              </span>

                              <span className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[12.5px] text-white/45">
                                {isCurrent && (
                                  <span
                                    className="inline-flex shrink-0 items-center gap-1 font-medium"
                                    style={{ color: OK }}
                                  >
                                    <span
                                      className="h-[6px] w-[6px] rounded-full"
                                      style={{ background: OK }}
                                    />
                                    Playing
                                    <span className="text-white/30">·</span>
                                  </span>
                                )}
                                <span className="truncate">
                                  {chNow ? chNow.title : `${ch.language} · ${ch.genre}`}
                                </span>
                              </span>

                              {chNow && (
                                <span
                                  aria-hidden="true"
                                  className="mt-1.5 block h-[2px] w-full max-w-[180px] overflow-hidden rounded-full bg-white/10"
                                >
                                  <span
                                    className={`block h-full rounded-full ${isCurrent ? 'bg-white' : 'bg-white/40'
                                      }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </aside>
            </div>
          );

          if (!isFullscreen && typeof document !== 'undefined') {
            return createPortal(channelGuideDrawer, document.body);
          }
          return channelGuideDrawer;
        })()}
    </div>
  );
};
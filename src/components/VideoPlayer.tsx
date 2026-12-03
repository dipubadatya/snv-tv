// import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
// import shaka from 'shaka-player';
// import {
//   Play,
//   Pause,
//   Volume2,
//   VolumeX,
//   Maximize,
//   Minimize,
//   PictureInPicture2,
//   Star,
//   ChevronUp,
//   ChevronDown,
//   SlidersHorizontal,
//   Languages,
//   RefreshCw,
//   AlertTriangle,
//   Copy,
//   Check,
//   Tv,
//   RectangleHorizontal,
//   Loader2,
//   ListVideo,
//   X,
//   Search,
//   SkipForward,
// } from 'lucide-react';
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
//   onQuickPlayGlobalTest: () => void;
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

// interface StreamErrorState {
//   code?: number;
//   httpStatus?: number;
//   title: string;
//   message: string;
//   isGeoBlocked?: boolean;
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
//   clearKeyDetails: string;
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

// async function detectClearKeySupport(shakaDrmSupport?: shaka.extern.DrmSupportType | null): Promise<{
//   supported: boolean;
//   details: string;
// }> {
//   if (typeof navigator === 'undefined' || typeof navigator.requestMediaKeySystemAccess !== 'function') {
//     return {
//       supported: Boolean(shakaDrmSupport),
//       details: window.isSecureContext
//         ? 'EME requestMediaKeySystemAccess unavailable'
//         : 'Insecure context (HTTPS or localhost required for EME ClearKey)',
//     };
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
//     return { supported: true, details: 'org.w3.clearkey available' };
//   } catch (err) {
//     const fallbackSupported = Boolean(shakaDrmSupport);
//     const reason = err instanceof Error ? err.message : String(err);
//     return {
//       supported: fallbackSupported,
//       details: fallbackSupported ? `probe fallback: ${reason}` : reason,
//     };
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
//     } catch (err) {
//       console.warn('[SNV-TV] shaka.Player.probeSupport() failed:', err);
//     }

//     const clearKey = await detectClearKeySupport(clearKeyFromProbe);

//     const caps: BrowserMediaCapabilities = {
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
//       clearKeySupported: clearKey.supported,
//       clearKeyDetails: clearKey.details,
//     };

//     console.info('[SNV-TV] Browser media & DRM capabilities:', caps);
//     return caps;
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

// function isNonRetryableStreamError(code?: number, httpStatus?: number): boolean {
//   if (httpStatus === 404 || httpStatus === 410 || httpStatus === 450 || httpStatus === 451) {
//     return true;
//   }
//   if (httpStatus === 500 || httpStatus === 502 || httpStatus === 503) {
//     return true;
//   }
//   return (
//     code === 3014 ||
//     code === 3015 ||
//     code === 3016 ||
//     code === 6000 ||
//     code === 6001 ||
//     code === 6007 ||
//     code === 6012 ||
//     code === 6020
//   );
// }

// function describeMediaError(mediaError: MediaError | null): string | undefined {
//   if (!mediaError) return undefined;
//   const labels: Record<number, string> = {
//     1: 'MEDIA_ERR_ABORTED',
//     2: 'MEDIA_ERR_NETWORK',
//     3: 'MEDIA_ERR_DECODE',
//     4: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
//   };
//   const label = labels[mediaError.code] || `MEDIA_ERR_${mediaError.code}`;
//   return mediaError.message ? `${label}: ${mediaError.message}` : label;
// }

// function logChannelDiagnostic(
//   level: 'info' | 'warn' | 'error',
//   event: string,
//   channel: Channel | null,
//   details?: Record<string, unknown>
// ) {
//   const payload = {
//     channelId: channel?.id ?? 'unknown',
//     channelName: channel?.name ?? 'unknown',
//     manifestType: channel?.manifestType ?? 'unknown',
//     licenseType: channel?.licenseType ?? 'none',
//     hasClearKey: channel ? Object.keys(mergeChannelClearKeys(channel)).length > 0 : false,
//     ...details,
//   };
//   console[level](`[SNV-TV][${event}]`, payload);
// }

// function buildFriendlyStreamError(
//   code?: number,
//   httpStatus?: number,
//   context?: {
//     caps?: BrowserMediaCapabilities | null;
//     videoError?: MediaError | null;
//     hasClearKey?: boolean;
//   }
// ): StreamErrorState {
//   const isGeoBlocked = httpStatus === 451 || httpStatus === 450;
//   if (isGeoBlocked) {
//     return {
//       code,
//       httpStatus,
//       isGeoBlocked: true,
//       title: 'Unavailable in Your Region',
//       message: 'This broadcaster restricts playback outside its licensed region.',
//     };
//   }
//   if (httpStatus === 403 || httpStatus === 401) {
//     return {
//       code,
//       httpStatus,
//       title: 'Channel Temporarily Restricted',
//       message: 'This broadcast link is restricted or expired at the source.',
//     };
//   }
//   if (httpStatus === 404 || httpStatus === 410 || httpStatus === 502 || httpStatus === 503) {
//     return {
//       code,
//       httpStatus,
//       title: 'Channel Currently Offline',
//       message: 'This channel is not broadcasting right now or the stream is offline.',
//     };
//   }
//   if (code === 3015) {
//     return {
//       code,
//       httpStatus,
//       title: 'Unsupported Media Stream (3015)',
//       message:
//         context?.caps && !context.caps.hevcSupported
//           ? 'Browser MediaSource rejected this stream (unsupported codec/container such as HEVC/AC-3, or corrupted init segment).'
//           : 'Browser MediaSource could not buffer this stream due to an unsupported codec or container format.',
//     };
//   }
//   if (code === 3016) {
//     const mediaCode = context?.videoError?.code;
//     const decodeHint =
//       mediaCode === 4
//         ? 'The stream codec or encrypted format is not supported by this browser.'
//         : mediaCode === 3
//           ? 'Video decoder encountered unsupported codecs (e.g., HEVC/H.265 or AC-3) or corrupted frames.'
//           : 'Video decoder could not play this stream format on your current browser.';
//     return {
//       code,
//       httpStatus,
//       title: 'Decoder Playback Error (3016)',
//       message: decodeHint,
//     };
//   }
//   if (code === 6000 || code === 6001 || code === 6007 || code === 6012 || code === 6020) {
//     const clearKeyHint =
//       context?.hasClearKey && context.caps && !context.caps.clearKeySupported
//         ? `ClearKey DRM is unavailable in this browser context (${context.caps.clearKeyDetails}).`
//         : 'This protected stream could not be decrypted by your browser DRM system.';
//     return {
//       code,
//       httpStatus,
//       title: 'DRM / ClearKey Unsupported',
//       message: clearKeyHint,
//     };
//   }
//   if (code === 3014) {
//     return {
//       code,
//       httpStatus,
//       title: 'Unsupported Stream Format',
//       message: 'This stream format or codec is not supported on this browser.',
//     };
//   }
//   if (code === 1002 || code === 1003) {
//     return {
//       code,
//       httpStatus,
//       title: 'Stream Not Responding',
//       message: 'The broadcaster took too long to respond. Try again or switch channels.',
//     };
//   }
//   return {
//     code,
//     httpStatus,
//     title: 'Channel Unavailable',
//     message: 'Unable to play this channel right now. Try retrying or switching channels.',
//   };
// }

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
//   const capabilitiesRef = useRef<BrowserMediaCapabilities | null>(null);
//   const hideTimerRef = useRef<number | null>(null);
//   const autoRecoveredRef = useRef(false);
//   const channelRef = useRef<Channel | null>(channel);
//   channelRef.current = channel;
//   const onRefreshTokensRef = useRef(onRefreshTokens);
//   onRefreshTokensRef.current = onRefreshTokens;

//   const [playerReady, setPlayerReady] = useState(false);
//   const [isPlaying, setIsPlaying] = useState(false);
//   const [isBuffering, setIsBuffering] = useState(false);
//   const [isMuted, setIsMuted] = useState(false);
//   const [autoplayMutedHint, setAutoplayMutedHint] = useState(false);
//   const [volume, setVolume] = useState(0.85);
//   const [isFullscreen, setIsFullscreen] = useState(false);
//   const [showControls, setShowControls] = useState(true);
//   const [activeMenu, setActiveMenu] = useState<'none' | 'quality' | 'audio'>('none');
//   const [guideDrawerOpen, setGuideDrawerOpen] = useState(false);
//   const [drawerFilter, setDrawerFilter] = useState('');

//   const [qualities, setQualities] = useState<QualityTrack[]>([]);
//   const [autoQuality, setAutoQuality] = useState(true);
//   const [currentResolution, setCurrentResolution] = useState<string>('');
//   const [audioLanguages, setAudioLanguages] = useState<string[]>([]);
//   const [activeAudioLang, setActiveAudioLang] = useState<string>('');

//   const [streamError, setStreamError] = useState<StreamErrorState | null>(null);
//   const [retryCount, setRetryCount] = useState(0);
//   const streamMode = 'relay' as const;
//   const [copiedUrl, setCopiedUrl] = useState(false);
//   const [refreshingTokens, setRefreshingTokens] = useState(false);

//   // Reset auto-recovery flag whenever user tunes to a different channel
//   useEffect(() => {
//     autoRecoveredRef.current = false;
//   }, [channel?.id, channel?.streamUrl]);

//   const scheduleHideControls = useCallback(() => {
//     setShowControls(true);
//     if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
//     hideTimerRef.current = window.setTimeout(() => {
//       setActiveMenu('none');
//       setShowControls(false);
//     }, 3000);
//   }, []);

//   useEffect(() => {
//     if (channel?.id) {
//       scheduleHideControls();
//     }
//   }, [channel?.id, scheduleHideControls]);

//   useEffect(() => {
//     return () => {
//       if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
//     };
//   }, []);

//   const refreshTracksInfo = useCallback(() => {
//     const player = playerRef.current;
//     if (!player) return;
//     try {
//       const variants = player.getVariantTracks();
//       const seen = new Map<number, QualityTrack>();
//       for (const v of variants) {
//         if (!v.height) continue;
//         const existing = seen.get(v.height);
//         if (!existing || v.bandwidth > existing.bandwidth) {
//           seen.set(v.height, {
//             id: v.id,
//             height: v.height,
//             bandwidth: v.bandwidth,
//             active: v.active,
//           });
//         }
//       }
//       const sorted = Array.from(seen.values()).sort((a, b) => b.height - a.height);
//       setQualities(sorted);

//       const activeTrack = variants.find((v) => v.active);
//       if (activeTrack && activeTrack.height) {
//         const mbps = (activeTrack.bandwidth / 1_000_000).toFixed(1);
//         setCurrentResolution(`${activeTrack.height}p · ${mbps} Mbps`);
//       }

//       const langs = player.getAudioLanguages().filter(Boolean);
//       setAudioLanguages(Array.from(new Set(langs)));
//       if (activeTrack?.language) {
//         setActiveAudioLang(activeTrack.language);
//       }
//     } catch {
//       // ignore track read errors during teardown
//     }
//   }, []);

//   // Initialize Shaka Player once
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
//     player
//       .attach(video)
//       .then(() => {
//         if (mounted) setPlayerReady(true);
//       })
//       .catch((e) => console.error('[Shaka attach]', e));

//     const onErrorEvent = (event: Event) => {
//       const detail = (event as CustomEvent).detail as {
//         severity?: number;
//         category?: number;
//         code?: number;
//         data?: unknown[];
//       };
//       if (!mounted) return;
//       const activeCh = channelRef.current;
//       const httpStatus =
//         detail?.code === 1001 && Array.isArray(detail.data)
//           ? Number(detail.data[1])
//           : undefined;
//       let activeCodecs: { video?: string; audio?: string } | undefined;
//       try {
//         const activeVariant = player.getVariantTracks().find((v) => v.active);
//         if (activeVariant) {
//           activeCodecs = {
//             video: activeVariant.videoCodec || undefined,
//             audio: activeVariant.audioCodec || undefined,
//           };
//         }
//       } catch {
//         // ignore if player is tearing down
//       }

//       logChannelDiagnostic('warn', 'ShakaError', activeCh, {
//         severity: detail?.severity,
//         category: detail?.category,
//         code: detail?.code,
//         httpStatus,
//         data: detail?.data,
//         videoError: describeMediaError(video.error),
//         activeCodecs,
//       });

//       // Surface fatal mid-stream errors clearly after checking whether recovery makes sense
//       if (detail && detail.severity === shaka.util.Error.Severity.CRITICAL) {
//         const hasClearKey = activeCh ? Object.keys(mergeChannelClearKeys(activeCh)).length > 0 : false;
//         const nonRetryable = isNonRetryableStreamError(detail.code, httpStatus);
//         if (!nonRetryable && !autoRecoveredRef.current) {
//           autoRecoveredRef.current = true;
//           if (activeCh?.cookie && (httpStatus === 403 || httpStatus === 401)) {
//             onRefreshTokensRef.current()
//               .catch(() => { })
//               .finally(() => {
//                 if (mounted) setRetryCount((c) => c + 1);
//               });
//           } else {
//             setRetryCount((c) => c + 1);
//           }
//           return;
//         }
//         setIsBuffering(false);
//         setStreamError(
//           buildFriendlyStreamError(detail.code, httpStatus, {
//             caps: capabilitiesRef.current,
//             videoError: video.error,
//             hasClearKey,
//           })
//         );
//       }
//     };

//     const onBuffering = (event: Event) => {
//       const detail = (event as CustomEvent).detail;
//       if (mounted) setIsBuffering(Boolean(detail?.buffering));
//     };

//     const onAdaptation = () => {
//       if (mounted) refreshTracksInfo();
//     };

//     player.addEventListener('error', onErrorEvent);
//     player.addEventListener('buffering', onBuffering);
//     player.addEventListener('adaptation', onAdaptation);
//     player.addEventListener('trackschanged', onAdaptation);

//     const onPlay = () => mounted && setIsPlaying(true);
//     const onPause = () => mounted && setIsPlaying(false);
//     const onVolumeChange = () => {
//       if (!mounted || !video) return;
//       setIsMuted(video.muted);
//       setVolume(video.volume);
//     };
//     const onVideoError = () => {
//       if (!mounted) return;
//       const activeCh = channelRef.current;
//       logChannelDiagnostic('error', 'HTMLVideoError', activeCh, {
//         videoError: describeMediaError(video.error),
//         networkState: video.networkState,
//         readyState: video.readyState,
//       });
//       setIsBuffering(false);
//       // Preserve Shaka's specific error (such as 3016) if already recorded
//       setStreamError((prev) =>
//         prev?.code
//           ? prev
//           : buildFriendlyStreamError(3016, undefined, {
//             caps: capabilitiesRef.current,
//             videoError: video.error,
//             hasClearKey: activeCh ? Object.keys(mergeChannelClearKeys(activeCh)).length > 0 : false,
//           })
//       );
//     };

//     video.addEventListener('play', onPlay);
//     video.addEventListener('pause', onPause);
//     video.addEventListener('volumechange', onVolumeChange);
//     video.addEventListener('error', onVideoError);

//     return () => {
//       mounted = false;
//       video.removeEventListener('play', onPlay);
//       video.removeEventListener('pause', onPause);
//       video.removeEventListener('volumechange', onVolumeChange);
//       video.removeEventListener('error', onVideoError);
//       player.removeEventListener('error', onErrorEvent);
//       player.removeEventListener('buffering', onBuffering);
//       player.removeEventListener('adaptation', onAdaptation);
//       player.removeEventListener('trackschanged', onAdaptation);
//       player.destroy().catch(() => { });
//       playerRef.current = null;
//     };
//   }, [refreshTracksInfo]);

//   // Watchdog: if a channel buffers for 12s without playing, auto-retry once silently before showing error
//   useEffect(() => {
//     if (!channel || !isBuffering || isPlaying || streamError) return;
//     const timer = window.setTimeout(() => {
//       if (!autoRecoveredRef.current) {
//         autoRecoveredRef.current = true;
//         setRetryCount((c) => c + 1);
//         return;
//       }
//       setIsBuffering(false);
//       setStreamError({
//         title: 'Stream Not Responding',
//         message: 'This channel took too long to load. Try Retry or switch server.',
//       });
//     }, 12000);
//     return () => window.clearTimeout(timer);
//   }, [channel, isBuffering, isPlaying, streamError]);

//   // Load selected channel stream with ClearKey DRM + Proxy Request Filter
//   useEffect(() => {
//     const player = playerRef.current;
//     const video = videoRef.current;
//     if (!playerReady || !player || !video || !channel) return;

//     if (!channel.streamUrl) {
//       setIsBuffering(false);
//       setStreamError({
//         title: 'Stream Unavailable',
//         message: 'No stream source URL is available for this channel.',
//       });
//       return;
//     }

//     let cancelled = false;
//     setStreamError(null);
//     setIsBuffering(true);
//     setIsPlaying(false);
//     setQualities([]);
//     setCurrentResolution('');
//     setAudioLanguages([]);
//     setAutoQuality(true);
//     setActiveMenu('none');
//     setAutoplayMutedHint(false);

//     const loadStream = async (appendCookieQuery: boolean, bypassRelay = false) => {
//       const clearKeys = mergeChannelClearKeys(channel);
//       const hasClearKey = Object.keys(clearKeys).length > 0;
//       let caps: BrowserMediaCapabilities | null = capabilitiesRef.current;

//       try {
//         caps = await detectBrowserCapabilities();
//         capabilitiesRef.current = caps;
//         if (cancelled) return;

//         if (!caps.isBrowserSupported || !caps.hasMediaSource) {
//           logChannelDiagnostic('error', 'BrowserUnsupported', channel, { caps });
//           setIsBuffering(false);
//           setStreamError({
//             title: 'Browser Not Supported',
//             message: 'MediaSource Extensions (MSE) required for HLS/DASH playback are unavailable in this browser.',
//           });
//           return;
//         }

//         if (hasClearKey && !caps.clearKeySupported) {
//           logChannelDiagnostic('error', 'ClearKeyUnsupported', channel, {
//             clearKeyDetails: caps.clearKeyDetails,
//             isSecureContext: caps.isSecureContext,
//           });
//           setIsBuffering(false);
//           setStreamError({
//             code: 6020,
//             title: 'ClearKey DRM Unsupported',
//             message: `This channel requires ClearKey DRM, which is unavailable here (${caps.clearKeyDetails}).`,
//           });
//           return;
//         }

//         await player.unload();
//         if (cancelled) return;

//         player.resetConfiguration();

//         const netEngine = player.getNetworkingEngine();
//         if (netEngine) {
//           netEngine.clearAllRequestFilters();
//           netEngine.clearAllResponseFilters();

//           netEngine.registerRequestFilter((type, request) => {
//             const reqType = shaka.net.NetworkingEngine.RequestType;
//             if (
//               type !== reqType.MANIFEST &&
//               type !== reqType.SEGMENT &&
//               type !== reqType.KEY
//             ) {
//               return;
//             }
//             request.uris = request.uris.map((uri) => {
//               if (!/^https?:\/\//i.test(uri)) return uri;

//               if (streamMode === 'relay' && !bypassRelay) {
//                 if (uri.includes('/api/stream-proxy?') || uri.includes('/api/stream?')) return uri;
//                 return `${window.location.origin}/api/stream-proxy?ch=${encodeURIComponent(channel.id)}&url=${encodeURIComponent(uri)}`;
//               }

//               if (!channel.proxyBase) return uri;
//               if (uri.startsWith(channel.proxyBase)) return uri;
//               let target = uri;
//               if (
//                 appendCookieQuery &&
//                 channel.cookie &&
//                 target.includes('cdn.jio.com') &&
//                 !target.includes('__hdnea__=')
//               ) {
//                 target += (target.includes('?') ? '&' : '?') + channel.cookie;
//               }
//               return `${channel.proxyBase}${encodeURIComponent(target)}`;
//             });
//           });

//           netEngine.registerResponseFilter((type, response) => {
//             if (type !== shaka.net.NetworkingEngine.RequestType.MANIFEST) return;
//             const finalUrl = response.headers['x-final-url'] || response.headers['X-Final-Url'];
//             if (finalUrl) {
//               response.uri = finalUrl;
//             } else if (channel.manifestType === 'mpd' && channel.innerUrl) {
//               response.uri = channel.innerUrl;
//             }
//           });
//         }

//         // Valid Shaka Player v4.16.58 RetryParameters only (no maxDelay)
//         const retryParameters: shaka.extern.RetryParameters = {
//           maxAttempts: 3,
//           baseDelay: 300,
//           backoffFactor: 1.5,
//           fuzzFactor: 0.35,
//           timeout: 12000,
//           stallTimeout: 8000,
//           connectionTimeout: 8000,
//         };

//         const preferredVideoCodecs = caps.hevcSupported ? [] : ['avc1'];
//         const preferredAudioCodecs =
//           caps.ac3Supported || caps.eac3Supported ? [] : ['mp4a.40.2', 'mp4a.40.5'];

//         player.configure({
//           drm: {
//             clearKeys,
//           },
//           preferredVideoCodecs,
//           preferredAudioCodecs,
//           abr: {
//             enabled: true,
//             defaultBandwidthEstimate: 2_500_000,
//           },
//           streaming: {
//             bufferingGoal: 6,
//             rebufferingGoal: 0.5,
//             segmentPrefetchLimit: 2,
//             stallEnabled: true,
//             stallThreshold: 1,
//             stallSkip: 0.25,
//             ignoreTextStreamFailures: true,
//             retryParameters,
//           },
//           manifest: {
//             retryParameters,
//           },
//         });

//         const loadTarget = channel.proxyBase ? channel.innerUrl : channel.streamUrl;
//         logChannelDiagnostic('info', 'LoadStart', channel, {
//           loadTarget,
//           bypassRelay,
//           h264: caps.h264Supported,
//           hevc: caps.hevcSupported,
//           ac3: caps.ac3Supported,
//           clearKey: caps.clearKeySupported,
//         });

//         await player.load(loadTarget);
//         if (cancelled) return;

//         const variants = player.getVariantTracks();
//         const activeVariant = variants.find((v) => v.active);
//         logChannelDiagnostic('info', 'Loaded', channel, {
//           variantCount: variants.length,
//           activeVideoCodec: activeVariant?.videoCodec,
//           activeAudioCodec: activeVariant?.audioCodec,
//           resolution: activeVariant?.height ? `${activeVariant.width}x${activeVariant.height}` : undefined,
//         });

//         refreshTracksInfo();
//         setIsBuffering(false);

//         video.volume = volume;
//         try {
//           video.muted = false;
//           await video.play();
//           setAutoplayMutedHint(false);
//         } catch {
//           try {
//             video.muted = true;
//             await video.play();
//             setIsMuted(true);
//             setAutoplayMutedHint(true);
//           } catch {
//             // user can tap Play
//           }
//         }
//       } catch (err: unknown) {
//         if (cancelled) return;
//         const shakaErr = err as { category?: number; code?: number; data?: unknown[]; message?: string };
//         const httpStatus =
//           shakaErr?.code === 1001 && Array.isArray(shakaErr.data)
//             ? Number(shakaErr.data[1])
//             : undefined;

//         logChannelDiagnostic('error', 'LoadFailed', channel, {
//           category: shakaErr?.category,
//           code: shakaErr?.code,
//           httpStatus,
//           data: shakaErr?.data,
//           message: shakaErr?.message,
//           videoError: describeMediaError(video.error),
//           bypassRelay,
//         });

//         const nonRetryable = isNonRetryableStreamError(shakaErr?.code, httpStatus);

//         // Silent fallback: only on retryable errors if relay fails on a public non-cookie HTTPS stream
//         if (
//           !nonRetryable &&
//           streamMode === 'relay' &&
//           !bypassRelay &&
//           !channel.cookie &&
//           !channel.proxyBase &&
//           /^https:\/\//i.test(channel.innerUrl)
//         ) {
//           await loadStream(false, true);
//           return;
//         }

//         // Automatic recovery: only on transient errors or expired cookie tokens
//         if (!nonRetryable && !autoRecoveredRef.current) {
//           autoRecoveredRef.current = true;
//           if (channel.cookie && (httpStatus === 403 || httpStatus === 401)) {
//             await onRefreshTokensRef.current().catch(() => { });
//           }
//           if (!cancelled) {
//             setRetryCount((c) => c + 1);
//           }
//           return;
//         }

//         setIsBuffering(false);
//         setStreamError(
//           buildFriendlyStreamError(shakaErr?.code, httpStatus, {
//             caps,
//             videoError: video.error,
//             hasClearKey,
//           })
//         );
//       }
//     };

//     loadStream(false, false);

//     return () => {
//       cancelled = true;
//     };
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [playerReady, channel?.id, channel?.streamUrl, retryCount, streamMode]);

//   // Fullscreen + Mobile Landscape Orientation Sync
//   useEffect(() => {
//     const onFs = () => {
//       const active = Boolean(document.fullscreenElement);
//       setIsFullscreen(active);
//       if (!active) {
//         try {
//           (screen.orientation as { unlock?: () => void })?.unlock?.();
//         } catch {
//           // ignore
//         }
//       }
//     };
//     document.addEventListener('fullscreenchange', onFs);
//     return () => document.removeEventListener('fullscreenchange', onFs);
//   }, []);

//   const togglePlay = useCallback(() => {
//     const video = videoRef.current;
//     if (!video) return;
//     if (video.paused) {
//       video.play().catch(() => { });
//     } else {
//       video.pause();
//     }
//     scheduleHideControls();
//   }, [scheduleHideControls]);

//   const toggleMute = useCallback(() => {
//     const video = videoRef.current;
//     if (!video) return;
//     video.muted = !video.muted;
//     if (!video.muted && video.volume === 0) {
//       video.volume = 0.8;
//     }
//     setAutoplayMutedHint(false);
//     scheduleHideControls();
//   }, [scheduleHideControls]);

//   const toggleFullscreen = useCallback(async () => {
//     const el = containerRef.current;
//     const video = videoRef.current as (HTMLVideoElement & {
//       webkitEnterFullscreen?: () => void;
//     }) | null;
//     if (!el) return;
//     try {
//       if (!document.fullscreenElement) {
//         if (el.requestFullscreen) {
//           await el.requestFullscreen();
//           // Lock to landscape on mobile touch devices when entering fullscreen
//           if (window.innerWidth < 1024) {
//             try {
//               await (screen.orientation as { lock?: (o: string) => Promise<void> })?.lock?.('landscape');
//             } catch {
//               // orientation lock optional
//             }
//           }
//         } else if (video?.webkitEnterFullscreen) {
//           video.webkitEnterFullscreen();
//         }
//       } else {
//         await document.exitFullscreen();
//       }
//     } catch {
//       if (video?.webkitEnterFullscreen) {
//         try {
//           video.webkitEnterFullscreen();
//         } catch {
//           // ignore
//         }
//       }
//     }
//     scheduleHideControls();
//   }, [scheduleHideControls]);

//   useEffect(() => {
//     const onKeyDown = (e: KeyboardEvent) => {
//       const tag = (document.activeElement?.tagName || '').toLowerCase();
//       if (tag === 'input' || tag === 'textarea' || tag === 'select') {
//         if (e.key === 'Escape') {
//           (document.activeElement as HTMLElement)?.blur();
//           setGuideDrawerOpen(false);
//           setActiveMenu('none');
//         }
//         return;
//       }
//       if (e.key === ' ' || e.key === 'k') {
//         e.preventDefault();
//         togglePlay();
//       } else if (e.key === 'm' || e.key === 'M') {
//         e.preventDefault();
//         toggleMute();
//       } else if (e.key === 'f' || e.key === 'F') {
//         e.preventDefault();
//         toggleFullscreen();
//       } else if (e.key === 'Escape') {
//         setGuideDrawerOpen(false);
//         setActiveMenu('none');
//       }
//     };
//     window.addEventListener('keydown', onKeyDown);
//     return () => window.removeEventListener('keydown', onKeyDown);
//   }, [togglePlay, toggleMute, toggleFullscreen]);

//   const handleVolumeSlider = (val: number) => {
//     const video = videoRef.current;
//     if (!video) return;
//     video.volume = val;
//     video.muted = val === 0;
//     setVolume(val);
//     setIsMuted(val === 0);
//     setAutoplayMutedHint(false);
//     scheduleHideControls();
//   };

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
//     const player = playerRef.current;
//     const video = videoRef.current;
//     if (!player || !video) return;
//     const range = player.seekRange();
//     if (range.end > 0) {
//       video.currentTime = Math.max(range.start, range.end - 3);
//       video.play().catch(() => { });
//     }
//     scheduleHideControls();
//   };

//   const selectQuality = (trackId: number | 'auto') => {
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
//         setCurrentResolution(`${track.height}p · ${(track.bandwidth / 1_000_000).toFixed(1)} Mbps`);
//       }
//     }
//     setActiveMenu('none');
//     scheduleHideControls();
//   };

//   const selectAudioLanguage = (lang: string) => {
//     const player = playerRef.current;
//     if (!player) return;
//     player.selectAudioLanguage(lang);
//     setActiveAudioLang(lang);
//     setActiveMenu('none');
//     scheduleHideControls();
//   };

//   const handleCopyStream = () => {
//     if (!channel) return;
//     navigator.clipboard?.writeText(channel.streamUrl).catch(() => { });
//     setCopiedUrl(true);
//     setTimeout(() => setCopiedUrl(false), 2000);
//   };

//   const handleRefreshAndRetry = async () => {
//     setRefreshingTokens(true);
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
//           String(ch.channelNo).includes(q) ||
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
//   const nextProg = epgSummary?.next || null;
//   const progressPct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
//   const osdVisible =
//     showControls || !isPlaying || Boolean(streamError) || guideDrawerOpen || activeMenu !== 'none';

//   return (
//     <div
//       ref={containerRef}
//       onMouseMove={scheduleHideControls}
//       onTouchStart={scheduleHideControls}
//       onMouseLeave={() => {
//         if (isPlaying && activeMenu === 'none' && !guideDrawerOpen) {
//           setShowControls(false);
//         }
//       }}
//       className={`relative w-full bg-black overflow-hidden select-none ${isFullscreen
//         ? 'h-[100dvh] rounded-none'
//         : theaterMode
//           ? 'aspect-video max-h-[72dvh] lg:rounded-2xl border-y lg:border border-white/10 mobile-player-frame'
//           : 'aspect-video max-h-[58dvh] lg:rounded-2xl border-y lg:border border-white/10 mobile-player-frame'
//         }`}
//     >
//       {/* Video element */}
//       <video
//         ref={videoRef}
//         playsInline
//         onClick={togglePlay}
//         className="w-full h-full object-contain bg-black cursor-pointer"
//       />

//       {/* Empty state */}
//       {!channel && (
//         <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#080A0F] text-white/60 p-4 text-center">
//           <Tv className="w-8 h-8 text-white/40 mb-2" />
//           <p className="text-xs sm:text-sm font-medium text-white">Select a channel to watch</p>
//         </div>
//       )}

//       {/* Minimal Buffering Spinner (kept centered and compact) */}
//       {channel && isBuffering && !streamError && (
//         <div className="absolute inset-0 flex items-center justify-center bg-black/35 pointer-events-none z-10">
//           <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#080A0F]/85 backdrop-blur-xl border border-white/10">
//             <Loader2 className="w-4 h-4 text-white animate-spin" />
//             <span className="text-xs font-medium text-white/90">Tuning {channel.name}</span>
//           </div>
//         </div>
//       )}

//       {/* Quiet Unmute Pill */}
//       {autoplayMutedHint && isPlaying && !streamError && (
//         <button
//           onClick={toggleMute}
//           className="absolute top-12 sm:top-16 right-3 sm:right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#080A0F] text-xs font-semibold shadow-sm"
//         >
//           <VolumeX className="w-3.5 h-3.5" />
//           Unmute
//         </button>
//       )}

//       {/* Compact, Calm Info Card when a Channel Cannot Play */}
//       {channel && streamError && (
//         <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#080A0F]/88 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
//           <div className="max-w-sm w-full rounded-2xl p-3.5 sm:p-4 bg-white/[0.05] backdrop-blur-xl border border-white/10 my-auto">
//             <div className="flex items-start gap-2.5 sm:gap-3">
//               <div className="w-8 h-8 rounded-xl bg-white/[0.08] border border-white/10 flex items-center justify-center shrink-0">
//                 <AlertTriangle className="w-4 h-4 text-white/75" />
//               </div>
//               <div className="min-w-0 flex-1">
//                 <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
//                   {streamError.title}
//                 </h3>
//                 <p className="text-[11px] sm:text-xs text-white/60 mt-1 leading-snug">
//                   {streamError.message}
//                 </p>

//                 <div className="mt-3 flex flex-wrap items-center gap-2">
//                   <button
//                     onClick={() => {
//                       autoRecoveredRef.current = false;
//                       if (
//                         channel.cookie &&
//                         (streamError.httpStatus === 403 || streamError.httpStatus === 401)
//                       ) {
//                         handleRefreshAndRetry();
//                       } else {
//                         setRetryCount((c) => c + 1);
//                       }
//                     }}
//                     disabled={refreshingTokens}
//                     className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#080A0F] hover:bg-white/90 text-xs font-semibold transition-colors disabled:opacity-60"
//                   >
//                     <RefreshCw className={`w-3.5 h-3.5 ${refreshingTokens ? 'animate-spin' : ''}`} />
//                     {refreshingTokens ? 'Retrying...' : 'Retry'}
//                   </button>

//                   <button
//                     onClick={onNextChannel}
//                     className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium transition-colors border border-white/10"
//                   >
//                     <SkipForward className="w-3.5 h-3.5" />
//                     Next Channel
//                   </button>
//                 </div>

//                 {onSelectSource && sources && sources.length > 1 && (
//                   <div className="mt-2.5 pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center gap-1.5">
//                     <span className="text-[10px] uppercase tracking-wider text-white/40 mr-0.5">
//                       Try Server:
//                     </span>
//                     {sources
//                       .filter((s) => s.id !== activeSourceId && s.ok)
//                       .map((s) => (
//                         <button
//                           key={s.id}
//                           onClick={() => onSelectSource(s.id as PlaylistSourceId)}
//                           className="px-2.5 py-1 rounded-full bg-white/[0.07] hover:bg-white hover:text-[#080A0F] border border-white/12 text-[11px] font-medium text-white/85 transition-colors"
//                         >
//                           {s.label}
//                         </button>
//                       ))}
//                   </div>
//                 )}
//               </div>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* TOP SET-TOP BOX OSD BAR */}
//       {channel && !streamError && (
//         <div
//           className={`absolute top-0 inset-x-0 z-10 px-2.5 py-2 sm:p-4 bg-gradient-to-b from-black/80 via-black/35 to-transparent transition-opacity duration-200 ${osdVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
//             }`}
//         >
//           <div className="flex items-center justify-between gap-2">
//             <div className="flex items-center gap-2 sm:gap-3 min-w-0">
//               <ChannelLogo src={channel.logo} name={channel.name} size="xs" className="sm:w-9 sm:h-9 sm:rounded-lg sm:p-1" />
//               <div className="min-w-0">
//                 <div className="flex items-center gap-1.5 sm:gap-2">
//                   <span className="text-[11px] sm:text-xs font-medium text-white/60 tabular-nums shrink-0">
//                     {channel.channelNo}
//                   </span>
//                   <h2 className="text-xs sm:text-[15px] font-semibold text-white truncate">
//                     {channel.name}
//                   </h2>
//                   <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 text-white/90 text-[9px] sm:text-[10px] font-medium shrink-0">
//                     <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
//                     LIVE
//                   </span>
//                 </div>
//                 <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-white/55 mt-0.5">
//                   <span>{channel.language}</span>
//                   <span>·</span>
//                   <span>{channel.genre}</span>
//                   {channel.isHD && (
//                     <>
//                       <span>·</span>
//                       <span>HD</span>
//                     </>
//                   )}
//                   {currentResolution && (
//                     <>
//                       <span>·</span>
//                       <span className="tabular-nums text-white/75">{currentResolution}</span>
//                     </>
//                   )}
//                 </div>
//               </div>
//             </div>

//             <div className="flex items-center gap-1.5 shrink-0">
//               <button
//                 onClick={() => {
//                   setGuideDrawerOpen((v) => !v);
//                   scheduleHideControls();
//                 }}
//                 title="In-Player Channel Guide"
//                 className={`inline-flex items-center gap-1.5 h-7 sm:h-8 px-2.5 rounded-full border text-[11px] sm:text-xs font-medium transition-colors ${guideDrawerOpen
//                   ? 'bg-white text-[#080A0F] border-white'
//                   : 'bg-black/50 hover:bg-white/15 border-white/15 text-white/90'
//                   }`}
//               >
//                 <ListVideo className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
//                 <span className="hidden sm:inline">Channels</span>
//               </button>

//               <button
//                 onClick={handleCopyStream}
//                 title="Copy Stream URL"
//                 className="hidden sm:flex w-8 h-8 rounded-full bg-black/50 hover:bg-white/15 border border-white/15 items-center justify-center text-white/80 hover:text-white transition-colors"
//               >
//                 {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
//               </button>

//               <button
//                 onClick={() => onToggleFavorite(channel.id)}
//                 title={isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
//                 className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-colors ${isFavorite
//                   ? 'bg-white/15 border-white/40 text-white'
//                   : 'bg-black/50 hover:bg-white/15 border-white/15 text-white/75 hover:text-white'
//                   }`}
//               >
//                 <Star className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isFavorite ? 'fill-white text-white' : ''}`} />
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* BOTTOM SET-TOP BOX BANNER + CONTROLS */}
//       {channel && !streamError && (
//         <div
//           className={`absolute bottom-0 inset-x-0 z-10 px-2.5 sm:px-4 pb-2 sm:pb-3 pt-6 sm:pt-10 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${osdVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
//             }`}
//         >
//           {/* Full Now/Next EPG Banner inside player on Tablet/Desktop/Fullscreen (on small mobile portrait, shown cleanly right below player to avoid overlapping video) */}
//           {(nowProg || nextProg) && (
//             <div
//               className={`${isFullscreen ? 'block' : 'hidden sm:block'
//                 } mb-2.5 rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/10 px-3 py-2`}
//             >
//               <div className="flex items-center justify-between gap-3 text-xs">
//                 <div className="flex items-center gap-2 min-w-0">
//                   <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-300 shrink-0">
//                     Now
//                   </span>
//                   <span className="font-medium text-white truncate">
//                     {nowProg ? nowProg.title : 'Live Broadcast'}
//                   </span>
//                   {nowProg && (
//                     <span className="text-[11px] text-white/55 tabular-nums shrink-0">
//                       {formatTimeIST(nowProg.start)} – {formatTimeIST(nowProg.stop)}
//                     </span>
//                   )}
//                 </div>

//                 <div className="flex items-center gap-3 shrink-0 text-[11px]">
//                   {nowProg && (
//                     <span className="text-emerald-300/90 font-medium tabular-nums">
//                       {formatRemaining(nowProg.stop, nowMs)}
//                     </span>
//                   )}
//                   {nextProg && (
//                     <span className="hidden md:inline text-white/55 truncate max-w-[240px]">
//                       <span className="text-sky-300/85">Next:</span>{' '}
//                       <span className="text-white/90">{nextProg.title}</span>{' '}
//                       <span className="tabular-nums text-white/50">({formatTimeIST(nextProg.start)})</span>
//                     </span>
//                   )}
//                 </div>
//               </div>

//               {nowProg && (
//                 <div className="w-full h-[3px] rounded-full bg-white/15 overflow-hidden mt-1.5">
//                   <div
//                     className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-500"
//                     style={{ width: `${progressPct}%` }}
//                   />
//                 </div>
//               )}
//             </div>
//           )}

//           {/* Playback Controls Row */}
//           <div className="flex items-center justify-between gap-1.5 sm:gap-2">
//             <div className="flex items-center gap-1 sm:gap-1.5">
//               <button
//                 onClick={togglePlay}
//                 className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
//                 title="Play / Pause (Space)"
//               >
//                 {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
//               </button>

//               {/* Channel Zap */}
//               <div className="flex items-center bg-white/10 rounded-full p-0.5 border border-white/10">
//                 <button
//                   onClick={() => {
//                     onPrevChannel();
//                     scheduleHideControls();
//                   }}
//                   title="Previous Channel (Arrow Up)"
//                   className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors"
//                 >
//                   <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
//                 </button>
//                 <span className="text-[10px] font-medium text-white/60 px-0.5 sm:px-1 tabular-nums">CH</span>
//                 <button
//                   onClick={() => {
//                     onNextChannel();
//                     scheduleHideControls();
//                   }}
//                   title="Next Channel (Arrow Down)"
//                   className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors"
//                 >
//                   <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
//                 </button>
//               </div>

//               {/* Volume */}
//               <div className="flex items-center gap-1.5">
//                 <button
//                   onClick={toggleMute}
//                   title="Mute / Unmute (M)"
//                   className="w-8 h-8 rounded-full hover:bg-white/15 text-white/85 hover:text-white flex items-center justify-center transition-colors"
//                 >
//                   {isMuted || volume === 0 ? (
//                     <VolumeX className="w-4 h-4 text-white/60" />
//                   ) : (
//                     <Volume2 className="w-4 h-4" />
//                   )}
//                 </button>
//                 <input
//                   type="range"
//                   min={0}
//                   max={1}
//                   step={0.05}
//                   value={isMuted ? 0 : volume}
//                   onChange={(e) => handleVolumeSlider(Number(e.target.value))}
//                   aria-label="Volume"
//                   className="hidden sm:block w-20 tv-slider"
//                 />
//               </div>

//               <button
//                 onClick={jumpToLive}
//                 className="px-2 sm:px-2.5 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white/90 text-[10px] sm:text-[11px] font-medium flex items-center gap-1 transition-colors"
//                 title="Sync to Live Edge"
//               >
//                 <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
//                 Live
//               </button>
//             </div>

//             {/* Right Controls */}
//             <div className="flex items-center gap-1 sm:gap-1.5 relative">
//               {audioLanguages.length > 1 && (
//                 <div className="relative">
//                   <button
//                     onClick={() => {
//                       setActiveMenu(activeMenu === 'audio' ? 'none' : 'audio');
//                       scheduleHideControls();
//                     }}
//                     className="flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white transition-colors"
//                     title="Audio Language"
//                   >
//                     <Languages className="w-3.5 h-3.5 text-white/75" />
//                     <span className="uppercase">{activeAudioLang || 'AUD'}</span>
//                   </button>
//                   {activeMenu === 'audio' && (
//                     <div className="absolute bottom-9 right-0 w-36 glass-panel rounded-xl p-1.5 z-30">
//                       <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-white/45">
//                         Audio
//                       </p>
//                       {audioLanguages.map((lang) => (
//                         <button
//                           key={lang}
//                           onClick={() => selectAudioLanguage(lang)}
//                           className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium uppercase transition-colors ${activeAudioLang === lang
//                             ? 'bg-white text-[#080A0F] font-semibold'
//                             : 'text-white/80 hover:bg-white/10'
//                             }`}
//                         >
//                           {lang}
//                         </button>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               )}

//               {qualities.length > 0 && (
//                 <div className="relative">
//                   <button
//                     onClick={() => {
//                       setActiveMenu(activeMenu === 'quality' ? 'none' : 'quality');
//                       scheduleHideControls();
//                     }}
//                     className="flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white transition-colors"
//                     title="Stream Quality"
//                   >
//                     <SlidersHorizontal className="w-3.5 h-3.5 text-white/75" />
//                     <span className="tabular-nums">
//                       {autoQuality ? 'Auto' : currentResolution.split(' ')[0] || 'HD'}
//                     </span>
//                   </button>
//                   {activeMenu === 'quality' && (
//                     <div className="absolute bottom-9 right-0 w-44 glass-panel rounded-xl p-1.5 z-30">
//                       <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-white/45">
//                         Quality
//                       </p>
//                       <button
//                         onClick={() => selectQuality('auto')}
//                         className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${autoQuality
//                           ? 'bg-white text-[#080A0F] font-semibold'
//                           : 'text-white/80 hover:bg-white/10'
//                           }`}
//                       >
//                         <span>Auto (ABR)</span>
//                         {autoQuality && <Check className="w-3.5 h-3.5" />}
//                       </button>
//                       {qualities.map((q) => (
//                         <button
//                           key={q.id}
//                           onClick={() => selectQuality(q.id)}
//                           className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${!autoQuality && q.active
//                             ? 'bg-white text-[#080A0F] font-semibold'
//                             : 'text-white/80 hover:bg-white/10'
//                             }`}
//                         >
//                           <span className="tabular-nums">{q.height}p</span>
//                           <span className="tabular-nums text-[10px] opacity-70">
//                             {(q.bandwidth / 1_000_000).toFixed(1)}M
//                           </span>
//                         </button>
//                       ))}
//                     </div>
//                   )}
//                 </div>
//               )}

//               <button
//                 onClick={onToggleTheater}
//                 title={theaterMode ? 'Standard Layout' : 'Expanded Player'}
//                 className={`hidden xl:flex w-8 h-8 rounded-full items-center justify-center transition-colors ${theaterMode
//                   ? 'bg-white text-[#080A0F]'
//                   : 'hover:bg-white/15 text-white/80 hover:text-white'
//                   }`}
//               >
//                 <RectangleHorizontal className="w-4 h-4" />
//               </button>

//               <button
//                 onClick={togglePiP}
//                 title="Picture-in-Picture"
//                 className="hidden sm:flex w-8 h-8 rounded-full hover:bg-white/15 text-white/80 hover:text-white items-center justify-center transition-colors"
//               >
//                 <PictureInPicture2 className="w-4 h-4" />
//               </button>

//               <button
//                 onClick={toggleFullscreen}
//                 title="Fullscreen / Rotate (F)"
//                 className="w-8 h-8 rounded-full bg-white/10 sm:bg-transparent hover:bg-white/20 text-white flex items-center justify-center transition-colors"
//               >
//                 {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Subtle Bottom Progress Line when OSD hides on mobile */}
//       {channel && !streamError && nowProg && !osdVisible && (
//         <div className="sm:hidden absolute bottom-0 inset-x-0 h-[2px] bg-white/15 z-10 pointer-events-none">
//           <div className="h-full bg-white/80" style={{ width: `${progressPct}%` }} />
//         </div>
//       )}

//       {/* IN-PLAYER CHANNEL GUIDE DRAWER */}
//       {guideDrawerOpen && (
//         <div className="absolute inset-0 z-30 flex justify-end">
//           <div className="flex-1 bg-black/40" onClick={() => setGuideDrawerOpen(false)} />
//           <aside className="w-[88%] sm:w-96 h-full bg-[#080A0F]/92 backdrop-blur-2xl border-l border-white/10 flex flex-col">
//             <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
//               <div className="min-w-0">
//                 <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/85">
//                   Channel Guide
//                 </h3>
//                 <p className="text-[11px] text-white/45 truncate tabular-nums">
//                   {activeCategory.label} · {drawerChannels.length}
//                 </p>
//               </div>
//               <button
//                 onClick={() => setGuideDrawerOpen(false)}
//                 aria-label="Close Channel Guide"
//                 className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-white/75 hover:text-white transition-colors"
//               >
//                 <X className="w-4 h-4" />
//               </button>
//             </div>

//             <div className="px-3 py-2 border-b border-white/[0.07] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
//               {quickCategories.map((cat) => {
//                 const active = activeCategory.type === cat.type && activeCategory.value === cat.value;
//                 return (
//                   <button
//                     key={`${cat.type}_${cat.value}`}
//                     onClick={() => onSelectCategory(cat)}
//                     className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${active
//                       ? 'bg-white text-[#080A0F]'
//                       : 'bg-white/[0.06] text-white/70 hover:bg-white/[0.12] hover:text-white'
//                       }`}
//                   >
//                     {cat.label}
//                   </button>
//                 );
//               })}
//             </div>

//             <div className="px-3 py-2 border-b border-white/[0.07] shrink-0">
//               <div className="relative">
//                 <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
//                 <input
//                   type="text"
//                   value={drawerFilter}
//                   onChange={(e) => setDrawerFilter(e.target.value)}
//                   placeholder="Filter channels or shows..."
//                   className="w-full h-8 rounded-lg bg-white/[0.06] border border-white/10 focus:border-white/30 pl-8 pr-7 text-xs text-white placeholder:text-white/40 outline-none"
//                 />
//                 {drawerFilter && (
//                   <button
//                     onClick={() => setDrawerFilter('')}
//                     className="absolute right-2 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
//                   >
//                     <X className="w-3.5 h-3.5" />
//                   </button>
//                 )}
//               </div>
//             </div>

//             <div className="flex-1 overflow-y-auto p-2 space-y-1">
//               {drawerChannels.map((ch) => {
//                 const isCurrent = ch.id === channel?.id;
//                 const epg = allEpgSummary[ch.id];
//                 const chNow = epg?.now || null;
//                 return (
//                   <button
//                     key={ch.id}
//                     onClick={() => {
//                       onSelectChannel(ch);
//                       scheduleHideControls();
//                     }}
//                     className={`w-full min-h-[46px] flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left border transition-colors ${isCurrent
//                       ? 'bg-white/[0.12] border-white/60'
//                       : 'bg-white/[0.02] hover:bg-white/[0.07] border-transparent hover:border-white/15'
//                       }`}
//                   >
//                     <span className="w-8 text-[11px] font-medium text-white/45 tabular-nums shrink-0">
//                       {ch.channelNo}
//                     </span>
//                     <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
//                     <div className="min-w-0 flex-1">
//                       <div className="flex items-center gap-1.5">
//                         <span className="text-xs font-medium text-white truncate">{ch.name}</span>
//                         {ch.isHD && (
//                           <span className="text-[9px] text-white/50 font-medium shrink-0">HD</span>
//                         )}
//                       </div>
//                       <p className="text-[11px] text-white/50 truncate">
//                         {chNow ? chNow.title : `${ch.language} · ${ch.genre}`}
//                       </p>
//                     </div>
//                   </button>
//                 );
//               })}
//             </div>
//           </aside>
//         </div>
//       )}
//     </div>
//   );
// };


import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import shaka from 'shaka-player';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Star,
  ChevronUp,
  ChevronDown,
  SlidersHorizontal,
  Languages,
  RefreshCw,
  AlertTriangle,
  Copy,
  Check,
  Tv,
  RectangleHorizontal,
  Loader2,
  ListVideo,
  X,
  Search,
  SkipForward,
} from 'lucide-react';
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

interface StreamErrorState {
  code?: number;
  httpStatus?: number;
  title: string;
  message: string;
  isGeoBlocked?: boolean;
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
  clearKeyDetails: string;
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

async function detectClearKeySupport(shakaDrmSupport?: shaka.extern.DrmSupportType | null): Promise<{
  supported: boolean;
  details: string;
}> {
  if (typeof navigator === 'undefined' || typeof navigator.requestMediaKeySystemAccess !== 'function') {
    return {
      supported: Boolean(shakaDrmSupport),
      details: window.isSecureContext
        ? 'EME requestMediaKeySystemAccess unavailable'
        : 'Insecure context (HTTPS or localhost required for EME ClearKey)',
    };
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
    return { supported: true, details: 'org.w3.clearkey available' };
  } catch (err) {
    const fallbackSupported = Boolean(shakaDrmSupport);
    const reason = err instanceof Error ? err.message : String(err);
    return {
      supported: fallbackSupported,
      details: fallbackSupported ? `probe fallback: ${reason}` : reason,
    };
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
    } catch (err) {
      console.warn('[SNV-TV] shaka.Player.probeSupport() failed:', err);
    }
    const clearKey = await detectClearKeySupport(clearKeyFromProbe);
    const caps: BrowserMediaCapabilities = {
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
      clearKeySupported: clearKey.supported,
      clearKeyDetails: clearKey.details,
    };
    return caps;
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

function isNonRetryableStreamError(code?: number, httpStatus?: number): boolean {
  if (httpStatus === 404 || httpStatus === 410 || httpStatus === 450 || httpStatus === 451) {
    return true;
  }
  if (httpStatus === 500 || httpStatus === 502 || httpStatus === 503) {
    return true;
  }
  return (
    code === 3014 ||
    code === 3015 ||
    code === 3016 ||
    code === 6000 ||
    code === 6001 ||
    code === 6007 ||
    code === 6012 ||
    code === 6020
  );
}

function describeMediaError(mediaError: MediaError | null): string | undefined {
  if (!mediaError) return undefined;
  const labels: Record<number, string> = {
    1: 'MEDIA_ERR_ABORTED',
    2: 'MEDIA_ERR_NETWORK',
    3: 'MEDIA_ERR_DECODE',
    4: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
  };
  return labels[mediaError.code] || `MEDIA_ERR_${mediaError.code}`;
}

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
  const capabilitiesRef = useRef<BrowserMediaCapabilities | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const autoRecoveredRef = useRef(false);
  const channelRef = useRef<Channel | null>(channel);
  channelRef.current = channel;
  const onRefreshTokensRef = useRef(onRefreshTokens);
  onRefreshTokensRef.current = onRefreshTokens;

  const [playerReady, setPlayerReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [autoplayMutedHint, setAutoplayMutedHint] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [activeMenu, setActiveMenu] = useState<'none' | 'quality' | 'audio'>('none');
  const [guideDrawerOpen, setGuideDrawerOpen] = useState(false);
  const [drawerFilter, setDrawerFilter] = useState('');
  const [qualities, setQualities] = useState<QualityTrack[]>([]);
  const [autoQuality, setAutoQuality] = useState(true);
  const [currentResolution, setCurrentResolution] = useState<string>('');
  const [audioLanguages, setAudioLanguages] = useState<string[]>([]);
  const [activeAudioLang, setActiveAudioLang] = useState<string>('');
  const [streamError, setStreamError] = useState<StreamErrorState | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const streamMode = 'relay' as const;
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [refreshingTokens, setRefreshingTokens] = useState(false);

  useEffect(() => {
    autoRecoveredRef.current = false;
  }, [channel?.id, channel?.streamUrl]);

  const scheduleHideControls = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setActiveMenu('none');
      setShowControls(false);
    }, 3500);
  }, []);

  useEffect(() => {
    if (channel?.id) {
      scheduleHideControls();
    }
  }, [channel?.id, scheduleHideControls]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const refreshTracksInfo = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      const variants = player.getVariantTracks();
      const seen = new Map<number, QualityTrack>();
      for (const v of variants) {
        if (!v.height) continue;
        const existing = seen.get(v.height);
        if (!existing || v.bandwidth > existing.bandwidth) {
          seen.set(v.height, {
            id: v.id,
            height: v.height,
            bandwidth: v.bandwidth,
            active: v.active,
          });
        }
      }
      const sorted = Array.from(seen.values()).sort((a, b) => b.height - a.height);
      setQualities(sorted);
      const activeTrack = variants.find((v) => v.active);
      if (activeTrack && activeTrack.height) {
        const mbps = (activeTrack.bandwidth / 1_000_000).toFixed(1);
        setCurrentResolution(`${activeTrack.height}p · ${mbps} Mbps`);
      }
      const langs = player.getAudioLanguages().filter(Boolean);
      setAudioLanguages(Array.from(new Set(langs)));
      if (activeTrack?.language) {
        setActiveAudioLang(activeTrack.language);
      }
    } catch {
      // ignore
    }
  }, []);

  // Initialize Shaka Player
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

    player
      .attach(video)
      .then(() => {
        if (mounted) setPlayerReady(true);
      })
      .catch((e) => console.error('[Shaka attach]', e));

    const onErrorEvent = (event: Event) => {
      const detail = (event as CustomEvent).detail as {
        severity?: number;
        code?: number;
        data?: unknown[];
      };
      if (!mounted) return;
      const activeCh = channelRef.current;
      const httpStatus =
        detail?.code === 1001 && Array.isArray(detail.data)
          ? Number(detail.data[1])
          : undefined;

      // Smart Codec 3016 Auto-Fallback
      if (detail?.code === 3016) {
        try {
          const variants = player.getVariantTracks();
          const avcTrack = variants.find(
            (t) => (t.videoCodec || '').toLowerCase().startsWith('avc') && (t.height || 0) <= 720
          );
          if (avcTrack) {
            player.selectVariantTrack(avcTrack, true);
            video.play().catch(() => { });
            return;
          }
        } catch { }
      }

      if (detail && detail.severity === shaka.util.Error.Severity.CRITICAL) {
        const nonRetryable = isNonRetryableStreamError(detail.code, httpStatus);
        if (!nonRetryable && !autoRecoveredRef.current) {
          autoRecoveredRef.current = true;
          if (activeCh?.cookie && (httpStatus === 403 || httpStatus === 401)) {
            onRefreshTokensRef.current()
              .catch(() => { })
              .finally(() => {
                if (mounted) setRetryCount((c) => c + 1);
              });
          } else {
            setRetryCount((c) => c + 1);
          }
          return;
        }
        setIsBuffering(false);
        if (detail.code === 3016) {
          setStreamError({
            code: 3016,
            title: 'Decoder Playback Error (3016)',
            message: 'Video decoder encountered unsupported HEVC/AC-3 codec. Try switching server below.',
          });
        } else if (httpStatus === 403 || httpStatus === 401) {
          setStreamError({
            code: detail.code,
            httpStatus,
            title: 'Channel Token Expired',
            message: 'Broadcast token expired. Click Retry to re-fetch fresh keys.',
          });
        } else {
          setStreamError({
            code: detail.code,
            httpStatus,
            title: 'Channel Unavailable',
            message: 'Unable to connect to broadcast stream. Try Retrying or switching Server.',
          });
        }
      }
    };

    const onBuffering = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (mounted) setIsBuffering(Boolean(detail?.buffering));
    };

    const onAdaptation = () => {
      if (mounted) refreshTracksInfo();
    };

    player.addEventListener('error', onErrorEvent);
    player.addEventListener('buffering', onBuffering);
    player.addEventListener('adaptation', onAdaptation);
    player.addEventListener('trackschanged', onAdaptation);

    const onPlay = () => mounted && setIsPlaying(true);
    const onPause = () => mounted && setIsPlaying(false);
    const onVolumeChange = () => {
      if (!mounted || !video) return;
      setIsMuted(video.muted);
      setVolume(video.volume);
    };

    const onVideoError = () => {
      if (!mounted) return;
      setIsBuffering(false);
      setStreamError((prev) =>
        prev?.code
          ? prev
          : {
            code: 3016,
            title: 'Decoder Playback Error (3016)',
            message: 'Video decoder encountered unsupported format or frame issue. Try switching server.',
          }
      );
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('volumechange', onVolumeChange);
    video.addEventListener('error', onVideoError);

    return () => {
      mounted = false;
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('volumechange', onVolumeChange);
      video.removeEventListener('error', onVideoError);
      player.removeEventListener('error', onErrorEvent);
      player.removeEventListener('buffering', onBuffering);
      player.removeEventListener('adaptation', onAdaptation);
      player.removeEventListener('trackschanged', onAdaptation);
      player.destroy().catch(() => { });
      playerRef.current = null;
    };
  }, [refreshTracksInfo]);

  // Load Channel with Full Relay Proxy & DRM ClearKeys
  useEffect(() => {
    const player = playerRef.current;
    const video = videoRef.current;
    if (!playerReady || !player || !video || !channel) return;

    if (!channel.streamUrl) {
      setIsBuffering(false);
      setStreamError({
        title: 'Stream Unavailable',
        message: 'No stream URL found for this channel.',
      });
      return;
    }

    let cancelled = false;
    setStreamError(null);
    setIsBuffering(true);
    setIsPlaying(false);
    setQualities([]);
    setCurrentResolution('');
    setAudioLanguages([]);
    setAutoQuality(true);
    setActiveMenu('none');
    setAutoplayMutedHint(false);

    const loadStream = async (appendCookieQuery: boolean, bypassRelay = false) => {
      const clearKeys = mergeChannelClearKeys(channel);
      let caps: BrowserMediaCapabilities | null = capabilitiesRef.current;

      try {
        caps = await detectBrowserCapabilities();
        capabilitiesRef.current = caps;
        if (cancelled) return;

        await player.unload();
        if (cancelled) return;

        player.resetConfiguration();

        // Register Network Filters (Relay Proxy is MANDATORY for CORS Bypass)
        const netEngine = player.getNetworkingEngine();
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

            request.uris = request.uris.map((uri) => {
              if (!/^https?:\/\//i.test(uri)) return uri;

              // 1. App Relay Proxy Route
              if (streamMode === 'relay' && !bypassRelay) {
                if (uri.includes('/api/stream-proxy?') || uri.includes('/api/stream?')) return uri;
                return `${window.location.origin}/api/stream-proxy?ch=${encodeURIComponent(channel.id)}&url=${encodeURIComponent(uri)}`;
              }

              // 2. Custom Worker Proxy Base
              if (!channel.proxyBase) return uri;
              if (uri.startsWith(channel.proxyBase)) return uri;

              let target = uri;
              if (
                appendCookieQuery &&
                channel.cookie &&
                target.includes('cdn.jio.com') &&
                !target.includes('__hdnea__=')
              ) {
                target += (target.includes('?') ? '&' : '?') + channel.cookie;
              }
              return `${channel.proxyBase}${encodeURIComponent(target)}`;
            });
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
          maxAttempts: 3,
          baseDelay: 300,
          backoffFactor: 1.5,
          fuzzFactor: 0.35,
          timeout: 12000,
          stallTimeout: 8000,
          connectionTimeout: 8000,
        };

        const preferredVideoCodecs = caps.hevcSupported ? [] : ['avc1'];
        const preferredAudioCodecs =
          caps.ac3Supported || caps.eac3Supported ? [] : ['mp4a.40.2', 'mp4a.40.5'];

        // Live Makhan-Smooth Config
        player.configure({
          drm: {
            clearKeys,
          },
          preferredVideoCodecs,
          preferredAudioCodecs,
          abr: {
            enabled: true,
            defaultBandwidthEstimate: 2_500_000,
          },
          streaming: {
            bufferingGoal: 5,
            rebufferingGoal: 0.3,
            segmentPrefetchLimit: 2,
            stallEnabled: true,
            stallThreshold: 0.8,
            stallSkip: 0.1,
            jumpLargeGaps: true,
            smallGapLimit: 0.5,
            ignoreTextStreamFailures: true,
            alwaysStreamText: false,
            retryParameters,
          },
          manifest: {
            dash: {
              ignoreMinBufferTime: true,
              autoCorrectDrift: true,
            },
            retryParameters,
          },
        });

        const loadTarget = channel.proxyBase ? channel.innerUrl : channel.streamUrl;
        await player.load(loadTarget);
        if (cancelled) return;

        refreshTracksInfo();
        setIsBuffering(false);
        video.volume = volume;

        try {
          video.muted = false;
          await video.play();
          setAutoplayMutedHint(false);
        } catch {
          try {
            video.muted = true;
            await video.play();
            setIsMuted(true);
            setAutoplayMutedHint(true);
          } catch { }
        }
      } catch (err: unknown) {
        if (cancelled) return;
        const shakaErr = err as { code?: number; data?: unknown[] };
        const httpStatus =
          shakaErr?.code === 1001 && Array.isArray(shakaErr.data)
            ? Number(shakaErr.data[1])
            : undefined;

        // Fallback: If relay failed on a direct HTTPS stream, try direct bypass
        if (
          streamMode === 'relay' &&
          !bypassRelay &&
          !channel.cookie &&
          !channel.proxyBase &&
          /^https:\/\//i.test(channel.innerUrl)
        ) {
          await loadStream(false, true);
          return;
        }

        if (!autoRecoveredRef.current) {
          autoRecoveredRef.current = true;
          if (channel.cookie && (httpStatus === 403 || httpStatus === 401)) {
            await onRefreshTokensRef.current().catch(() => { });
          }
          if (!cancelled) {
            setRetryCount((c) => c + 1);
          }
          return;
        }

        setIsBuffering(false);
        setStreamError({
          code: shakaErr?.code,
          httpStatus,
          title: 'Channel Unavailable',
          message: 'Unable to stream channel. Try clicking Retry or switch Server.',
        });
      }
    };

    loadStream(false, false);

    return () => {
      cancelled = true;
    };
  }, [playerReady, channel?.id, channel?.streamUrl, retryCount, streamMode, refreshTracksInfo, volume]);

  // Fullscreen Sync
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => { });
    } else {
      video.pause();
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) {
      video.volume = 0.8;
    }
    setAutoplayMutedHint(false);
    scheduleHideControls();
  }, [scheduleHideControls]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch { }
    scheduleHideControls();
  }, [scheduleHideControls]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (e.key === ' ' || e.key === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        toggleMute();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        setGuideDrawerOpen(false);
        setActiveMenu('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, toggleMute, toggleFullscreen]);

  const handleVolumeSlider = (val: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = val;
    video.muted = val === 0;
    setVolume(val);
    setIsMuted(val === 0);
    setAutoplayMutedHint(false);
    scheduleHideControls();
  };

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch { }
  };

  const jumpToLive = () => {
    const player = playerRef.current;
    const video = videoRef.current;
    if (!player || !video) return;
    const range = player.seekRange();
    if (range.end > 0) {
      video.currentTime = Math.max(range.start, range.end - 2);
      video.play().catch(() => { });
    }
    scheduleHideControls();
  };

  const selectQuality = (trackId: number | 'auto') => {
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
        setCurrentResolution(`${track.height}p · ${(track.bandwidth / 1_000_000).toFixed(1)} Mbps`);
      }
    }
    setActiveMenu('none');
    scheduleHideControls();
  };

  const selectAudioLanguage = (lang: string) => {
    const player = playerRef.current;
    if (!player) return;
    player.selectAudioLanguage(lang);
    setActiveAudioLang(lang);
    setActiveMenu('none');
    scheduleHideControls();
  };

  const handleCopyStream = () => {
    if (!channel) return;
    navigator.clipboard?.writeText(channel.streamUrl).catch(() => { });
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleRefreshAndRetry = async () => {
    setRefreshingTokens(true);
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
          String(ch.channelNo).includes(q) ||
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
  const nextProg = epgSummary?.next || null;
  const progressPct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
  const osdVisible =
    showControls || !isPlaying || Boolean(streamError) || guideDrawerOpen || activeMenu !== 'none';

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onTouchStart={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying && activeMenu === 'none' && !guideDrawerOpen) {
          setShowControls(false);
        }
      }}
      className={`relative w-full bg-black overflow-hidden select-none ${isFullscreen
          ? 'h-[100dvh] rounded-none'
          : theaterMode
            ? 'aspect-video max-h-[72dvh] lg:rounded-2xl border-y lg:border border-white/10'
            : 'aspect-video max-h-[58dvh] lg:rounded-2xl border-y lg:border border-white/10'
        }`}
    >
      <video
        ref={videoRef}
        playsInline
        onClick={togglePlay}
        className="w-full h-full object-contain bg-black cursor-pointer"
      />

      {!channel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#080A0F] text-white/60 p-4 text-center">
          <Tv className="w-8 h-8 text-white/40 mb-2" />
          <p className="text-xs sm:text-sm font-medium text-white">Select a channel to watch</p>
        </div>
      )}

      {channel && isBuffering && !streamError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/35 pointer-events-none z-10">
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#080A0F]/85 backdrop-blur-xl border border-white/10">
            <Loader2 className="w-4 h-4 text-white animate-spin" />
            <span className="text-xs font-medium text-white/90">Tuning {channel.name}</span>
          </div>
        </div>
      )}

      {autoplayMutedHint && isPlaying && !streamError && (
        <button
          onClick={toggleMute}
          className="absolute top-12 sm:top-16 right-3 sm:right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#080A0F] text-xs font-semibold shadow-sm"
        >
          <VolumeX className="w-3.5 h-3.5" />
          Unmute
        </button>
      )}

      {channel && streamError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#080A0F]/88 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
          <div className="max-w-sm w-full rounded-2xl p-3.5 sm:p-4 bg-white/[0.05] backdrop-blur-xl border border-white/10 my-auto">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/[0.08] border border-white/10 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-white/75" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
                  {streamError.title}
                </h3>
                <p className="text-[11px] sm:text-xs text-white/60 mt-1 leading-snug">
                  {streamError.message}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      autoRecoveredRef.current = false;
                      if (
                        channel.cookie &&
                        (streamError.httpStatus === 403 || streamError.httpStatus === 401)
                      ) {
                        handleRefreshAndRetry();
                      } else {
                        setRetryCount((c) => c + 1);
                      }
                    }}
                    disabled={refreshingTokens}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#080A0F] hover:bg-white/90 text-xs font-semibold transition-colors disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshingTokens ? 'animate-spin' : ''}`} />
                    {refreshingTokens ? 'Retrying...' : 'Retry'}
                  </button>
                  <button
                    onClick={onNextChannel}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white text-xs font-medium transition-colors border border-white/10"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    Next Channel
                  </button>
                </div>
                {onSelectSource && sources && sources.length > 1 && (
                  <div className="mt-2.5 pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-white/40 mr-0.5">
                      Try Server:
                    </span>
                    {sources
                      .filter((s) => s.id !== activeSourceId && s.ok)
                      .map((s) => (
                        <button
                          key={s.id}
                          onClick={() => onSelectSource(s.id as PlaylistSourceId)}
                          className="px-2.5 py-1 rounded-full bg-white/[0.07] hover:bg-white hover:text-[#080A0F] border border-white/12 text-[11px] font-medium text-white/85 transition-colors"
                        >
                          {s.label}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOP SET-TOP BOX OSD BAR */}
      {channel && !streamError && (
        <div
          className={`absolute top-0 inset-x-0 z-10 px-2.5 py-2 sm:p-4 bg-gradient-to-b from-black/80 via-black/35 to-transparent transition-opacity duration-200 ${osdVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <ChannelLogo src={channel.logo} name={channel.name} size="xs" className="sm:w-9 sm:h-9 sm:rounded-lg sm:p-1" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-[11px] sm:text-xs font-medium text-white/60 tabular-nums shrink-0">
                    {channel.channelNo}
                  </span>
                  <h2 className="text-xs sm:text-[15px] font-semibold text-white truncate">
                    {channel.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 text-white/90 text-[9px] sm:text-[10px] font-medium shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    LIVE
                  </span>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-white/55 mt-0.5">
                  <span>{channel.language}</span>
                  <span>·</span>
                  <span>{channel.genre}</span>
                  {channel.isHD && (
                    <>
                      <span>·</span>
                      <span>HD</span>
                    </>
                  )}
                  {currentResolution && (
                    <>
                      <span>·</span>
                      <span className="tabular-nums text-white/75">{currentResolution}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  setGuideDrawerOpen((v) => !v);
                  scheduleHideControls();
                }}
                title="In-Player Channel Guide"
                className={`inline-flex items-center gap-1.5 h-7 sm:h-8 px-2.5 rounded-full border text-[11px] sm:text-xs font-medium transition-colors ${guideDrawerOpen
                    ? 'bg-white text-[#080A0F] border-white'
                    : 'bg-black/50 hover:bg-white/15 border-white/15 text-white/90'
                  }`}
              >
                <ListVideo className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Channels</span>
              </button>
              <button
                onClick={handleCopyStream}
                title="Copy Stream URL"
                className="hidden sm:flex w-8 h-8 rounded-full bg-black/50 hover:bg-white/15 border border-white/15 items-center justify-center text-white/80 hover:text-white transition-colors"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
              <button
                onClick={() => onToggleFavorite(channel.id)}
                title={isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border flex items-center justify-center transition-colors ${isFavorite
                    ? 'bg-white/15 border-white/40 text-white'
                    : 'bg-black/50 hover:bg-white/15 border-white/15 text-white/75 hover:text-white'
                  }`}
              >
                <Star className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isFavorite ? 'fill-white text-white' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM SET-TOP BOX BANNER + CONTROLS */}
      {channel && !streamError && (
        <div
          className={`absolute bottom-0 inset-x-0 z-10 px-2.5 sm:px-4 pb-2 sm:pb-3 pt-6 sm:pt-10 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${osdVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
        >
          {(nowProg || nextProg) && (
            <div
              className={`${isFullscreen ? 'block' : 'hidden sm:block'
                } mb-2.5 rounded-xl bg-white/[0.06] backdrop-blur-xl border border-white/10 px-3 py-2`}
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-300 shrink-0">
                    Now
                  </span>
                  <span className="font-medium text-white truncate">
                    {nowProg ? nowProg.title : 'Live Broadcast'}
                  </span>
                  {nowProg && (
                    <span className="text-[11px] text-white/55 tabular-nums shrink-0">
                      {formatTimeIST(nowProg.start)} – {formatTimeIST(nowProg.stop)}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0 text-[11px]">
                  {nowProg && (
                    <span className="text-emerald-300/90 font-medium tabular-nums">
                      {formatRemaining(nowProg.stop, nowMs)}
                    </span>
                  )}
                  {nextProg && (
                    <span className="hidden md:inline text-white/55 truncate max-w-[240px]">
                      <span className="text-sky-300/85">Next:</span>{' '}
                      <span className="text-white/90">{nextProg.title}</span>{' '}
                      <span className="tabular-nums text-white/50">({formatTimeIST(nextProg.start)})</span>
                    </span>
                  )}
                </div>
              </div>
              {nowProg && (
                <div className="w-full h-[3px] rounded-full bg-white/15 overflow-hidden mt-1.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                onClick={togglePlay}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
                title="Play / Pause (Space)"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>

              <div className="flex items-center bg-white/10 rounded-full p-0.5 border border-white/10">
                <button
                  onClick={() => {
                    onPrevChannel();
                    scheduleHideControls();
                  }}
                  title="Previous Channel (Arrow Up)"
                  className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors"
                >
                  <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <span className="text-[10px] font-medium text-white/60 px-0.5 sm:px-1 tabular-nums">CH</span>
                <button
                  onClick={() => {
                    onNextChannel();
                    scheduleHideControls();
                  }}
                  title="Next Channel (Arrow Down)"
                  className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/85 hover:text-white transition-colors"
                >
                  <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={toggleMute}
                  title="Mute / Unmute (M)"
                  className="w-8 h-8 rounded-full hover:bg-white/15 text-white/85 hover:text-white flex items-center justify-center transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-white/60" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeSlider(Number(e.target.value))}
                  aria-label="Volume"
                  className="hidden sm:block w-20 tv-slider"
                />
              </div>

              <button
                onClick={jumpToLive}
                className="px-2 sm:px-2.5 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white/90 text-[10px] sm:text-[11px] font-medium flex items-center gap-1 transition-colors"
                title="Sync to Live Edge"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Live
              </button>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 relative">
              {audioLanguages.length > 1 && (
                <div className="relative">
                  <button
                    onClick={() => {
                      setActiveMenu(activeMenu === 'audio' ? 'none' : 'audio');
                      scheduleHideControls();
                    }}
                    className="flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white transition-colors"
                    title="Audio Language"
                  >
                    <Languages className="w-3.5 h-3.5 text-white/75" />
                    <span className="uppercase">{activeAudioLang || 'AUD'}</span>
                  </button>
                  {activeMenu === 'audio' && (
                    <div className="absolute bottom-9 right-0 w-36 glass-panel rounded-xl p-1.5 z-30">
                      <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-white/45">
                        Audio
                      </p>
                      {audioLanguages.map((lang) => (
                        <button
                          key={lang}
                          onClick={() => selectAudioLanguage(lang)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium uppercase transition-colors ${activeAudioLang === lang
                              ? 'bg-white text-[#080A0F] font-semibold'
                              : 'text-white/80 hover:bg-white/10'
                            }`}
                        >
                          {lang}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {qualities.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => {
                      setActiveMenu(activeMenu === 'quality' ? 'none' : 'quality');
                      scheduleHideControls();
                    }}
                    className="flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white transition-colors"
                    title="Stream Quality"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-white/75" />
                    <span className="tabular-nums">
                      {autoQuality ? 'Auto' : currentResolution.split(' ')[0] || 'HD'}
                    </span>
                  </button>
                  {activeMenu === 'quality' && (
                    <div className="absolute bottom-9 right-0 w-44 glass-panel rounded-xl p-1.5 z-30">
                      <p className="px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-white/45">
                        Quality
                      </p>
                      <button
                        onClick={() => selectQuality('auto')}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${autoQuality
                            ? 'bg-white text-[#080A0F] font-semibold'
                            : 'text-white/80 hover:bg-white/10'
                          }`}
                      >
                        <span>Auto (ABR)</span>
                        {autoQuality && <Check className="w-3.5 h-3.5" />}
                      </button>
                      {qualities.map((q) => (
                        <button
                          key={q.id}
                          onClick={() => selectQuality(q.id)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${!autoQuality && q.active
                              ? 'bg-white text-[#080A0F] font-semibold'
                              : 'text-white/80 hover:bg-white/10'
                            }`}
                        >
                          <span className="tabular-nums">{q.height}p</span>
                          <span className="tabular-nums text-[10px] opacity-70">
                            {(q.bandwidth / 1_000_000).toFixed(1)}M
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={onToggleTheater}
                title={theaterMode ? 'Standard Layout' : 'Expanded Player'}
                className={`hidden xl:flex w-8 h-8 rounded-full items-center justify-center transition-colors ${theaterMode
                    ? 'bg-white text-[#080A0F]'
                    : 'hover:bg-white/15 text-white/80 hover:text-white'
                  }`}
              >
                <RectangleHorizontal className="w-4 h-4" />
              </button>

              <button
                onClick={togglePiP}
                title="Picture-in-Picture"
                className="hidden sm:flex w-8 h-8 rounded-full hover:bg-white/15 text-white/80 hover:text-white items-center justify-center transition-colors"
              >
                <PictureInPicture2 className="w-4 h-4" />
              </button>

              <button
                onClick={toggleFullscreen}
                title="Fullscreen / Rotate (F)"
                className="w-8 h-8 rounded-full bg-white/10 sm:bg-transparent hover:bg-white/20 text-white flex items-center justify-center transition-colors"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHANNEL GUIDE DRAWER */}
      {guideDrawerOpen && (
        <div className="absolute inset-0 z-30 flex justify-end">
          <div className="flex-1 bg-black/40" onClick={() => setGuideDrawerOpen(false)} />
          <aside className="w-[88%] sm:w-96 h-full bg-[#080A0F]/92 backdrop-blur-2xl border-l border-white/10 flex flex-col">
            <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-white/85">
                  Channel Guide
                </h3>
                <p className="text-[11px] text-white/45 truncate tabular-nums">
                  {activeCategory.label} · {drawerChannels.length}
                </p>
              </div>
              <button
                onClick={() => setGuideDrawerOpen(false)}
                aria-label="Close Channel Guide"
                className="w-7 h-7 rounded-full bg-white/[0.08] hover:bg-white/[0.15] flex items-center justify-center text-white/75 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-3 py-2 border-b border-white/[0.07] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {quickCategories.map((cat) => {
                const active = activeCategory.type === cat.type && activeCategory.value === cat.value;
                return (
                  <button
                    key={`${cat.type}_${cat.value}`}
                    onClick={() => onSelectCategory(cat)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${active
                        ? 'bg-white text-[#080A0F]'
                        : 'bg-white/[0.06] text-white/70 hover:bg-white/[0.12] hover:text-white'
                      }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="px-3 py-2 border-b border-white/[0.07] shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={drawerFilter}
                  onChange={(e) => setDrawerFilter(e.target.value)}
                  placeholder="Filter channels or shows..."
                  className="w-full h-8 rounded-lg bg-white/[0.06] border border-white/10 focus:border-white/30 pl-8 pr-7 text-xs text-white placeholder:text-white/40 outline-none"
                />
                {drawerFilter && (
                  <button
                    onClick={() => setDrawerFilter('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {drawerChannels.map((ch) => {
                const isCurrent = ch.id === channel?.id;
                const epg = allEpgSummary[ch.id];
                const chNow = epg?.now || null;
                return (
                  <button
                    key={ch.id}
                    onClick={() => {
                      onSelectChannel(ch);
                      scheduleHideControls();
                    }}
                    className={`w-full min-h-[46px] flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left border transition-colors ${isCurrent
                        ? 'bg-white/[0.12] border-white/60'
                        : 'bg-white/[0.02] hover:bg-white/[0.07] border-transparent hover:border-white/15'
                      }`}
                  >
                    <span className="w-8 text-[11px] font-medium text-white/45 tabular-nums shrink-0">
                      {ch.channelNo}
                    </span>
                    <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-white truncate">{ch.name}</span>
                        {ch.isHD && (
                          <span className="text-[9px] text-white/50 font-medium shrink-0">HD</span>
                        )}
                      </div>
                      <p className="text-[11px] text-white/50 truncate">
                        {chNow ? chNow.title : `${ch.language} · ${ch.genre}`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
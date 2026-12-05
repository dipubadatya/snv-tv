
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import Hls from 'hls.js';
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
  AlertCircle,
  Copy,
  Check,
  Tv,
  RectangleHorizontal,
  Loader2,
  ListVideo,
  X,
  Search,
  SkipForward,
  Radio,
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

const LANG_NAMES: Record<string, string> = {
  hi: 'Hindi',
  hin: 'Hindi',
  hindi: 'Hindi',
  en: 'English',
  eng: 'English',
  english: 'English',
  ta: 'Tamil',
  tam: 'Tamil',
  tamil: 'Tamil',
  te: 'Telugu',
  tel: 'Telugu',
  telugu: 'Telugu',
  or: 'Odia',
  ori: 'Odia',
  odia: 'Odia',
  oriya: 'Odia',
  bn: 'Bengali',
  ben: 'Bengali',
  bengali: 'Bengali',
  mr: 'Marathi',
  mar: 'Marathi',
  marathi: 'Marathi',
  gu: 'Gujarati',
  guj: 'Gujarati',
  gujarati: 'Gujarati',
  kn: 'Kannada',
  kan: 'Kannada',
  kannada: 'Kannada',
  ml: 'Malayalam',
  mal: 'Malayalam',
  malayalam: 'Malayalam',
  pa: 'Punjabi',
  pan: 'Punjabi',
  punjabi: 'Punjabi',
  bho: 'Bhojpuri',
  ur: 'Urdu',
  urd: 'Urdu',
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

async function detectClearKeySupport(shakaDrmSupport?: shaka.extern.DrmSupportType | null): Promise<boolean> {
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
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
  const isHttpStream = /^http:\/\//i.test(target);
  if (isHttpsPage && isHttpStream) return false;
  if (!/^https?:\/\//i.test(target)) return false;
  if (!channel.cookie || !channel.cookie.includes('__hdnea__=')) return false;
  // JioTV / VGCDN / SFlex CDNs send ACAO: * and accept ?__hdnea__=... directly from Indian browsers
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
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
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

  // Recovery & Watchdog Trackers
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
  const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
  const [activeAudioLang, setActiveAudioLang] = useState<string>('');
  const [streamError, setStreamError] = useState<StreamErrorState | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [refreshingTokens, setRefreshingTokens] = useState(false);

  // Smooth buffering debouncer: avoids flickering during micro chunk-swaps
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

  // Clean trackers on channel change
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
      setActiveMenu('none');
      setShowControls(false);
    }, 3800);
  }, []);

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

  // Inspect tracks for active engine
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
          const mbps = ((activeLvl.bitrate || 0) / 1_000_000).toFixed(1);
          setCurrentResolution(`${activeLvl.height}p · ${mbps}M`);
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
        const mbps = (activeTrack.bandwidth / 1_000_000).toFixed(1);
        setCurrentResolution(`${activeTrack.height}p · ${mbps}M`);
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

  // Initialize Shaka Player instance & HTML5 video telemetry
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
              .catch(() => {})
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
        title: 'Stream Paused',
        message: 'Live stream temporarily interrupted. Reconnecting shortly.',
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
            video.play().catch(() => {});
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

    const onVolumeChange = () => {
      if (!mounted || !video) return;
      setIsMuted(video.muted);
      setVolume(video.volume);
    };

    const onVideoError = () => {
      if (!mounted) return;
      if (activeEngineRef.current === 'hls' && hlsRef.current && hlsMediaRecoveryCountRef.current < 2) {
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
    video.addEventListener('volumechange', onVolumeChange);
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
      video.removeEventListener('volumechange', onVolumeChange);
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
      player.destroy().catch(() => {});
      playerRef.current = null;
    };
  }, [refreshTracksInfo, setBufferingDebounced]);

  // Gentle Anti-Freeze Watchdog (8s)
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
        video.play().catch(() => {});
      }
    }, 1500);
    return () => window.clearInterval(interval);
  }, [channel, streamError]);

  // Load Channel Stream (Dual Engine: Hls.js & Shaka)
  useEffect(() => {
    const shakaPlayer = playerRef.current;
    const video = videoRef.current;
    if (!playerReady || !shakaPlayer || !video || !channel) return;
    if (!channel.streamUrl) {
      setBufferingDebounced(false, 0);
      setStreamError({
        title: 'Channel Offline',
        message: 'No stream source configured for this channel.',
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
    setActiveMenu('none');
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
        } catch {
          // ignore autoplay restrictions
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
          await onRefreshTokensRef.current().catch(() => {});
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
        title: 'Channel Unavailable',
        message: 'Live feed could not be reached right now.',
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

      // Engine 1: Hls.js (Optimized Live Cache for Phones & Desktops)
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
          maxBufferLength: 12,       // Low memory consumption for phones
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
          handleLoadFailure(proxyMode, httpStatus).catch(() => {});
        });

        hls.attachMedia(video);
        hls.loadSource(rawTarget);
        return;
      }

      // Engine 2: Shaka Player (ClearKey DRM & MPD Dash)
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

      // Engine 3: Native Fallback (Safari HLS)
      activeEngineRef.current = 'native';
      video.src = rewriteUriForProxyMode(rawTarget, channel, proxyMode, appendCookieQuery, activeSourceId);
      autoAttemptsRef.current = 0;
      lastTimeProgressAtRef.current = Date.now();
      setBufferingDebounced(false, 0);
      setIsReconnecting(false);
      await attemptAutoplay();
    };

    const initialProxyMode = getInitialProxyMode(channel);
    const initialAppendCookie = initialProxyMode === 'direct' && canPlayDirectWithQueryToken(channel);
    loadWithEngine(initialAppendCookie, initialProxyMode).catch(() => {});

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
  }, [playerReady, channel?.id, channel?.streamUrl, retryCount, refreshTracksInfo, setBufferingDebounced]);

  // Fullscreen sync (supports iOS Webkit Safari and Desktop)
  useEffect(() => {
    const onFs = () => {
      const isFs = Boolean(
        document.fullscreenElement ||
          (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement
      );
      setIsFullscreen(isFs);
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      video.play().catch(() => {});
    } else {
      userPausedRef.current = true;
      video.pause();
    }
    scheduleHideControls();
  }, [scheduleHideControls]);

  // Touch & Click Surface Behavior
  const handleVideoSurfaceClick = useCallback(
    (e: React.MouseEvent<HTMLVideoElement>) => {
      const isTouchDevice =
        (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) ||
        window.innerWidth < 768;
      if (isTouchDevice) {
        if (showControls) {
          setActiveMenu('none');
          setShowControls(false);
        } else {
          scheduleHideControls();
        }
      } else {
        e.preventDefault();
        togglePlay();
      }
    },
    [showControls, scheduleHideControls, togglePlay]
  );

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

  // Cross-Platform Fullscreen (Android, iPhone Safari & PC)
  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    const video = videoRef.current;
    if (!el && !video) return;

    try {
      if (!document.fullscreenElement) {
        if (el?.requestFullscreen) {
          await el.requestFullscreen();
        } else if ((video as unknown as { webkitEnterFullscreen?: () => void })?.webkitEnterFullscreen) {
          // Native iOS Safari video fullscreen
          (video as unknown as { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch {
      // ignore
    }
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
      video.play().catch(() => {});
      scheduleHideControls();
      return;
    }
    const player = playerRef.current;
    if (!player) return;
    const range = player.seekRange();
    if (range.end > 0) {
      video.currentTime = Math.max(range.start, range.end - 2);
      video.play().catch(() => {});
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
          setCurrentResolution(`${lvl.height}p · ${((lvl.bitrate || 0) / 1_000_000).toFixed(1)}M`);
        }
      }
      setActiveMenu('none');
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
        setCurrentResolution(`${track.height}p · ${(track.bandwidth / 1_000_000).toFixed(1)}M`);
      }
    }
    setActiveMenu('none');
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
      setActiveMenu('none');
      scheduleHideControls();
      return;
    }
    const player = playerRef.current;
    if (!player) return;
    player.selectAudioLanguage(lang);
    setActiveAudioLang(lang);
    setActiveMenu('none');
    scheduleHideControls();
  };

  const handleCopyStream = () => {
    if (!channel) return;
    navigator.clipboard?.writeText(channel.streamUrl).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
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
  const activeAudioLabel =
    audioTracks.find((a) => a.code === activeAudioLang)?.label ||
    (activeAudioLang ? formatAudioLabel(activeAudioLang) : 'Audio');

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying && activeMenu === 'none' && !guideDrawerOpen) {
          setShowControls(false);
        }
      }}
      className={`relative w-full bg-[#0C0B0B] overflow-hidden select-none ${
        isFullscreen
          ? 'fixed inset-0 z-50 h-[100dvh] w-[100vw] rounded-none'
          : theaterMode
          ? 'aspect-video max-h-[72dvh] lg:rounded-[24px] border-y lg:border border-white/[0.14] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.8)]'
          : 'aspect-video max-h-[58dvh] lg:rounded-[24px] border-y lg:border border-white/[0.14] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.8)]'
      }`}
    >
      {/* Video Surface */}
      <video
        ref={videoRef}
        playsInline
        onClick={handleVideoSurfaceClick}
        className="w-full h-full object-contain bg-black cursor-pointer"
      />

      {/* Empty State Screen */}
      {!channel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141312] text-white/60 p-4 text-center">
          <div className="w-12 h-12 rounded-2xl border border-white/[0.14] bg-white/[0.06] flex items-center justify-center mb-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
            <Tv className="w-6 h-6 text-white/65" />
          </div>
          <p className="text-xs sm:text-sm font-semibold text-white/90">Select a channel to watch</p>
        </div>
      )}

      {/* Minimal Frosted Loading Pill */}
      {channel && (isBuffering || isReconnecting) && !streamError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none z-10">
          <div className="flex items-center gap-2.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full bg-[#181716]/85 border border-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_28px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
            <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
            <span className="text-[11px] sm:text-[12px] font-medium tracking-[-0.01em] text-white/95">
              {isReconnecting ? `Reconnecting…` : `Tuning ${channel.name}`}
            </span>
          </div>
        </div>
      )}

      {/* Autoplay Unmute Hint */}
      {autoplayMutedHint && isPlaying && !streamError && (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute top-14 sm:top-16 right-3 sm:right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#141312] text-xs font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-transform active:scale-95"
        >
          <VolumeX className="w-3.5 h-3.5" />
          <span>Tap to Unmute</span>
        </button>
      )}

      {/* Persistent Error Card */}
      {channel && streamError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#141312]/80 backdrop-blur-xl p-4">
          <div className="w-full max-w-[320px] rounded-[22px] border border-white/[0.18] bg-[#222120]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-3xl text-center">
            <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/25 bg-amber-400/15 text-amber-200">
              <AlertCircle className="h-4 w-4" />
            </div>
            <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-white">
              {streamError.title}
            </h3>
            <p className="mt-1 text-[11px] text-white/55 leading-relaxed">
              {streamError.message}
            </p>
            <div className="mt-3.5 flex items-center justify-center gap-2">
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
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-4 text-[11.5px] font-semibold text-[#141312] shadow-[0_4px_14px_rgba(255,255,255,0.2)] transition-all hover:bg-white/90 active:scale-95 disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${refreshingTokens ? 'animate-spin' : ''}`} />
                <span>{refreshingTokens ? 'Syncing…' : 'Retry'}</span>
              </button>
              <button
                type="button"
                onClick={onNextChannel}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.15] bg-white/[0.08] px-3.5 text-[11.5px] font-medium text-white/90 transition-all hover:bg-white/[0.16] active:scale-95"
              >
                <SkipForward className="h-3 w-3" />
                <span>Next</span>
              </button>
            </div>
            {onSelectSource && sources && sources.length > 1 && (
              <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-center gap-1.5 flex-wrap">
                {sources
                  .filter((s) => s.id !== activeSourceId && s.ok)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectSource(s.id as PlaylistSourceId)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/[0.12] bg-white/[0.06] hover:bg-white hover:text-[#141312] text-[10px] font-medium text-white/80 transition-colors"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span>{s.label}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOP HEADER OSD BAR */}
      {channel && !streamError && (
        <div
          className={`absolute top-0 inset-x-0 z-10 px-3 py-2.5 sm:p-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent transition-opacity duration-200 ${
            osdVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <ChannelLogo
                src={channel.logo}
                name={channel.name}
                size="xs"
                className="sm:w-9 sm:h-9 sm:rounded-[11px] sm:p-1"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-[11px] sm:text-xs font-semibold text-white/55 tabular-nums shrink-0">
                    {channel.channelNo}
                  </span>
                  <h2 className="text-[13px] sm:text-[15px] font-semibold tracking-[-0.015em] text-white truncate">
                    {channel.name}
                  </h2>
                </div>
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-white/60 mt-0.5">
                  <span>{channel.language}</span>
                  <span>·</span>
                  <span>{channel.genre}</span>
                  {channel.isHD && (
                    <>
                      <span>·</span>
                      <span className="font-semibold text-white/80">HD</span>
                    </>
                  )}
                  {currentResolution && (
                    <>
                      <span>·</span>
                      <span className="tabular-nums text-white/80">{currentResolution}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setGuideDrawerOpen((v) => !v);
                  scheduleHideControls();
                }}
                title="In-Player Channel Guide"
                className={`inline-flex items-center gap-1.5 h-7 sm:h-8 px-2.5 sm:px-3 rounded-full border text-[11px] sm:text-xs font-medium backdrop-blur-xl transition-all active:scale-95 ${
                  guideDrawerOpen
                    ? 'bg-white text-[#141312] border-white font-semibold'
                    : 'bg-[#222120]/75 hover:bg-white/[0.16] border-white/[0.16] text-white/90'
                }`}
              >
                <ListVideo className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Guide</span>
              </button>
              <button
                type="button"
                onClick={handleCopyStream}
                title="Copy Stream URL"
                className="hidden sm:flex w-8 h-8 rounded-full bg-[#222120]/70 hover:bg-white/[0.16] border border-white/[0.16] backdrop-blur-xl items-center justify-center text-white/85 hover:text-white transition-all active:scale-95"
              >
                {copiedUrl ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(channel.id)}
                title={isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border backdrop-blur-xl flex items-center justify-center transition-all active:scale-95 ${
                  isFavorite
                    ? 'bg-white/[0.18] border-white/40 text-amber-300'
                    : 'bg-[#222120]/70 hover:bg-white/[0.16] border-white/[0.16] text-white/80 hover:text-white'
                }`}
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    isFavorite ? 'fill-amber-300 text-amber-300' : ''
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM CONTROLS & EPG OSD BAR */}
      {channel && !streamError && (
        <div
          className={`absolute bottom-0 inset-x-0 z-10 px-2.5 sm:px-4 pb-2 sm:pb-3.5 pt-8 bg-gradient-to-t from-black/95 via-black/60 to-transparent transition-opacity duration-200 ${
            osdVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Floating Now/Next Program Ribbon */}
          {(nowProg || nextProg) && (
            <div
              className={`${
                isFullscreen ? 'block' : 'hidden sm:block'
              } mb-2 rounded-2xl bg-[#222120]/80 backdrop-blur-2xl border border-white/[0.14] px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]`}
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-300 shrink-0">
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
                    <span className="text-emerald-300 font-medium tabular-nums">
                      {formatRemaining(nowProg.stop, nowMs)}
                    </span>
                  )}
                </div>
              </div>
              {nowProg && (
                <div className="w-full h-[2.5px] rounded-full bg-white/[0.14] overflow-hidden mt-1">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Primary Control Bar */}
          <div className="flex items-center justify-between gap-1 sm:gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#141312] hover:bg-white/90 flex items-center justify-center shadow-[0_4px_14px_rgba(255,255,255,0.2)] transition-all active:scale-95"
                title="Play / Pause"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
              <div className="flex items-center bg-[#222120]/75 backdrop-blur-xl rounded-full p-0.5 border border-white/[0.14]">
                <button
                  type="button"
                  onClick={() => {
                    onPrevChannel();
                    scheduleHideControls();
                  }}
                  title="Previous Channel"
                  className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-semibold text-white/60 px-0.5 sm:px-1 tabular-nums">
                  CH
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onNextChannel();
                    scheduleHideControls();
                  }}
                  title="Next Channel"
                  className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  title="Mute / Unmute"
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#222120]/70 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-white/90 hover:text-white flex items-center justify-center transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 text-white/65" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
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
                  className="hidden md:block w-16 lg:w-20 tv-slider"
                />
              </div>
              <button
                type="button"
                onClick={jumpToLive}
                className="px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-white/95 text-[10.5px] font-semibold flex items-center gap-1.5 transition-colors"
                title="Sync to Live"
              >
                <Radio className="w-3 h-3 text-emerald-400" />
                <span>Live</span>
              </button>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 relative">
              {audioTracks.length > 1 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMenu(activeMenu === 'audio' ? 'none' : 'audio');
                      scheduleHideControls();
                    }}
                    className="flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-[10.5px] sm:text-[11px] font-medium text-white transition-colors"
                    title="Audio Language"
                  >
                    <Languages className="w-3 h-3 text-white/80" />
                    <span className="max-w-[48px] sm:max-w-[64px] truncate">{activeAudioLabel}</span>
                  </button>
                  {activeMenu === 'audio' && (
                    <div className="absolute bottom-9 right-0 w-36 sm:w-40 max-h-44 overflow-y-auto rounded-2xl border border-white/[0.18] bg-[#222120]/95 p-1 shadow-2xl backdrop-blur-3xl z-30">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                        Audio Track
                      </p>
                      <div className="space-y-0.5 mt-0.5">
                        {audioTracks.map((track) => {
                          const selected = activeAudioLang === track.code;
                          return (
                            <button
                              key={track.code}
                              type="button"
                              onClick={() => selectAudioLanguage(track.code)}
                              className={`w-full flex items-center justify-between px-2 py-1 rounded-xl text-xs transition-colors ${
                                selected
                                  ? 'bg-white text-[#141312] font-semibold'
                                  : 'text-white/85 hover:bg-white/10 font-medium'
                              }`}
                            >
                              <span className="truncate">{track.label}</span>
                              {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {qualities.length > 0 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMenu(activeMenu === 'quality' ? 'none' : 'quality');
                      scheduleHideControls();
                    }}
                    className="flex items-center gap-1 px-2 sm:px-2.5 h-7 sm:h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-[10.5px] sm:text-[11px] font-medium text-white transition-colors"
                    title="Stream Quality"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-white/80" />
                    <span className="tabular-nums">
                      {autoQuality ? 'Auto' : currentResolution.split(' ')[0] || 'HD'}
                    </span>
                  </button>
                  {activeMenu === 'quality' && (
                    <div className="absolute bottom-9 right-0 w-36 sm:w-40 max-h-44 overflow-y-auto rounded-2xl border border-white/[0.18] bg-[#222120]/95 p-1 shadow-2xl backdrop-blur-3xl z-30">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                        Quality
                      </p>
                      <div className="space-y-0.5 mt-0.5">
                        <button
                          type="button"
                          onClick={() => selectQuality('auto')}
                          className={`w-full flex items-center justify-between px-2 py-1 rounded-xl text-xs transition-colors ${
                            autoQuality
                              ? 'bg-white text-[#141312] font-semibold'
                              : 'text-white/85 hover:bg-white/10 font-medium'
                          }`}
                        >
                          <span>Auto (ABR)</span>
                          {autoQuality && <Check className="w-3.5 h-3.5" />}
                        </button>
                        {qualities.map((q) => (
                          <button
                            key={q.id}
                            type="button"
                            onClick={() => selectQuality(q.id)}
                            className={`w-full flex items-center justify-between px-2 py-1 rounded-xl text-xs transition-colors ${
                              !autoQuality && q.active
                                ? 'bg-white text-[#141312] font-semibold'
                                : 'text-white/85 hover:bg-white/10 font-medium'
                            }`}
                          >
                            <span className="tabular-nums">{q.height}p</span>
                            <span className="tabular-nums text-[10px] opacity-70">
                              {(q.bandwidth / 1_000_000).toFixed(1)}M
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={onToggleTheater}
                title={theaterMode ? 'Standard Mode' : 'Expanded Player'}
                className={`hidden xl:flex w-8 h-8 rounded-full border backdrop-blur-xl items-center justify-center transition-colors ${
                  theaterMode
                    ? 'bg-white text-[#141312] border-white'
                    : 'bg-[#222120]/70 hover:bg-white/15 border-white/[0.14] text-white/85 hover:text-white'
                }`}
              >
                <RectangleHorizontal className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={togglePiP}
                title="Picture-in-Picture"
                className="hidden sm:flex w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#222120]/70 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-white/85 hover:text-white items-center justify-center transition-colors"
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title="Fullscreen"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#222120]/75 hover:bg-white/20 border border-white/[0.16] backdrop-blur-xl text-white flex items-center justify-center transition-colors"
              >
                {isFullscreen ? (
                  <Minimize className="w-3.5 h-3.5" />
                ) : (
                  <Maximize className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE-RESPONSIVE CHANNEL GUIDE DRAWER */}
      {guideDrawerOpen && (
        <div className="absolute inset-0 z-30 flex justify-end">
          <div
            className="flex-1 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setGuideDrawerOpen(false)}
          />
          <aside className="w-[84vw] max-w-[340px] sm:w-88 h-full bg-[#181716]/95 backdrop-blur-3xl border-l border-white/[0.14] flex flex-col shadow-2xl">
            <div className="px-3.5 py-3 border-b border-white/[0.1] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-white">
                  Live Channels
                </h3>
                <p className="text-[10.5px] text-white/50 truncate tabular-nums">
                  {activeCategory.label} · {drawerChannels.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideDrawerOpen(false)}
                aria-label="Close Guide"
                className="w-7 h-7 rounded-full border border-white/[0.14] bg-white/[0.08] hover:bg-white/[0.16] flex items-center justify-center text-white/80 hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="px-3 py-2 border-b border-white/[0.08] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
              {quickCategories.map((cat) => {
                const active =
                  activeCategory.type === cat.type && activeCategory.value === cat.value;
                return (
                  <button
                    key={`${cat.type}_${cat.value}`}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] transition-colors ${
                      active
                        ? 'bg-white text-[#141312] font-semibold'
                        : 'border border-white/[0.1] bg-white/[0.06] text-white/75 hover:bg-white/[0.14] hover:text-white font-medium'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
            <div className="px-3 py-2 border-b border-white/[0.08] shrink-0">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-white/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={drawerFilter}
                  onChange={(e) => setDrawerFilter(e.target.value)}
                  placeholder="Filter channel..."
                  className="w-full h-7 sm:h-8 rounded-full bg-white/[0.08] border border-white/[0.12] focus:border-white/30 pl-8 pr-7 text-xs text-white placeholder:text-white/45 outline-none"
                />
                {drawerFilter && (
                  <button
                    type="button"
                    onClick={() => setDrawerFilter('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {drawerChannels.map((ch) => {
                const isCurrent = ch.id === channel?.id;
                const epg = allEpgSummary[ch.id];
                const chNow = epg?.now || null;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      onSelectChannel(ch);
                      scheduleHideControls();
                    }}
                    className={`w-full min-h-[46px] flex items-center gap-2 px-2.5 py-1.5 rounded-2xl text-left border transition-all ${
                      isCurrent
                        ? 'bg-white/[0.15] border-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                        : 'bg-white/[0.02] hover:bg-white/[0.08] border-transparent hover:border-white/[0.12]'
                    }`}
                  >
                    <span className="w-7 text-[10.5px] font-semibold text-white/45 tabular-nums shrink-0">
                      {ch.channelNo}
                    </span>
                    <ChannelLogo src={ch.logo} name={ch.name} size="xs" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-white truncate">{ch.name}</span>
                        {ch.isHD && (
                          <span className="px-1 py-px rounded border border-white/[0.14] bg-white/[0.07] text-[8.5px] text-white/75 font-semibold shrink-0">
                            HD
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-white/50 truncate mt-0.5">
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
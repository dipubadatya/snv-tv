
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

  // Silent Auto-Recovery & Codec Fallback Trackers
  const autoAttemptsRef = useRef(0);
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

  // Reset recovery trackers cleanly whenever the user switches channels
  useEffect(() => {
    autoAttemptsRef.current = 0;
    forceAvcOnlyRef.current = false;
    userPausedRef.current = false;
    hindiAppliedForChRef.current = '';
    setIsReconnecting(false);
  }, [channel?.id, channel?.streamUrl]);

  const scheduleHideControls = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setActiveMenu('none');
      setShowControls(false);
    }, 3600);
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

  // Inspect tracks, auto-select Hindi audio if available, and guard against black-screen HEVC tracks
  const refreshTracksInfo = useCallback(() => {
    const player = playerRef.current;
    const video = videoRef.current;
    if (!player) return;

    try {
      const variants = player.getVariantTracks();

      // Black-Screen Protection: If an HEVC track is active on a browser/GPU that fails to decode video frames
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

      // Multi-Audio Language Discovery + Automatic Hindi Default
      const rawLangs = Array.from(new Set(player.getAudioLanguages().filter(Boolean)));
      const mappedAudio: AudioTrackOption[] = rawLangs.map((code) => ({
        code,
        label: formatAudioLabel(code),
      }));

      // Sort Hindi first, then English, then alphabetical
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

  // Initialize Shaka Player once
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
      .catch(() => {});

    const triggerSilentRecovery = (reasonHttp?: number, isCodecIssue = false) => {
      if (!mounted) return;
      if (isCodecIssue) {
        forceAvcOnlyRef.current = true;
      }

      // Up to 3 silent automatic recovery attempts before showing any error card
      if (autoAttemptsRef.current < 3) {
        autoAttemptsRef.current += 1;
        const attempt = autoAttemptsRef.current;
        setIsReconnecting(true);
        setIsBuffering(true);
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
        }, attempt * 450);
        return;
      }

      setIsBuffering(false);
      setIsReconnecting(false);
      setStreamError({
        httpStatus: reasonHttp,
        title: 'Stream Interrupted',
        message: 'Live feed paused due to network or server load.',
      });
    };

    const onErrorEvent = (event: Event) => {
      const detail = (event as CustomEvent).detail as {
        severity?: number;
        code?: number;
        data?: unknown[];
      };
      if (!mounted) return;

      const httpStatus =
        detail?.code === 1001 && Array.isArray(detail.data)
          ? Number(detail.data[1])
          : undefined;

      // Immediate AVC fallback for decoder error 3016 (HEVC/AC-3 hardware incompatibility)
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
          // fall through to silent recovery
        }
        triggerSilentRecovery(httpStatus, true);
        return;
      }

      if (detail && detail.severity === shaka.util.Error.Severity.CRITICAL) {
        triggerSilentRecovery(httpStatus, false);
      }
    };

    const onBuffering = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (!mounted) return;
      const buffering = Boolean(detail?.buffering);
      setIsBuffering(buffering);
      if (!buffering) {
        setIsReconnecting(false);
      }
    };

    const onAdaptation = () => {
      if (mounted) refreshTracksInfo();
    };

    player.addEventListener('error', onErrorEvent);
    player.addEventListener('buffering', onBuffering);
    player.addEventListener('adaptation', onAdaptation);
    player.addEventListener('trackschanged', onAdaptation);

    const onPlay = () => {
      if (!mounted) return;
      setIsPlaying(true);
      setIsReconnecting(false);
    };

    const onPause = () => {
      if (!mounted) return;
      setIsPlaying(false);
    };

    // Keep live edge continuous if browser pauses unexpectedly during live stream
    const onStalledOrWaiting = () => {
      if (!mounted || userPausedRef.current) return;
      setIsBuffering(true);
    };

    const onLoadedMetadata = () => {
      if (!mounted || !video) return;
      // Detect audio-only / black-screen decode failure (videoWidth === 0 after metadata)
      window.setTimeout(() => {
        if (!mounted || !videoRef.current) return;
        if (
          videoRef.current.readyState >= 2 &&
          videoRef.current.videoWidth === 0 &&
          !forceAvcOnlyRef.current
        ) {
          triggerSilentRecovery(undefined, true);
        }
      }, 1800);
    };

    const onVolumeChange = () => {
      if (!mounted || !video) return;
      setIsMuted(video.muted);
      setVolume(video.volume);
    };

    const onVideoError = () => {
      if (!mounted) return;
      triggerSilentRecovery(undefined, true);
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('waiting', onStalledOrWaiting);
    video.addEventListener('stalled', onStalledOrWaiting);
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('volumechange', onVolumeChange);
    video.addEventListener('error', onVideoError);

    return () => {
      mounted = false;
      video.removeEventListener('play', onPlay);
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
      player.destroy().catch(() => {});
      playerRef.current = null;
    };
  }, [refreshTracksInfo]);

  // Live Edge Watchdog: Prevents channels like Hungama from freezing mid-stream
  useEffect(() => {
    const interval = window.setInterval(() => {
      const player = playerRef.current;
      const video = videoRef.current;
      if (!player || !video || !channel || streamError || userPausedRef.current) return;

      try {
        const range = player.seekRange();
        if (range.end > 0) {
          // If stream drifted > 18s behind live edge or stalled silently, nudge forward
          if (range.end - video.currentTime > 18) {
            video.currentTime = Math.max(range.start, range.end - 2.5);
          }
          if (video.paused && !userPausedRef.current) {
            video.play().catch(() => {});
          }
        }
      } catch {
        // ignore
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [channel, streamError]);

  // Load Channel Stream with Smart Relay & Direct Fallback
  useEffect(() => {
    const player = playerRef.current;
    const video = videoRef.current;
    if (!playerReady || !player || !video || !channel) return;

    if (!channel.streamUrl) {
      setIsBuffering(false);
      setStreamError({
        title: 'Channel Offline',
        message: 'No stream source configured for this channel.',
      });
      return;
    }

    let cancelled = false;
    setStreamError(null);
    setIsBuffering(true);
    setQualities([]);
    setCurrentResolution('');
    setAudioTracks([]);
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

              if (!bypassRelay) {
                if (uri.includes('/api/stream-proxy?') || uri.includes('/api/stream?')) return uri;
                return `${window.location.origin}/api/stream-proxy?ch=${encodeURIComponent(
                  channel.id
                )}&url=${encodeURIComponent(uri)}`;
              }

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
          maxAttempts: 4,
          baseDelay: 350,
          backoffFactor: 1.5,
          fuzzFactor: 0.35,
          timeout: 14000,
          stallTimeout: 9000,
          connectionTimeout: 9000,
        };

        // Force H.264/AVC if browser lacks HEVC or if a previous HEVC attempt caused black screen
        const preferredVideoCodecs =
          !caps.hevcSupported || forceAvcOnlyRef.current ? ['avc1'] : [];
        const preferredAudioCodecs =
          caps.ac3Supported || caps.eac3Supported ? [] : ['mp4a.40.2', 'mp4a.40.5'];

        player.configure({
          drm: {
            clearKeys,
          },
          preferredAudioLanguage: 'hi',
          preferredVideoCodecs,
          preferredAudioCodecs,
          abr: {
            enabled: true,
            defaultBandwidthEstimate: 2_800_000,
          },
          streaming: {
            bufferingGoal: 8,
            rebufferingGoal: 0.5,
            segmentPrefetchLimit: 2,
            stallEnabled: true,
            stallThreshold: 1.0,
            stallSkip: 0.15,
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
            hls: {
              ignoreTextStreamFailures: true,
            },
            retryParameters,
          },
        });

        const loadTarget = channel.proxyBase ? channel.innerUrl : channel.streamUrl;
        await player.load(loadTarget);
        if (cancelled) return;

        // Reset auto-recovery counter once stream loads cleanly
        autoAttemptsRef.current = 0;
        refreshTracksInfo();
        setIsBuffering(false);
        setIsReconnecting(false);
        video.volume = volume;

        if (!userPausedRef.current) {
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
              // ignore
            }
          }
        }
      } catch (err: unknown) {
        if (cancelled) return;
        const shakaErr = err as { code?: number; data?: unknown[] };
        const httpStatus =
          shakaErr?.code === 1001 && Array.isArray(shakaErr.data)
            ? Number(shakaErr.data[1])
            : undefined;

        // 1. Direct HTTPS bypass fallback if relay fails on public HTTPS stream
        if (
          !bypassRelay &&
          !channel.cookie &&
          !channel.proxyBase &&
          /^https:\/\//i.test(channel.innerUrl)
        ) {
          await loadStream(false, true);
          return;
        }

        // 2. Silent automatic recovery up to 3 times before surfacing UI error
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
            }, attempt * 450);
          }
          return;
        }

        setIsBuffering(false);
        setIsReconnecting(false);
        setStreamError({
          code: shakaErr?.code,
          httpStatus,
          title: 'Channel Unavailable',
          message: 'Live feed could not be reached right now.',
        });
      }
    };

    loadStream(false, false);

    return () => {
      cancelled = true;
    };
  }, [playerReady, channel?.id, channel?.streamUrl, retryCount, refreshTracksInfo]);

  // Fullscreen Sync
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Explicit Play/Pause button action (tracks userPausedRef so watchdog respects manual pause)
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

  // Tap/Click on Video Surface:
  // - On Touch / Mobile (< 768px or touch device): ONLY toggle OSD controls (never accidentally pause!)
  // - On Desktop Mouse: toggle Play/Pause
  const handleVideoSurfaceClick = useCallback(
    (e: React.MouseEvent<HTMLVideoElement>) => {
      const isTouchLike =
        (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) ||
        window.innerWidth < 768;

      if (isTouchLike) {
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

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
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
    const player = playerRef.current;
    const video = videoRef.current;
    if (!player || !video) return;
    userPausedRef.current = false;
    const range = player.seekRange();
    if (range.end > 0) {
      video.currentTime = Math.max(range.start, range.end - 2);
      video.play().catch(() => {});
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
        setCurrentResolution(`${track.height}p · ${(track.bandwidth / 1_000_000).toFixed(1)}M`);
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
          ? 'h-[100dvh] rounded-none'
          : theaterMode
          ? 'aspect-video max-h-[72dvh] lg:rounded-[26px] border-y lg:border border-white/[0.16] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.75)]'
          : 'aspect-video max-h-[58dvh] lg:rounded-[26px] border-y lg:border border-white/[0.16] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.75)]'
      }`}
    >
      <video
        ref={videoRef}
        playsInline
        onClick={handleVideoSurfaceClick}
        className="w-full h-full object-contain bg-black cursor-pointer"
      />

      {/* Empty Idle Screen */}
      {!channel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#141312] text-white/60 p-4 text-center">
          <div className="w-12 h-12 rounded-2xl border border-white/[0.14] bg-white/[0.06] flex items-center justify-center mb-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
            <Tv className="w-6 h-6 text-white/65" />
          </div>
          <p className="text-xs sm:text-sm font-semibold text-white/90">Select a channel to watch</p>
        </div>
      )}

      {/* Minimalist Frosted Tuning / Auto-Reconnecting Pill */}
      {channel && (isBuffering || isReconnecting) && !streamError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-none z-10">
          <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#222120]/80 border border-white/[0.18] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_12px_32px_rgba(0,0,0,0.6)] backdrop-blur-2xl">
            <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
            <span className="text-[11.5px] font-medium tracking-[-0.01em] text-white/95">
              {isReconnecting ? `Reconnecting ${channel.name}…` : `Tuning ${channel.name}`}
            </span>
          </div>
        </div>
      )}

      {/* Autoplay Unmute Pill */}
      {autoplayMutedHint && isPlaying && !streamError && (
        <button
          type="button"
          onClick={toggleMute}
          className="absolute top-14 sm:top-16 right-3 sm:right-4 z-20 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#141312] text-xs font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-transform active:scale-95"
        >
          <VolumeX className="w-3.5 h-3.5" />
          <span>Tap to Unmute</span>
        </button>
      )}

      {/* Sleek Compact Frosted Overlay when Stream Fails after Auto-Retries */}
      {channel && streamError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#141312]/75 backdrop-blur-xl p-3 sm:p-5">
          <div className="w-full max-w-[330px] rounded-[24px] border border-white/[0.18] bg-[#222120]/88 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-3xl text-center">
            <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/25 bg-amber-400/15 text-amber-200">
              <AlertCircle className="h-4 w-4" />
            </div>

            <h3 className="text-[13.5px] font-semibold tracking-[-0.01em] text-white">
              {streamError.title}
            </h3>
            <p className="mt-1 text-[11.5px] text-white/55 leading-relaxed">
              {streamError.message}
            </p>

            {/* Primary Compact Action Pills */}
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
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-4 text-[11.5px] font-semibold text-[#141312] shadow-[0_4px_14px_rgba(255,255,255,0.22)] transition-all hover:bg-white/90 active:scale-95 disabled:opacity-60"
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

            {/* Compact Server Switcher Pills */}
            {onSelectSource && sources && sources.length > 1 && (
              <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-center gap-1.5 flex-wrap">
                {sources
                  .filter((s) => s.id !== activeSourceId && s.ok)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectSource(s.id as PlaylistSourceId)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/[0.12] bg-white/[0.06] hover:bg-white hover:text-[#141312] text-[10.5px] font-medium text-white/80 transition-colors"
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

      {/* TOP SET-TOP BOX OSD BAR */}
      {channel && !streamError && (
        <div
          className={`absolute top-0 inset-x-0 z-10 px-3 py-2.5 sm:p-4 bg-gradient-to-b from-black/80 via-black/35 to-transparent transition-opacity duration-200 ${
            osdVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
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
                  <h2 className="text-[13px] sm:text-[15.5px] font-semibold tracking-[-0.015em] text-white truncate">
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
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-[11px] sm:text-xs font-medium backdrop-blur-xl transition-all active:scale-95 ${
                  guideDrawerOpen
                    ? 'bg-white text-[#141312] border-white font-semibold'
                    : 'bg-[#222120]/70 hover:bg-white/[0.16] border-white/[0.16] text-white/90'
                }`}
              >
                <ListVideo className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Channels</span>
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
                className={`w-8 h-8 rounded-full border backdrop-blur-xl flex items-center justify-center transition-all active:scale-95 ${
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

      {/* BOTTOM SET-TOP BOX BANNER + CONTROLS */}
      {channel && !streamError && (
        <div
          className={`absolute bottom-0 inset-x-0 z-10 px-3 sm:px-4 pb-2.5 sm:pb-3.5 pt-8 sm:pt-12 bg-gradient-to-t from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${
            osdVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Floating Now/Next Program Ribbon */}
          {(nowProg || nextProg) && (
            <div
              className={`${
                isFullscreen ? 'block' : 'hidden sm:block'
              } mb-2.5 rounded-2xl bg-[#222120]/75 backdrop-blur-2xl border border-white/[0.14] px-3.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]`}
            >
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-300 shrink-0">
                    Now
                  </span>
                  <span className="font-semibold text-white truncate">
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
                  {nextProg && (
                    <span className="hidden md:inline text-white/55 truncate max-w-[240px]">
                      <span className="text-white/70 font-medium">Next:</span>{' '}
                      <span className="text-white/95">{nextProg.title}</span>{' '}
                      <span className="tabular-nums text-white/50">
                        ({formatTimeIST(nextProg.start)})
                      </span>
                    </span>
                  )}
                </div>
              </div>
              {nowProg && (
                <div className="w-full h-[3px] rounded-full bg-white/[0.14] overflow-hidden mt-1.5">
                  <div
                    className="h-full rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Primary Media Control Bar */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            {/* Left Controls: Play/Pause, Channel Zap, Volume, Live Edge */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-[#141312] hover:bg-white/90 flex items-center justify-center shadow-[0_4px_14px_rgba(255,255,255,0.22)] transition-all active:scale-95"
                title="Play / Pause (Space)"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current ml-0.5" />
                )}
              </button>

              <div className="flex items-center bg-[#222120]/75 backdrop-blur-xl rounded-full p-0.5 border border-white/[0.15]">
                <button
                  type="button"
                  onClick={() => {
                    onPrevChannel();
                    scheduleHideControls();
                  }}
                  title="Previous Channel (Arrow Up)"
                  className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
                >
                  <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <span className="text-[10px] font-semibold text-white/60 px-1 tabular-nums">
                  CH
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onNextChannel();
                    scheduleHideControls();
                  }}
                  title="Next Channel (Arrow Down)"
                  className="p-1 sm:p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
                >
                  <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  title="Mute / Unmute (M)"
                  className="w-8 h-8 rounded-full bg-[#222120]/70 hover:bg-white/15 border border-white/[0.14] backdrop-blur-xl text-white/90 hover:text-white flex items-center justify-center transition-colors"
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
                  className="hidden sm:block w-20 tv-slider"
                />
              </div>

              <button
                type="button"
                onClick={jumpToLive}
                className="px-2.5 h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.15] backdrop-blur-xl text-white/95 text-[10.5px] sm:text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
                title="Sync to Live Edge"
              >
                <Radio className="w-3 h-3 text-emerald-400" />
                <span>Live</span>
              </button>
            </div>

            {/* Right Controls: Multi-Audio (Hindi/Tamil/Telugu), Quality, Theater, PiP, Fullscreen */}
            <div className="flex items-center gap-1.5 relative">
              {audioTracks.length > 1 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMenu(activeMenu === 'audio' ? 'none' : 'audio');
                      scheduleHideControls();
                    }}
                    className="flex items-center gap-1.5 px-2.5 sm:px-3 h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.16] backdrop-blur-xl text-[11px] font-medium text-white transition-colors"
                    title="Audio Language"
                  >
                    <Languages className="w-3.5 h-3.5 text-white/80" />
                    <span className="max-w-[64px] truncate">{activeAudioLabel}</span>
                  </button>
                  {activeMenu === 'audio' && (
                    <div className="absolute bottom-10 right-0 w-40 rounded-2xl border border-white/[0.18] bg-[#222120]/92 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-3xl z-30">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/45">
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
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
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
                    className="flex items-center gap-1.5 px-2.5 sm:px-3 h-8 rounded-full bg-[#222120]/75 hover:bg-white/15 border border-white/[0.16] backdrop-blur-xl text-[11px] font-medium text-white transition-colors"
                    title="Stream Quality"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-white/80" />
                    <span className="tabular-nums">
                      {autoQuality ? 'Auto' : currentResolution.split(' ')[0] || 'HD'}
                    </span>
                  </button>
                  {activeMenu === 'quality' && (
                    <div className="absolute bottom-10 right-0 w-44 rounded-2xl border border-white/[0.18] bg-[#222120]/92 p-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-3xl z-30">
                      <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/45">
                        Video Quality
                      </p>
                      <div className="space-y-0.5 mt-0.5">
                        <button
                          type="button"
                          onClick={() => selectQuality('auto')}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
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
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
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
                title={theaterMode ? 'Standard Layout' : 'Expanded Player'}
                className={`hidden xl:flex w-8 h-8 rounded-full border backdrop-blur-xl items-center justify-center transition-colors ${
                  theaterMode
                    ? 'bg-white text-[#141312] border-white'
                    : 'bg-[#222120]/70 hover:bg-white/15 border-white/[0.15] text-white/85 hover:text-white'
                }`}
              >
                <RectangleHorizontal className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={togglePiP}
                title="Picture-in-Picture"
                className="hidden sm:flex w-8 h-8 rounded-full bg-[#222120]/70 hover:bg-white/15 border border-white/[0.15] backdrop-blur-xl text-white/85 hover:text-white items-center justify-center transition-colors"
              >
                <PictureInPicture2 className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title="Fullscreen (F)"
                className="w-8 h-8 rounded-full bg-[#222120]/75 hover:bg-white/20 border border-white/[0.16] backdrop-blur-xl text-white flex items-center justify-center transition-colors"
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

      {/* IN-PLAYER FROSTED CHANNEL GUIDE DRAWER */}
      {guideDrawerOpen && (
        <div className="absolute inset-0 z-30 flex justify-end">
          <div
            className="flex-1 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setGuideDrawerOpen(false)}
          />
          <aside className="w-[88%] sm:w-96 h-full bg-[#1C1B1A]/90 backdrop-blur-3xl border-l border-white/[0.16] flex flex-col shadow-[-20px_0_50px_rgba(0,0,0,0.75)]">
            <div className="px-4 py-3 border-b border-white/[0.1] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-[13px] font-semibold tracking-[-0.01em] text-white">
                  Channel Guide
                </h3>
                <p className="text-[11px] text-white/50 truncate tabular-nums">
                  {activeCategory.label} · {drawerChannels.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideDrawerOpen(false)}
                aria-label="Close Channel Guide"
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
                    className={`shrink-0 px-3 py-1 rounded-full text-[11px] transition-colors ${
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
                <Search className="w-3.5 h-3.5 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={drawerFilter}
                  onChange={(e) => setDrawerFilter(e.target.value)}
                  placeholder="Filter channels or shows..."
                  className="w-full h-8 rounded-full bg-white/[0.08] border border-white/[0.14] focus:border-white/30 pl-9 pr-8 text-xs text-white placeholder:text-white/45 outline-none"
                />
                {drawerFilter && (
                  <button
                    type="button"
                    onClick={() => setDrawerFilter('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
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
                    className={`w-full min-h-[48px] flex items-center gap-2.5 px-2.5 py-2 rounded-2xl text-left border transition-all ${
                      isCurrent
                        ? 'bg-white/[0.14] border-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                        : 'bg-white/[0.03] hover:bg-white/[0.09] border-transparent hover:border-white/[0.14]'
                    }`}
                  >
                    <span className="w-8 text-[11px] font-semibold text-white/45 tabular-nums shrink-0">
                      {ch.channelNo}
                    </span>
                    <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-white truncate">{ch.name}</span>
                        {ch.isHD && (
                          <span className="px-1.5 py-px rounded border border-white/[0.14] bg-white/[0.07] text-[9px] text-white/75 font-semibold shrink-0">
                            HD
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-white/55 truncate mt-0.5">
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
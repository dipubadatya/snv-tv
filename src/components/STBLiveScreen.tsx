import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Baby,
  Briefcase,
  Clock,
  Compass,
  Film,
  Flame,
  Globe,
  GraduationCap,
  LayoutGrid,
  Music2,
  Newspaper,
  Search,
  Star,
  Trophy,
  Tv,
  X,
} from 'lucide-react';
import {
  CategorySelection,
  Channel,
  EpgProgramme,
  EpgSummaryEntry,
  PlaylistSourceId,
  PlaylistSourceInfo,
} from '../types';
import { ChannelLogo } from './ChannelLogo';
import { VideoPlayer } from './VideoPlayer';
import { fetchChannelScheduleSmart } from '../utils/epgClient';
import {
  formatDuration,
  formatRemaining,
  formatStartsIn,
  formatTimeIST,
  getProgressPercent,
} from '../utils/time';
import { extractRemoteDigit, isTextInputElement } from '../utils/tvNavigation';

export interface STBLiveScreenProps {
  allChannels: Channel[];
  activeChannel: Channel | null;
  onSelectChannel: (ch: Channel) => void;
  epgSummary: Record<string, EpgSummaryEntry>;
  favorites: Set<string>;
  recentIds: string[];
  onToggleFavorite: (id: string) => void;
  byLanguage: Record<string, number>;
  byGenre: Record<string, number>;
  nowMs: number;
  activeSourceId: PlaylistSourceId;
  sources: PlaylistSourceInfo[];
  onSelectSource: (sourceId: PlaylistSourceId) => void;
  onRefreshTokens: () => Promise<void>;
  category: CategorySelection;
  onCategoryChange: (cat: CategorySelection) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  onDigitInput?: (digit: string) => void;
  isNumericDialActive?: () => boolean;
  onConfirmNumericDial?: () => void;
  onCancelNumericDial?: (mode: 'backspace' | 'cancel') => void;
}

interface STBCategoryItem {
  key: string;
  selection: CategorySelection;
  label: string;
  count: number;
  icon: React.ReactNode;
  hint?: string;
  flatIdx: number;
}

interface STBCategorySection {
  id: string;
  label: string;
  items: STBCategoryItem[];
}

const CAT_ICON = 'h-[17px] w-[17px] shrink-0';

const GENRE_ICONS: Record<string, React.ReactNode> = {
  Entertainment: <Tv className={CAT_ICON} />,
  Movies: <Film className={CAT_ICON} />,
  Sports: <Trophy className={CAT_ICON} />,
  News: <Newspaper className={CAT_ICON} />,
  Kids: <Baby className={CAT_ICON} />,
  Music: <Music2 className={CAT_ICON} />,
  Devotional: <Flame className={CAT_ICON} />,
  Infotainment: <Compass className={CAT_ICON} />,
  Business: <Briefcase className={CAT_ICON} />,
  Educational: <GraduationCap className={CAT_ICON} />,
};

type FocusZone = 'navbar' | 'categories' | 'channels' | 'actions';

const OK = '#7FC8A0';
const FAV = '#E5B85C';

const LANGUAGES_ORDER = [
  'Hindi',
  'Odia',
  'Telugu',
  'English',
  'Tamil',
  'Kannada',
  'Marathi',
  'Bengali',
];

const GENRES_ORDER = [
  'Entertainment',
  'Movies',
  'Sports',
  'News',
  'Kids',
  'Music',
  'Devotional',
  'Infotainment',
  'Business',
  'Educational',
];

const CHANNEL_PAGE_SIZE = 70;
const CHANNEL_PAGE_STEP = 80;

const STBStyles: React.FC = () => (
  <style>{`
.snv-stb-pane {
  background: rgba(21, 24, 28, 0.96);
  border-color: rgba(255, 255, 255, 0.095);
}
@media (min-width: 1024px) and (hover: hover) and (pointer: fine) {
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .snv-stb-pane {
      background: rgba(21, 24, 28, 0.78);
      backdrop-filter: blur(24px) saturate(120%);
      -webkit-backdrop-filter: blur(24px) saturate(120%);
    }
  }
}
html.snv-tv-lite .snv-stb-pane {
  background: rgba(21, 24, 28, 0.97) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}
.snv-stb-focused {
  background: #ffffff !important;
  border-color: #ffffff !important;
  color: #1D2025 !important;
  box-shadow: 0 10px 26px -12px rgba(255, 255, 255, 0.4);
  transform: scale(1.015);
  z-index: 2;
}
.snv-stb-action-focused {
  outline: 2px solid #ffffff !important;
  outline-offset: 2px;
  background: #ffffff !important;
  color: #1D2025 !important;
}
.snv-stb-selected-idle {
  background: rgba(255, 255, 255, 0.09);
  border-color: rgba(255, 255, 255, 0.24);
}
.snv-stb-scroll {
  scrollbar-width: none;
  contain: layout style;
}
.snv-stb-scroll::-webkit-scrollbar {
  display: none;
}
`}</style>
);

const ShowArtwork: React.FC<{
  src?: string;
  film: boolean;
  className: string;
  iconClass?: string;
}> = memo(({ src, film, className, iconClass = 'h-4 w-4' }) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(!src);
  const [visible, setVisible] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setFailed(!src);
    setVisible(false);
    setAttempt(0);
    const node = imgRef.current;
    if (node?.complete && node.naturalWidth > 0) setVisible(true);
  }, [src]);

  useEffect(() => {
    if (!src || failed || visible) return undefined;
    const t = window.setTimeout(() => setVisible(true), 1800);
    return () => window.clearTimeout(t);
  }, [src, failed, visible, attempt]);

  const attach = (node: HTMLImageElement | null) => {
    imgRef.current = node;
    if (node?.complete && node.naturalWidth > 0) setVisible(true);
  };

  const onError = () => {
    if (attempt === 0) {
      setAttempt(1);
      setVisible(false);
      return;
    }
    setFailed(true);
  };

  return (
    <div
      className={`relative shrink-0 overflow-hidden ${className}`}
      style={{ background: '#20232A' }}
    >
      {src && !failed && (
        <img
          key={`${src}_${attempt}`}
          ref={attach}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy={attempt === 0 ? 'no-referrer' : undefined}
          onLoad={() => setVisible(true)}
          onError={onError}
          className={`h-full w-full object-cover transition-opacity duration-200 ${
            visible ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
      {(!src || failed) && (
        <div className="absolute inset-0 flex items-center justify-center text-white/25">
          {film ? <Film className={iconClass} /> : <Tv className={iconClass} />}
        </div>
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/[0.08]"
      />
    </div>
  );
});

function getQualityBadge(ch: Channel | null, liveRes: string): string {
  if (liveRes) {
    const h = parseInt(liveRes, 10);
    if (h >= 2160) return '4K';
    if (h >= 1080) return 'FHD';
    if (h >= 720) return 'HD';
    if (h > 0) return 'SD';
  }
  if (!ch) return 'HD';
  if (/\b(4k|uhd)\b/i.test(ch.name)) return '4K';
  if (/\b(fhd|1080p)\b/i.test(ch.name)) return 'FHD';
  if (ch.isHD) return 'HD';
  return 'SD';
}

function formatStbTimeRange(start: number, stop: number): string {
  return `${formatTimeIST(start)} – ${formatTimeIST(stop)}`;
}

function isFilmProgramme(p: EpgProgramme): boolean {
  return p.isMovie || /movie|film|cinema/i.test(p.category || '');
}

function getVisibleNavbarControls(): HTMLElement[] {
  const header = document.querySelector('header');
  if (!header) return [];
  return Array.from(
    header.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])')
  ).filter((el) => {
    const s = window.getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

function getVisibleFullscreenOsdControls(): HTMLElement[] {
  const playerRoot = document.querySelector<HTMLElement>('[data-player-surface="true"]');
  if (!playerRoot) return [];
  return Array.from(playerRoot.querySelectorAll<HTMLElement>('button:not([disabled])')).filter(
    (el) => {
      if (el.closest('[data-nav-hidden="true"]')) return false;
      const s = window.getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }
  );
}

const STBLiveScreenComponent: React.FC<STBLiveScreenProps> = ({
  allChannels,
  activeChannel,
  onSelectChannel,
  epgSummary,
  favorites,
  recentIds,
  onToggleFavorite,
  byLanguage,
  byGenre,
  nowMs,
  activeSourceId,
  sources,
  onSelectSource,
  onRefreshTokens,
  category,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  onPrevChannel,
  onNextChannel,
  onDigitInput,
  isNumericDialActive,
  onConfirmNumericDial,
  onCancelNumericDial,
}) => {
  const { categories, categorySections } = useMemo(() => {
    const flat: STBCategoryItem[] = [];
    const pushItem = (item: Omit<STBCategoryItem, 'flatIdx'>): STBCategoryItem => {
      const full: STBCategoryItem = { ...item, flatIdx: flat.length };
      flat.push(full);
      return full;
    };

    const quickItems: STBCategoryItem[] = [
      pushItem({
        key: 'all::all',
        selection: { type: 'all', value: 'all', label: 'All channels' },
        label: 'All channels',
        count: allChannels.length,
        icon: <LayoutGrid className={CAT_ICON} />,
      }),
      pushItem({
        key: 'favorites::favorites',
        selection: { type: 'favorites', value: 'favorites', label: 'Favourites' },
        label: 'Favourites',
        count: favorites.size,
        icon: <Star className={CAT_ICON} />,
        hint: favorites.size === 0 ? 'Tap the star on any channel' : undefined,
      }),
      pushItem({
        key: 'recent::recent',
        selection: { type: 'recent', value: 'recent', label: 'Recently watched' },
        label: 'Recently watched',
        count: recentIds.length,
        icon: <Clock className={CAT_ICON} />,
      }),
    ];

    const languageItems: STBCategoryItem[] = [];
    const addedLangs = new Set<string>();
    for (const lang of LANGUAGES_ORDER) {
      const count = byLanguage[lang] || 0;
      if (count > 0) {
        addedLangs.add(lang);
        languageItems.push(
          pushItem({
            key: `language::${lang}`,
            selection: { type: 'language', value: lang, label: lang },
            label: lang,
            count,
            icon: <Globe className={CAT_ICON} />,
          })
        );
      }
    }
    Object.entries(byLanguage)
      .filter(([lang, count]) => !addedLangs.has(lang) && count > 0)
      .sort((a, b) => b[1] - a[1])
      .forEach(([lang, count]) => {
        languageItems.push(
          pushItem({
            key: `language::${lang}`,
            selection: { type: 'language', value: lang, label: lang },
            label: lang,
            count,
            icon: <Globe className={CAT_ICON} />,
          })
        );
      });

    const genreItems: STBCategoryItem[] = [];
    const addedGenres = new Set<string>();
    for (const genre of GENRES_ORDER) {
      const count = byGenre[genre] || 0;
      if (count > 0) {
        addedGenres.add(genre);
        genreItems.push(
          pushItem({
            key: `genre::${genre}`,
            selection: { type: 'genre', value: genre, label: genre },
            label: genre,
            count,
            icon: GENRE_ICONS[genre] || <Tv className={CAT_ICON} />,
          })
        );
      }
    }
    Object.entries(byGenre)
      .filter(([genre, count]) => !addedGenres.has(genre) && count > 0)
      .sort((a, b) => b[1] - a[1])
      .forEach(([genre, count]) => {
        genreItems.push(
          pushItem({
            key: `genre::${genre}`,
            selection: { type: 'genre', value: genre, label: genre },
            label: genre,
            count,
            icon: GENRE_ICONS[genre] || <Tv className={CAT_ICON} />,
          })
        );
      });

    const sections: STBCategorySection[] = [
      { id: 'quick', label: 'Quick picks', items: quickItems },
      ...(languageItems.length > 0
        ? [{ id: 'languages', label: 'Languages', items: languageItems }]
        : []),
      ...(genreItems.length > 0
        ? [{ id: 'genres', label: 'Genres', items: genreItems }]
        : []),
    ];

    return { categories: flat, categorySections: sections };
  }, [allChannels.length, favorites.size, recentIds.length, byLanguage, byGenre]);

  const syncedCategoryIdx = useMemo(() => {
    const idx = categories.findIndex(
      (c) => c.selection.type === category.type && c.selection.value === category.value
    );
    return idx >= 0 ? idx : 0;
  }, [categories, category.type, category.value]);

  const [focusZone, setFocusZone] = useState<FocusZone>('channels');
  const [focusedActionIdx, setFocusedActionIdx] = useState<number>(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [liveResolution, setLiveResolution] = useState('');
  const [epgSchedule, setEpgSchedule] = useState<EpgProgramme[]>([]);
  const [epgLoading, setEpgLoading] = useState(false);
  const [visibleChannelCount, setVisibleChannelCount] = useState(CHANNEL_PAGE_SIZE);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const categoryRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const channelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const actionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const channelSentinelRef = useRef<HTMLDivElement>(null);
  const tuneTimerRef = useRef<number | null>(null);

  const safeCategoryIdx = Math.min(Math.max(0, syncedCategoryIdx), Math.max(0, categories.length - 1));
  const selectedCategory = categories[safeCategoryIdx] || categories[0];

  const filteredChannels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let base: Channel[];
    if (q) {
      return allChannels.filter((ch) => {
        if (
          ch.name.toLowerCase().includes(q) ||
          ch.language.toLowerCase().includes(q) ||
          ch.genre.toLowerCase().includes(q) ||
          ch.id === q ||
          String(ch.channelNumber ?? ch.channelNo).includes(q)
        ) {
          return true;
        }
        const sum = epgSummary[ch.id];
        return Boolean(
          sum?.now?.title.toLowerCase().includes(q) || sum?.next?.title.toLowerCase().includes(q)
        );
      });
    }

    if (!selectedCategory || selectedCategory.selection.type === 'all') {
      base = allChannels;
    } else if (selectedCategory.selection.type === 'favorites') {
      base = allChannels.filter((c) => favorites.has(c.id));
    } else if (selectedCategory.selection.type === 'recent') {
      const lookup = new Map(allChannels.map((c) => [c.id, c]));
      base = recentIds.map((id) => lookup.get(id)).filter((c): c is Channel => Boolean(c));
    } else if (selectedCategory.selection.type === 'language') {
      base = allChannels.filter((c) => c.language === selectedCategory.selection.value);
    } else {
      base = allChannels.filter((c) => c.genre === selectedCategory.selection.value);
    }
    return base;
  }, [allChannels, selectedCategory, favorites, recentIds, searchQuery, epgSummary]);

  const [focusedChannelIdx, setFocusedChannelIdx] = useState<number>(() => {
    if (!activeChannel) return 0;
    const idx = filteredChannels.findIndex((c) => c.id === activeChannel.id);
    return idx >= 0 ? idx : 0;
  });

  useEffect(() => {
    if (!activeChannel) return;
    const idx = filteredChannels.findIndex((c) => c.id === activeChannel.id);
    if (idx >= 0) {
      setFocusedChannelIdx(idx);
    }
  }, [activeChannel?.id, filteredChannels]);

  useEffect(() => {
    setVisibleChannelCount(CHANNEL_PAGE_SIZE);
  }, [selectedCategory?.key, searchQuery]);

  const safeChannelIdx = Math.min(
    Math.max(0, focusedChannelIdx),
    Math.max(0, filteredChannels.length - 1)
  );

  useEffect(() => {
    if (safeChannelIdx + 20 > visibleChannelCount) {
      setVisibleChannelCount((prev) =>
        Math.min(filteredChannels.length, Math.max(prev + CHANNEL_PAGE_STEP, safeChannelIdx + 30))
      );
    }
  }, [safeChannelIdx, visibleChannelCount, filteredChannels.length]);

  useEffect(() => {
    const el = channelSentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleChannelCount((c) => Math.min(c + CHANNEL_PAGE_STEP, filteredChannels.length));
        }
      },
      { rootMargin: '180px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [filteredChannels.length, visibleChannelCount]);

  useEffect(() => {
    const el = categoryRefs.current[safeCategoryIdx];
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }, [safeCategoryIdx]);

  useEffect(() => {
    const el = channelRefs.current[safeChannelIdx];
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }, [safeChannelIdx]);

  const focusedChannel = filteredChannels[safeChannelIdx] || activeChannel || null;
  const previewChannel = focusedChannel || activeChannel;

  useEffect(() => {
    return () => {
      if (tuneTimerRef.current !== null) {
        window.clearTimeout(tuneTimerRef.current);
      }
    };
  }, []);

  const scheduleChannelTune = useCallback(
    (ch: Channel, immediate = false) => {
      if (tuneTimerRef.current !== null) {
        window.clearTimeout(tuneTimerRef.current);
        tuneTimerRef.current = null;
      }
      if (immediate) {
        onSelectChannel(ch);
        return;
      }
      // Slight debounce during D-pad hold prevents mid-scroll HLS/Shaka buffering churn on TVs
      tuneTimerRef.current = window.setTimeout(() => {
        tuneTimerRef.current = null;
        onSelectChannel(ch);
      }, 210);
    },
    [onSelectChannel]
  );

  const selectCategoryAt = useCallback(
    (idx: number) => {
      const clamped = Math.min(Math.max(0, idx), Math.max(0, categories.length - 1));
      setFocusedChannelIdx(0);
      const cat = categories[clamped];
      if (cat) {
        onSearchChange('');
        onCategoryChange(cat.selection);
      }
    },
    [categories, onCategoryChange, onSearchChange]
  );

  const focusChannelAt = useCallback(
    (idx: number, immediateTune = false) => {
      if (filteredChannels.length === 0) return;
      const clamped = Math.min(Math.max(0, idx), filteredChannels.length - 1);
      setFocusedChannelIdx(clamped);
      const target = filteredChannels[clamped];
      if (target) {
        scheduleChannelTune(target, immediateTune);
      }
    },
    [filteredChannels, scheduleChannelTune]
  );

  useEffect(() => {
    if (!previewChannel) {
      setEpgSchedule([]);
      return;
    }
    let cancelled = false;
    setEpgLoading(true);
    fetchChannelScheduleSmart(previewChannel.id, 0, previewChannel.name)
      .then((res) => {
        if (!cancelled) {
          setEpgSchedule(res.items || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEpgSchedule([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setEpgLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [previewChannel?.id, previewChannel?.name]);

  const toggleFullscreen = useCallback(() => {
    window.dispatchEvent(new CustomEvent('snv-tv-fullscreen'));
  }, []);

  const enterFullscreen = useCallback(() => {
    if (!isFullscreen) {
      window.dispatchEvent(new CustomEvent('snv-tv-fullscreen'));
    }
  }, [isFullscreen]);

  const openSearch = useCallback(() => {
    setSearchOpen(true);
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);
  }, []);

  const closeSearch = useCallback(() => {
    onSearchChange('');
    setSearchOpen(false);
    searchInputRef.current?.blur();
  }, [onSearchChange]);

  const blurActiveIfInsideHeader = useCallback(() => {
    const active = document.activeElement as HTMLElement | null;
    if (active?.closest('header')) {
      active.blur();
    }
  }, []);

  const lastZoneBeforeNavbarRef = useRef<'categories' | 'channels'>('channels');

  const focusNavbar = useCallback(
    (fromZone: 'categories' | 'channels' = 'channels') => {
      lastZoneBeforeNavbarRef.current = fromZone;
      const controls = getVisibleNavbarControls();
      if (controls.length > 0) {
        setFocusZone('navbar');
        const liveTab = controls.find((el) => el.getAttribute('aria-selected') === 'true');
        (liveTab || controls[0]).focus({ preventScroll: true });
        return true;
      }
      return false;
    },
    []
  );

  // Unified Smart TV / Android TV Remote D-Pad, Keyboard, Color Keys, & 0-9 Dial Handler
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('header')) {
        setFocusZone('navbar');
      }
    };
    window.addEventListener('focusin', onFocusIn, true);
    return () => window.removeEventListener('focusin', onFocusIn, true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[data-nav-trap="true"]')) return;

      const code = e.keyCode || e.which;
      const key = e.key;
      const activeEl = document.activeElement as HTMLElement | null;
      const typing = isTextInputElement(activeEl);

      // Text search input guard
      if (typing) {
        if (key === 'Escape' || code === 27 || code === 10009 || code === 461 || code === 4) {
          e.preventDefault();
          e.stopPropagation();
          closeSearch();
          setFocusZone('channels');
          return;
        }
        if (key === 'ArrowDown' || code === 40 || key === 'Enter' || code === 13) {
          e.preventDefault();
          e.stopPropagation();
          activeEl?.blur();
          setFocusZone('channels');
          if (filteredChannels[0]) {
            focusChannelAt(0, true);
          }
        }
        return;
      }

      const isOkKey =
        key === 'Enter' ||
        key === 'Select' ||
        key === ' ' ||
        e.code === 'Space' ||
        e.code === 'NumpadEnter' ||
        code === 13 ||
        code === 23;

      const isBackKey =
        key === 'Escape' ||
        key === 'Backspace' ||
        key === 'XF86Back' ||
        key === 'GoBack' ||
        key === 'BrowserBack' ||
        code === 27 ||
        code === 8 ||
        code === 10009 ||
        code === 461 ||
        code === 4;

      // Global hardware Mute & Info keys
      if (key === 'AudioVolumeMute' || key === 'Mute' || code === 173) {
        e.preventDefault();
        e.stopPropagation();
        window.dispatchEvent(new CustomEvent('snv-tv-mute'));
        return;
      }
      if (key === 'Info' || code === 457) {
        e.preventDefault();
        e.stopPropagation();
        window.dispatchEvent(new CustomEvent('snv-tv-wake-osd'));
        return;
      }

      // Media Play/Pause (global across preview & fullscreen)
      if (
        key === 'MediaPlayPause' ||
        key === 'MediaPlay' ||
        key === 'MediaPause' ||
        code === 179 ||
        code === 415 ||
        code === 19 ||
        code === 10252
      ) {
        e.preventDefault();
        e.stopPropagation();
        window.dispatchEvent(new CustomEvent('snv-tv-playpause'));
        return;
      }

      // Direct Channel Up / Channel Down remote keys (anywhere)
      if (
        key === 'PageUp' ||
        key === 'ChannelUp' ||
        key === 'XF86ChannelUp' ||
        key === 'MediaTrackPrevious' ||
        code === 33 ||
        code === 427 ||
        code === 177
      ) {
        e.preventDefault();
        e.stopPropagation();
        focusChannelAt(safeChannelIdx > 0 ? safeChannelIdx - 1 : filteredChannels.length - 1, true);
        return;
      }
      if (
        key === 'PageDown' ||
        key === 'ChannelDown' ||
        key === 'XF86ChannelDown' ||
        key === 'MediaTrackNext' ||
        code === 34 ||
        code === 428 ||
        code === 176
      ) {
        e.preventDefault();
        e.stopPropagation();
        focusChannelAt((safeChannelIdx + 1) % Math.max(1, filteredChannels.length), true);
        return;
      }

      // Back handling
      if (isBackKey) {
        if (isNumericDialActive?.()) {
          e.preventDefault();
          e.stopPropagation();
          onCancelNumericDial?.(key === 'Backspace' || code === 8 ? 'backspace' : 'cancel');
          return;
        }
        if (searchOpen || searchQuery) {
          e.preventDefault();
          e.stopPropagation();
          closeSearch();
          setFocusZone('channels');
          return;
        }
        if (isFullscreen) {
          e.preventDefault();
          e.stopPropagation();
          const backEv = new CustomEvent('snv-tv-back', { cancelable: true });
          window.dispatchEvent(backEv);
          if (!backEv.defaultPrevented) {
            toggleFullscreen();
          }
          return;
        }
        if (focusZone === 'navbar' || activeEl?.closest('header')) {
          e.preventDefault();
          e.stopPropagation();
          blurActiveIfInsideHeader();
          setFocusZone(
            lastZoneBeforeNavbarRef.current === 'channels' && filteredChannels.length === 0
              ? 'categories'
              : lastZoneBeforeNavbarRef.current
          );
          return;
        }
        if (focusZone === 'actions') {
          e.preventDefault();
          e.stopPropagation();
          setFocusZone('channels');
          return;
        }
        if (focusZone === 'channels') {
          e.preventDefault();
          e.stopPropagation();
          setFocusZone('categories');
        }
        return;
      }

      // 0-9 Numeric channel dialing
      const digit = extractRemoteDigit(e);
      if (digit !== null && onDigitInput) {
        e.preventDefault();
        e.stopPropagation();
        onDigitInput(digit);
        return;
      }

      // Fullscreen remote handling
      if (isFullscreen) {
        window.dispatchEvent(new CustomEvent('snv-tv-wake-osd'));
        const osdButtons = getVisibleFullscreenOsdControls();
        const focusedOsdIdx = activeEl ? osdButtons.indexOf(activeEl) : -1;

        if (key === 'ArrowLeft' || code === 37) {
          e.preventDefault();
          e.stopPropagation();
          if (osdButtons.length > 0) {
            const next = focusedOsdIdx > 0 ? focusedOsdIdx - 1 : osdButtons.length - 1;
            osdButtons[next].focus({ preventScroll: true });
          }
          return;
        }
        if (key === 'ArrowRight' || code === 39) {
          e.preventDefault();
          e.stopPropagation();
          if (osdButtons.length > 0) {
            const next = focusedOsdIdx >= 0 ? (focusedOsdIdx + 1) % osdButtons.length : 0;
            osdButtons[next].focus({ preventScroll: true });
          }
          return;
        }
        if (key === 'ArrowUp' || code === 38) {
          e.preventDefault();
          e.stopPropagation();
          focusChannelAt(safeChannelIdx > 0 ? safeChannelIdx - 1 : filteredChannels.length - 1, true);
          return;
        }
        if (key === 'ArrowDown' || code === 40) {
          e.preventDefault();
          e.stopPropagation();
          focusChannelAt((safeChannelIdx + 1) % Math.max(1, filteredChannels.length), true);
          return;
        }
        if (isOkKey) {
          if (isNumericDialActive?.()) {
            e.preventDefault();
            e.stopPropagation();
            onConfirmNumericDial?.();
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          if (focusedOsdIdx >= 0 && osdButtons[focusedOsdIdx]) {
            osdButtons[focusedOsdIdx].click();
          } else if (key === ' ' || e.code === 'Space') {
            window.dispatchEvent(new CustomEvent('snv-tv-playpause'));
          } else {
            window.dispatchEvent(new CustomEvent('snv-tv-wake-osd'));
          }
          return;
        }
        if (key === 'f' || key === 'F' || e.code === 'KeyF') {
          e.preventDefault();
          e.stopPropagation();
          toggleFullscreen();
          return;
        }
        return;
      }

      // Navbar D-pad zone handling
      if (focusZone === 'navbar' || activeEl?.closest('header')) {
        const navControls = getVisibleNavbarControls();
        const curIdx = activeEl ? navControls.indexOf(activeEl) : -1;

        if (key === 'ArrowLeft' || code === 37) {
          e.preventDefault();
          e.stopPropagation();
          if (navControls.length > 0) {
            const next = curIdx > 0 ? curIdx - 1 : navControls.length - 1;
            navControls[next].focus({ preventScroll: true });
          }
          return;
        }
        if (key === 'ArrowRight' || code === 39) {
          e.preventDefault();
          e.stopPropagation();
          if (navControls.length > 0) {
            const next = curIdx >= 0 ? (curIdx + 1) % navControls.length : 0;
            navControls[next].focus({ preventScroll: true });
          }
          return;
        }
        if (key === 'ArrowDown' || code === 40) {
          e.preventDefault();
          e.stopPropagation();
          blurActiveIfInsideHeader();
          setFocusZone(
            lastZoneBeforeNavbarRef.current === 'channels' && filteredChannels.length === 0
              ? 'categories'
              : lastZoneBeforeNavbarRef.current
          );
          return;
        }
        if (isOkKey) {
          if (activeEl && activeEl.closest('header')) {
            e.preventDefault();
            e.stopPropagation();
            activeEl.click();
          }
          return;
        }
      }

      // Color Keys & Desktop Hotkeys
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (code === 403 || key === 'ColorF0Red' || key === 'r' || key === 'R') {
          if (previewChannel) {
            e.preventDefault();
            e.stopPropagation();
            onToggleFavorite(previewChannel.id);
          }
          return;
        }
        if (code === 405 || key === 'ColorF2Yellow' || key === 'y' || key === 'Y' || key === '/') {
          e.preventDefault();
          e.stopPropagation();
          openSearch();
          return;
        }
        if (
          code === 404 ||
          key === 'ColorF1Green' ||
          key === 'g' ||
          key === 'G' ||
          key === 'z' ||
          key === 'Z'
        ) {
          e.preventDefault();
          e.stopPropagation();
          window.dispatchEvent(new CustomEvent('snv-tv-fit'));
          return;
        }
        if (key === 'm' || key === 'M') {
          e.preventDefault();
          e.stopPropagation();
          window.dispatchEvent(new CustomEvent('snv-tv-mute'));
          return;
        }
        if (key === 'f' || key === 'F') {
          e.preventDefault();
          e.stopPropagation();
          toggleFullscreen();
          return;
        }
      }

      // Spatial 3-Column Navigation (categories <-> channels <-> actions + top navbar)
      if (key === 'ArrowRight' || code === 39) {
        e.preventDefault();
        e.stopPropagation();
        if (focusZone === 'categories') {
          if (filteredChannels.length > 0) {
            setFocusZone('channels');
            const target = filteredChannels[safeChannelIdx];
            if (target && target.id !== activeChannel?.id) {
              scheduleChannelTune(target, true);
            }
          } else {
            setFocusZone('actions');
            setFocusedActionIdx(0);
          }
        } else if (focusZone === 'channels') {
          setFocusZone('actions');
          setFocusedActionIdx(0);
        } else if (focusZone === 'actions') {
          setFocusedActionIdx((i) => (i + 1) % 4);
        }
        return;
      }

      if (key === 'ArrowLeft' || code === 37) {
        e.preventDefault();
        e.stopPropagation();
        if (focusZone === 'actions') {
          if (focusedActionIdx === 0) {
            setFocusZone(filteredChannels.length > 0 ? 'channels' : 'categories');
          } else {
            setFocusedActionIdx((i) => i - 1);
          }
        } else if (focusZone === 'channels') {
          setFocusZone('categories');
        }
        return;
      }

      if (key === 'ArrowUp' || code === 38) {
        e.preventDefault();
        e.stopPropagation();
        if (focusZone === 'categories') {
          if (safeCategoryIdx === 0) {
            focusNavbar('categories');
          } else {
            selectCategoryAt(safeCategoryIdx - 1);
          }
        } else if (focusZone === 'channels') {
          if (safeChannelIdx === 0) {
            focusNavbar('channels');
          } else {
            focusChannelAt(safeChannelIdx - 1, false);
          }
        } else if (focusZone === 'actions') {
          focusNavbar('channels');
        }
        return;
      }

      if (key === 'ArrowDown' || code === 40) {
        e.preventDefault();
        e.stopPropagation();
        if (focusZone === 'categories') {
          if (safeCategoryIdx < categories.length - 1) {
            selectCategoryAt(safeCategoryIdx + 1);
          }
        } else if (focusZone === 'channels') {
          if (safeChannelIdx < filteredChannels.length - 1) {
            focusChannelAt(safeChannelIdx + 1, false);
          }
        }
        return;
      }

      if (isOkKey) {
        if (isNumericDialActive?.()) {
          e.preventDefault();
          e.stopPropagation();
          onConfirmNumericDial?.();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (focusZone === 'categories') {
          if (filteredChannels.length > 0) {
            setFocusZone('channels');
            const target = filteredChannels[safeChannelIdx];
            if (target) scheduleChannelTune(target, true);
          }
        } else if (focusZone === 'channels') {
          const target = filteredChannels[safeChannelIdx];
          if (target && target.id !== activeChannel?.id) {
            scheduleChannelTune(target, true);
          }
          enterFullscreen();
        } else if (focusZone === 'actions') {
          actionRefs.current[focusedActionIdx]?.click();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [
    focusZone,
    focusedActionIdx,
    safeCategoryIdx,
    safeChannelIdx,
    categories.length,
    filteredChannels,
    activeChannel?.id,
    previewChannel,
    isFullscreen,
    searchOpen,
    searchQuery,
    selectCategoryAt,
    focusChannelAt,
    scheduleChannelTune,
    toggleFullscreen,
    enterFullscreen,
    onToggleFavorite,
    openSearch,
    closeSearch,
    blurActiveIfInsideHeader,
    focusNavbar,
    onDigitInput,
    isNumericDialActive,
    onConfirmNumericDial,
    onCancelNumericDial,
  ]);

  const { nowProg, upcomingList } = useMemo(() => {
    if (epgSchedule.length > 0) {
      const liveItem = epgSchedule.find((p) => p.start <= nowMs && p.stop > nowMs) || null;
      const futureItems = epgSchedule.filter((p) => p.start > nowMs).slice(0, 5);
      return { nowProg: liveItem, upcomingList: futureItems };
    }
    const summary = previewChannel ? epgSummary[previewChannel.id] : null;
    const fallbackNow: EpgProgramme | null = summary?.now
      ? {
          id: `${previewChannel?.id || 'ch'}_now`,
          channelId: previewChannel?.id || '',
          start: summary.now.start,
          stop: summary.now.stop,
          title: summary.now.title,
          desc: '',
          category: summary.now.category,
          icon: summary.now.icon,
          isMovie: summary.now.isMovie,
        }
      : null;
    const fallbackNext: EpgProgramme[] = summary?.next
      ? [
          {
            id: `${previewChannel?.id || 'ch'}_next`,
            channelId: previewChannel?.id || '',
            start: summary.next.start,
            stop: summary.next.stop,
            title: summary.next.title,
            desc: '',
            category: summary.next.category,
            icon: '',
            isMovie: summary.next.isMovie,
          },
        ]
      : [];
    return { nowProg: fallbackNow, upcomingList: fallbackNext };
  }, [epgSchedule, epgSummary, previewChannel, nowMs]);

  const nowProgressPct = nowProg ? getProgressPercent(nowProg.start, nowProg.stop, nowMs) : 0;
  const qualityBadge = getQualityBadge(previewChannel, liveResolution);
  const isFav = previewChannel ? favorites.has(previewChannel.id) : false;
  const visibleChannels = filteredChannels.slice(0, visibleChannelCount);

  return (
    <section
      aria-label="Live TV 3-Column View"
      className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-24 md:overflow-hidden md:pb-0"
    >
      <STBStyles />

      {/* 3-Column Master-Detail-Preview Grid (Mobile: Sticky Top Video -> Categories -> Channels -> EPG) */}
      <div className="mx-auto flex min-h-0 w-full max-w-[1920px] flex-1 flex-col gap-3 pb-4 md:flex-row md:gap-3.5 md:px-6 md:pb-5 md:pt-2 lg:gap-4 lg:px-10">
        {/* ================================================================ */}
        {/* COLUMN 1 (Left - 23%): Category Sidebar                         */}
        {/* ================================================================ */}
        <aside
          aria-label="Categories"
          className="snv-stb-pane order-2 mx-3.5 flex shrink-0 flex-col overflow-hidden rounded-2xl border md:order-1 md:mx-0 md:w-[24%] xl:w-[23%]"
        >
          <div className="hidden shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3 md:flex">
            <div className="min-w-0">
              <p className="text-[15px] font-semibold tracking-[-0.015em] text-white">
                Categories
              </p>
              <p className="mt-0.5 truncate text-[12px] text-white/48">
                Showing{' '}
                <span className="font-medium text-white/82">{selectedCategory?.label}</span>
              </p>
            </div>
          </div>

          {/* Mobile: Horizontal category chips */}
          <div className="snv-stb-scroll flex flex-row gap-1.5 overflow-x-auto p-2 md:hidden">
            {categories.map((cat) => {
              const idx = cat.flatIdx;
              const isSelected = idx === safeCategoryIdx && !searchQuery;
              const isFocused = focusZone === 'categories' && idx === safeCategoryIdx;
              return (
                <button
                  key={`mob_${cat.key}`}
                  type="button"
                  onClick={() => {
                    blurActiveIfInsideHeader();
                    setFocusZone('categories');
                    selectCategoryAt(idx);
                  }}
                  className={`flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors duration-150 ${
                    isFocused || isSelected
                      ? 'border-white bg-white text-[#1D2025]'
                      : 'border-transparent bg-white/[0.03] text-white/80 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  <span
                    className={
                      isFocused || isSelected ? 'text-[#1D2025]' : 'text-white/58'
                    }
                  >
                    {cat.icon}
                  </span>
                  <span className="whitespace-nowrap text-[13px] font-medium">
                    {cat.label}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isFocused || isSelected
                        ? 'bg-[#1D2025]/[0.08] text-[#1D2025]/70'
                        : 'bg-white/[0.07] text-white/55'
                    }`}
                  >
                    {cat.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop / Tablet Landscape / Smart TV: Exact CategorySidebar vertical sections & styling */}
          <div className="snv-stb-scroll hidden min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 pt-2 md:block">
            {categorySections.map((section) => (
              <section key={section.id} aria-label={section.label} className="pt-3 first:pt-0">
                {section.id !== 'quick' && (
                  <div className="flex items-center gap-3 px-2.5 pb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
                      {section.label}
                    </span>
                    <span aria-hidden="true" className="h-px flex-1 bg-white/[0.08]" />
                  </div>
                )}

                <div className="space-y-1">
                  {section.items.map((cat) => {
                    const idx = cat.flatIdx;
                    const isSelected = idx === safeCategoryIdx && !searchQuery;
                    const isFocused = focusZone === 'categories' && idx === safeCategoryIdx;
                    const empty = cat.count === 0;

                    return (
                      <button
                        key={cat.key}
                        ref={(el) => {
                          categoryRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => {
                          blurActiveIfInsideHeader();
                          setFocusZone('categories');
                          selectCategoryAt(idx);
                        }}
                        className={`group relative flex min-h-[54px] w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-colors duration-150 ${
                          isFocused
                            ? 'border-white bg-white text-[#1D2025] shadow-[0_10px_30px_-18px_rgba(255,255,255,0.65)]'
                            : isSelected
                              ? 'border-white/[0.22] bg-white/[0.09] text-white'
                              : 'border-transparent bg-white/[0.025] text-white/86 hover:border-white/[0.12] hover:bg-white/[0.075] hover:text-white'
                        }`}
                      >
                        {isFocused && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-[#1D2025]"
                          />
                        )}
                        {!isFocused && isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r bg-white"
                          />
                        )}

                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
                            isFocused
                              ? 'bg-[#1D2025]/[0.08] text-[#1D2025]'
                              : isSelected
                                ? 'bg-white/[0.12] text-white'
                                : 'bg-white/[0.06] text-white/58 group-hover:text-white'
                          }`}
                        >
                          {cat.icon}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span
                            className={`block truncate text-[14.5px] font-medium tracking-[-0.01em] ${
                              isFocused ? 'text-[#1D2025]' : 'text-white/92'
                            }`}
                          >
                            {cat.label}
                          </span>

                          {cat.hint && (
                            <span
                              className={`mt-0.5 block truncate text-[12px] ${
                                isFocused ? 'text-[#1D2025]/55' : 'text-white/42'
                              }`}
                            >
                              {cat.hint}
                            </span>
                          )}
                        </span>

                        <span
                          className={`min-w-[38px] shrink-0 rounded-full px-2 py-0.5 text-center text-[12px] font-semibold tabular-nums ${
                            isFocused
                              ? 'bg-[#1D2025]/[0.08] text-[#1D2025]/70'
                              : isSelected
                                ? 'bg-white/[0.14] text-white'
                                : empty
                                  ? 'text-white/28'
                                  : 'bg-white/[0.07] text-white/65 group-hover:text-white'
                          }`}
                        >
                          {empty ? '0' : cat.count.toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </aside>

        {/* ================================================================ */}
        {/* COLUMN 2 (Middle): Channel List (Matched to CategorySidebar UI)  */}
        {/* ================================================================ */}
        <section
          aria-label="Channel List"
          className="snv-stb-pane order-3 mx-3.5 flex max-h-[46dvh] min-h-[250px] flex-1 flex-col overflow-hidden rounded-2xl border md:order-2 md:mx-0 md:max-h-none md:min-h-0 md:min-w-0 md:flex-1"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold tracking-[-0.015em] text-white">
                {searchQuery.trim() ? `Search: ${searchQuery.trim()}` : selectedCategory?.label}
              </p>
              <p className="mt-0.5 truncate text-[12px] text-white/48">
                {filteredChannels.length.toLocaleString()}{' '}
                {filteredChannels.length === 1 ? 'channel' : 'channels'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => (searchOpen ? closeSearch() : openSearch())}
              title="Search channels (Yellow / /)"
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors duration-150 ${
                searchOpen || searchQuery
                  ? 'border-white bg-white text-[#1D2025]'
                  : 'border-white/[0.12] bg-white/[0.06] text-white/75 hover:bg-white/[0.12] hover:text-white'
              }`}
            >
              <Search className="h-3.5 w-3.5" />
              <span>Filter</span>
            </button>
          </div>

          {(searchOpen || searchQuery) && (
            <div className="border-b border-white/[0.08] px-3 py-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search channel, number or show"
                  className="h-10 w-full rounded-full border border-white/[0.12] bg-white/[0.07] pl-9 pr-9 text-[13.5px] text-white outline-none transition-colors duration-150 placeholder:text-white/42 focus:border-white/30 focus:bg-white/[0.10]"
                />
                <button
                  type="button"
                  onClick={closeSearch}
                  aria-label="Clear search"
                  className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/[0.10] hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="snv-stb-scroll flex-1 overflow-y-auto px-2.5 pb-3 pt-2">
            {visibleChannels.length === 0 ? (
              <div className="flex h-full min-h-[160px] flex-col items-center justify-center p-6 text-center">
                <Tv className="mb-2 h-6 w-6 text-white/25" />
                <p className="text-[14px] font-medium text-white/80">No matching channels</p>
                <p className="mt-1 text-[12px] text-white/45">
                  Switch category or clear your filter.
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {visibleChannels.map((ch, idx) => {
                  const isFocused = focusZone === 'channels' && idx === safeChannelIdx;
                  const isSelected = idx === safeChannelIdx || ch.id === activeChannel?.id;
                  const chNum = String(ch.channelNumber ?? ch.channelNo ?? idx + 1).padStart(2, '0');
                  const liveProgram = epgSummary[ch.id]?.now?.title;
                  const chFav = favorites.has(ch.id);

                  return (
                    <div
                      key={ch.id}
                      className={`group relative flex min-h-[56px] w-full items-center gap-1 rounded-2xl border transition-colors duration-150 ${
                        isFocused
                          ? 'border-white bg-white text-[#1D2025] shadow-[0_10px_30px_-18px_rgba(255,255,255,0.65)]'
                          : isSelected
                            ? 'border-white/[0.22] bg-white/[0.09] text-white'
                            : 'border-transparent bg-white/[0.025] text-white/86 hover:border-white/[0.12] hover:bg-white/[0.075] hover:text-white'
                      }`}
                    >
                      {isFocused && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-[#1D2025]"
                        />
                      )}
                      {!isFocused && isSelected && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r bg-white"
                        />
                      )}

                      <button
                        ref={(el) => {
                          channelRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => {
                          blurActiveIfInsideHeader();
                          setFocusZone('channels');
                          focusChannelAt(idx, true);
                        }}
                        onDoubleClick={() => {
                          blurActiveIfInsideHeader();
                          setFocusZone('channels');
                          focusChannelAt(idx, true);
                          enterFullscreen();
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 py-2 pl-3 pr-1 text-left focus:outline-none"
                      >
                        <span
                          className={`min-w-[32px] shrink-0 rounded-full px-1.5 py-0.5 text-center text-[11.5px] font-semibold tabular-nums ${
                            isFocused
                              ? 'bg-[#1D2025]/[0.08] text-[#1D2025]/70'
                              : isSelected
                                ? 'bg-white/[0.14] text-white'
                                : 'bg-white/[0.06] text-white/55'
                          }`}
                        >
                          {chNum}
                        </span>

                        <ChannelLogo src={ch.logo} name={ch.name} size="sm" />

                        <span className="min-w-0 flex-1">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span
                              className={`truncate text-[14.5px] font-medium tracking-[-0.01em] ${
                                isFocused ? 'text-[#1D2025]' : 'text-white/92'
                              }`}
                            >
                              {ch.name}
                            </span>

                            {ch.isHD && (
                              <span
                                className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                                  isFocused
                                    ? 'bg-[#1D2025]/[0.08] text-[#1D2025]/70'
                                    : isSelected
                                      ? 'bg-white/[0.14] text-white'
                                      : 'bg-white/[0.07] text-white/60'
                                }`}
                              >
                                HD
                              </span>
                            )}
                          </span>

                          <span
                            className={`mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[12px] ${
                              isFocused ? 'text-[#1D2025]/58' : 'text-white/45'
                            }`}
                          >
                            {isSelected && (
                              <span
                                className="h-[6px] w-[6px] shrink-0 rounded-full"
                                style={{ background: isFocused ? '#1D2025' : OK }}
                              />
                            )}
                            <span className="truncate">
                              {liveProgram || `${ch.language} · ${ch.genre}`}
                            </span>
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(ch.id);
                        }}
                        aria-label={
                          chFav
                            ? `Remove ${ch.name} from favourites`
                            : `Add ${ch.name} to favourites`
                        }
                        title={chFav ? 'Remove from favourites' : 'Add to favourites'}
                        className={`mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-opacity duration-150 ${
                          chFav
                            ? ''
                            : isFocused
                              ? 'text-[#1D2025]/45 hover:bg-[#1D2025]/10 hover:text-[#1D2025]'
                              : 'text-white/35 opacity-0 hover:bg-white/[0.10] hover:text-white group-hover:opacity-100'
                        }`}
                        style={chFav ? { color: FAV } : undefined}
                      >
                        <Star className="h-4 w-4" fill={chFav ? FAV : 'none'} />
                      </button>
                    </div>
                  );
                })}
                {visibleChannelCount < filteredChannels.length && (
                  <div ref={channelSentinelRef} aria-hidden="true" className="h-4" />
                )}
              </div>
            )}
          </div>
        </section>

        {/* ================================================================ */}
        {/* COLUMN 3 (Right - 42%): Preview Player + EPG Info + Color Keys  */}
        {/* ================================================================ */}
        <aside
          aria-label="Preview Player and EPG"
          className="contents md:order-3 md:flex md:w-[42%] md:shrink-0 md:flex-col md:gap-3"
        >
          {/* Top Half: 16:9 Live Preview Video Player (Pinned Top on Mobile, Top of Column 3 on PC/TV) */}
          <div
            className={
              isFullscreen
                ? 'contents'
                : 'order-1 sticky top-0 z-20 shrink-0 border-b border-white/[0.08] bg-[#14161A] md:static md:border-b-0 md:bg-transparent'
            }
          >
            <VideoPlayer
              channel={previewChannel}
              epgSummary={previewChannel ? epgSummary[previewChannel.id] || null : null}
              allChannels={allChannels}
              allEpgSummary={epgSummary}
              activeCategory={selectedCategory.selection}
              quickCategories={[]}
              favorites={favorites}
              recentIds={recentIds}
              nowMs={nowMs}
              isFavorite={isFav}
              onToggleFavorite={onToggleFavorite}
              onSelectChannel={onSelectChannel}
              onSelectCategory={(cat) => {
                onSearchChange('');
                onCategoryChange(cat);
              }}
              onPrevChannel={onPrevChannel}
              onNextChannel={onNextChannel}
              onRefreshTokens={onRefreshTokens}
              activeSourceId={activeSourceId}
              sources={sources}
              onSelectSource={onSelectSource}
              stbPreviewMode
              stbFullscreen={isFullscreen}
              onToggleStbFullscreen={toggleFullscreen}
              onStbFullscreenChange={setIsFullscreen}
              onResolutionChange={setLiveResolution}
            />
          </div>

          {/* Bottom Half: EPG Metadata (Matched to Categories & Channels Design) */}
          <div className="snv-stb-pane order-4 mx-3.5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border md:mx-0">
            {previewChannel && (
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <ChannelLogo src={previewChannel.logo} name={previewChannel.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold tracking-[-0.015em] text-white">
                      {previewChannel.name}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-white/48">
                      CH {String(previewChannel.channelNumber ?? previewChannel.channelNo).padStart(2, '0')}
                      {' · '}
                      {previewChannel.language}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="rounded-full bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white/75">
                    {qualityBadge}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(previewChannel.id)}
                    aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
                    title={isFav ? 'Remove from favourites' : 'Add to favourites'}
                    className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 ${
                      isFav
                        ? 'bg-white/[0.08]'
                        : 'text-white/50 hover:bg-white/[0.08] hover:text-white'
                    }`}
                    style={isFav ? { color: FAV } : undefined}
                  >
                    <Star className="h-4 w-4" fill={isFav ? FAV : 'none'} />
                  </button>
                </div>
              </div>
            )}

            <div className="snv-stb-scroll flex-1 overflow-y-auto px-3 pb-3 pt-2.5">
              {previewChannel ? (
                <>
                  {/* ON NOW section */}
                  <section aria-label="On now">
                    <div className="flex items-center gap-3 px-1 pb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
                        On now
                      </span>
                      <span aria-hidden="true" className="h-px flex-1 bg-white/[0.08]" />
                      {nowProg && (
                        <span className="text-[11px] font-medium tabular-nums text-white/48">
                          {formatRemaining(nowProg.stop, nowMs)}
                        </span>
                      )}
                    </div>

                    <article className="relative overflow-hidden rounded-2xl border border-white/[0.12] bg-white/[0.04] p-3">
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-white"
                      />

                      <div className="flex items-center gap-3">
                        <ShowArtwork
                          src={nowProg?.icon}
                          film={nowProg ? isFilmProgramme(nowProg) : false}
                          className="h-[56px] w-[96px] rounded-xl sm:h-[62px] sm:w-[106px]"
                          iconClass="h-4 w-4"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex items-center gap-2">
                            <span
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#7FC8A0]/[0.12] px-2 py-0.5 text-[10.5px] font-semibold"
                              style={{ color: OK }}
                            >
                              <span
                                className="h-[5.5px] w-[5.5px] rounded-full"
                                style={{ background: OK }}
                              />
                              Live
                            </span>

                            {nowProg && (
                              <span className="truncate text-[11.5px] tabular-nums text-white/48">
                                {formatDuration(nowProg.stop - nowProg.start)}
                              </span>
                            )}
                          </div>

                          <p className="truncate text-[14.5px] font-semibold tracking-[-0.01em] text-white">
                            {nowProg
                              ? nowProg.title
                              : `${previewChannel.language} · ${previewChannel.genre} Live`}
                          </p>

                          <p className="mt-0.5 truncate text-[12px] tabular-nums text-white/48">
                            {nowProg
                              ? formatStbTimeRange(nowProg.start, nowProg.stop)
                              : `${previewChannel.language} · ${previewChannel.genre}`}
                          </p>
                        </div>
                      </div>

                      {nowProg?.desc && (
                        <p className="mt-2.5 line-clamp-2 text-[12px] leading-[1.45] text-white/50">
                          {nowProg.desc}
                        </p>
                      )}

                      <div
                        className="mt-2.5 h-[2.5px] w-full overflow-hidden rounded-full bg-white/[0.12]"
                        role="progressbar"
                        aria-valuenow={Math.round(nowProg ? nowProgressPct : 100)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      >
                        <div
                          className="h-full rounded-full bg-white transition-[width] duration-1000 ease-linear"
                          style={{ width: `${nowProg ? Math.max(3, nowProgressPct) : 100}%` }}
                        />
                      </div>
                    </article>
                  </section>

                  {/* UP NEXT section */}
                  <section aria-label="Up next" className="pt-3.5">
                    <div className="flex items-center gap-3 px-1 pb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
                        Up next
                      </span>
                      <span aria-hidden="true" className="h-px flex-1 bg-white/[0.08]" />
                      {epgLoading && (
                        <span className="text-[11px] text-white/35">Updating…</span>
                      )}
                    </div>

                    {upcomingList.length === 0 ? (
                      <div className="rounded-2xl border border-transparent bg-white/[0.025] px-3.5 py-3 text-[12px] text-white/45">
                        No upcoming schedule data available for this channel.
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {upcomingList.map((prog) => {
                          const dur = formatDuration(prog.stop - prog.start);
                          const startsIn = formatStartsIn(prog.start, nowMs);
                          return (
                            <div
                              key={prog.id}
                              className="flex items-center gap-3 rounded-2xl border border-transparent bg-white/[0.025] p-2.5 transition-colors duration-150 hover:border-white/[0.12] hover:bg-white/[0.075]"
                            >
                              <ShowArtwork
                                src={prog.icon}
                                film={isFilmProgramme(prog)}
                                className="h-[48px] w-[82px] rounded-xl sm:h-[52px] sm:w-[90px]"
                                iconClass="h-4 w-4"
                              />

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[13.5px] font-medium tracking-[-0.01em] text-white/92">
                                  {prog.title}
                                </p>
                                <p className="mt-0.5 truncate text-[11.5px] tabular-nums text-white/50">
                                  {formatStbTimeRange(prog.start, prog.stop)}
                                </p>
                                <p className="mt-0.5 truncate text-[11px] tabular-nums text-white/40">
                                  {startsIn} · {dur}
                                </p>
                              </div>

                              <span className="hidden shrink-0 rounded-full bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-medium text-white/62 sm:inline-block">
                                {isFilmProgramme(prog) ? 'Movie' : prog.category || 'Show'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-[13px] text-white/45">
                  Select a channel to inspect EPG &amp; preview stream.
                </div>
              )}
            </div>

            {/* Footer: Quick Action Color Keys Legend (hidden in mobile/portrait) */}
            <footer className="hidden shrink-0 flex-wrap items-center justify-between gap-1.5 border-t border-white/[0.08] bg-black/[0.16] px-3.5 py-2 text-[11.5px] md:flex [@media(orientation:portrait)_and_(max-width:900px)]:!hidden">
              <button
                ref={(el) => {
                  actionRefs.current[0] = el;
                }}
                type="button"
                onClick={() => previewChannel && onToggleFavorite(previewChannel.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-1 transition-colors sm:justify-start ${
                  focusZone === 'actions' && focusedActionIdx === 0
                    ? 'snv-stb-action-focused'
                    : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#ef4444]" />
                <span className="truncate">{isFav ? 'Unfavorite' : 'Favorite'}</span>
              </button>

              <button
                ref={(el) => {
                  actionRefs.current[1] = el;
                }}
                type="button"
                onClick={() => (searchOpen ? closeSearch() : openSearch())}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-1 transition-colors sm:justify-start ${
                  focusZone === 'actions' && focusedActionIdx === 1
                    ? 'snv-stb-action-focused'
                    : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#eab308]" />
                <span className="truncate">Search</span>
              </button>

              <button
                ref={(el) => {
                  actionRefs.current[2] = el;
                }}
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('snv-tv-fit'))}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-1 transition-colors sm:justify-start ${
                  focusZone === 'actions' && focusedActionIdx === 2
                    ? 'snv-stb-action-focused'
                    : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#22c55e]" />
                <span className="truncate">Aspect Ratio</span>
              </button>

              <button
                ref={(el) => {
                  actionRefs.current[3] = el;
                }}
                type="button"
                onClick={toggleFullscreen}
                className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-1 font-semibold transition-colors sm:justify-start ${
                  focusZone === 'actions' && focusedActionIdx === 3
                    ? 'snv-stb-action-focused'
                    : 'text-white/90 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <span className="rounded border border-white/25 bg-white/10 px-1.5 text-[10px]">
                  OK
                </span>
                <span className="truncate">Fullscreen</span>
              </button>
            </footer>
          </div>
        </aside>
      </div>
    </section>
  );
};

export const STBLiveScreen = memo(STBLiveScreenComponent);

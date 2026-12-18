export interface Channel {
  id: string;
  channelNo: number;
  channelNumber: number;
  name: string;
  logo: string;
  language: string;
  genre: string;
  rawGroup: string;
  isHD: boolean;
  priority: number;
  manifestType: string;
  licenseType: string;
  licenseUrl?: string;
  clearKeys: Record<string, string> | null;
  drm?: {
    type: 'clearkey';
    keyId: string;
    key: string;
  };
  cookie: string;
  userAgent: string;
  referrer?: string;
  headers?: Record<string, string>;
  streamUrl: string;
  innerUrl: string;
  proxyBase: string;
  targetHost: string;
  isGlobalPlayable: boolean;
}

export type PlaylistSourceId = 's1' | 's2' | 's3' | 'f1' | 'f2' | 'freetv' | 'all';

export interface PlaylistSourceInfo {
  id: string;
  label: string;
  name: string;
  subtitle: string;
  ok: boolean;
  count: number;
  error?: string;
  lastCheckedAt?: number;
}

export interface PlaylistResponse {
  activeSourceId: string;
  fallbackFrom?: string | null;
  sources: PlaylistSourceInfo[];
  fetchedAt: number;
  total: number;
  tokenExpiry: number | null;
  byLanguage: Record<string, number>;
  byGenre: Record<string, number>;
  channels: Channel[];
}

export interface EpgProgramme {
  id: string;
  channelId: string;
  start: number;
  stop: number;
  title: string;
  desc: string;
  category: string;
  icon: string;
  isMovie: boolean;
}

export interface EpgSummaryEntry {
  now: {
    title: string;
    start: number;
    stop: number;
    category: string;
    isMovie: boolean;
    icon: string;
  } | null;
  next: {
    title: string;
    start: number;
    stop: number;
    category: string;
    isMovie: boolean;
  } | null;
  count: number;
}

export interface EpgStatus {
  ready: boolean;
  source: string;
  lastLoadedAt: number;
  totalProgrammes: number;
  totalChannelsWithEpg: number;
  lastError: string | null;
}

export interface FeaturedEntry {
  channel: {
    id: string;
    name: string;
    logo: string;
    language: string;
    genre: string;
    isHD: boolean;
    priority: number;
  };
  programme: EpgProgramme;
  next?: {
    title: string;
    start: number;
    stop: number;
    category: string;
  } | null;
}

export interface FeaturedResponse {
  generatedAt: number;
  moviesNow: FeaturedEntry[];
  moviesUpcoming: FeaturedEntry[];
  odiaNow: FeaturedEntry[];
  kidsNow: FeaturedEntry[];
  hindiSerialsNow: FeaturedEntry[];
  devotionalNow: FeaturedEntry[];
}

export interface Reminder {
  id: string;
  channelId: string;
  channelName: string;
  channelLogo: string;
  title: string;
  start: number;
  stop: number;
  category: string;
  notified?: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  tone?: 'info' | 'success' | 'warning' | 'live';
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}

export type ViewMode = 'live' | 'guide' | 'discover';

export interface CategorySelection {
  type: 'all' | 'favorites' | 'recent' | 'language' | 'genre';
  value: string;
  label: string;
}

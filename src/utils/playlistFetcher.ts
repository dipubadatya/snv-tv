
import { Channel, PlaylistResponse, PlaylistSourceId } from '../types';

declare global {
  interface ImportMeta {
    readonly env: Record<string, string | undefined>;
  }
}

function readEnvPlaylistUrl(val: string | undefined): string {
  return typeof val === 'string' ? val.trim().replace(/^['"]|['"]$/g, '') : '';
}

// Reads the same PLAYLIST_* env variables used in server/m3uParser.js
export const FALLBACK_SOURCE_URLS: Record<PlaylistSourceId, string> = {
  s1: readEnvPlaylistUrl(import.meta.env.PLAYLIST_SNV_PRIME),
  s2: readEnvPlaylistUrl(import.meta.env.PLAYLIST_SNV_ULTRA),
  s3: readEnvPlaylistUrl(import.meta.env.PLAYLIST_SNV_AUTO),
  f1: readEnvPlaylistUrl(import.meta.env.PLAYLIST_FREE_INDIA),
  f2: readEnvPlaylistUrl(import.meta.env.PLAYLIST_FREE_HINDI),
  freetv: readEnvPlaylistUrl(import.meta.env.PLAYLIST_FREE_INDIA),
  all: readEnvPlaylistUrl(import.meta.env.PLAYLIST_SNV_PRIME),
};

// Reliable CORS Fallback Proxies
const CORS_PROXY_BUILDERS: Array<(url: string) => string> = [
  (url) => url, // Direct first (snv-tv2 already sends CORS headers)
  (url) => `https://corsproxy.io/?url=${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
];

// Odia Detection Rules
const ODIA_REGEX = /\b(odia|oriya|odisha|tarang|sarthak|kalinga|kanak|prameya|nandighosha|argus|badakhabar|sidharth|star kiran|alankar|prarthana|otv|mbc|jay jagannath)\b/i;

// Indian & National English Channels
const ENGLISH_REGEX = /\b(english|bbc|cnn|cnbc tv18|et now|times now|mirror now|india today|wion|star movies|sony pix|movies now|mn\+|mnx|romedy|animax|nat geo|discovery english|eurosport|willow)\b/i;

// Foreign (Spanish, Portuguese, Latin) Filter
const FOREIGN_REGEX = /\b(rtp\s*\d*|sic\s*\w*|tvi|globo|record\s*tv|antena\s*3|telecinco|cuatro|la\s*1|la\s*2|spain|portugal|brasil|brazil|latino|mexico|france|german|italian|albanian|arabic|turkish|russian)\b/i;

export async function fetchPlaylistWithCorsFallback(
  url: string,
  timeoutMs = 15000
): Promise<string> {
  let lastError: Error | null = null;

  for (let i = 0; i < CORS_PROXY_BUILDERS.length; i++) {
    const fetchUrl = CORS_PROXY_BUILDERS[i](url);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(fetchUrl, { cache: 'no-store', signal: controller.signal });
      window.clearTimeout(timer);
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status}`);
        continue;
      }
      const text = await res.text();
      if (!text || !text.trim()) {
        lastError = new Error('Empty response');
        continue;
      }
      return text;
    } catch (err) {
      window.clearTimeout(timer);
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }

  throw lastError || new Error('All playlist fetch endpoints failed');
}

function base64UrlToHex(val: string): string {
  const str = String(val || '').trim();
  if (!str) return '';
  const cleaned = str.replace(/-/g, '');
  if (/^[0-9a-f]{32}$/i.test(cleaned)) return cleaned.toLowerCase();
  try {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const bin = atob(b64);
    if (bin.length === 16) {
      let hex = '';
      for (let i = 0; i < bin.length; i++) {
        hex += bin.charCodeAt(i).toString(16).padStart(2, '0');
      }
      return hex;
    }
  } catch { }
  return str;
}

function parseClearKeysClient(
  licenseType: string,
  licenseKeyRaw: string
): Record<string, string> | null {
  if (!licenseKeyRaw) return null;
  const lt = licenseType.trim().toLowerCase();
  let raw = licenseKeyRaw.trim();
  const clearKeys: Record<string, string> = {};
  const hasExplicit = lt.includes('clearkey');
  const hasHexPair = /[0-9a-f-]{32,36}\s*:\s*[0-9a-f-]{32,36}/i.test(raw);
  const isJson = raw.startsWith('{') || raw.startsWith('[');
  if (!hasExplicit && !((!lt || lt === 'none') && (hasHexPair || isJson))) return null;

  if (!isJson && !raw.includes(':')) {
    try {
      let b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4 !== 0) b64 += '=';
      const decoded = atob(b64);
      if (decoded.trim().startsWith('{')) raw = decoded.trim();
    } catch { }
  }

  if (raw.startsWith('{')) {
    try {
      const obj = JSON.parse(raw) as { keys?: Array<{ kid?: string; k?: string }> } & Record<string, unknown>;
      if (Array.isArray(obj.keys)) {
        for (const k of obj.keys) {
          if (k?.kid && k?.k) {
            clearKeys[base64UrlToHex(k.kid)] = base64UrlToHex(k.k);
          }
        }
      } else {
        for (const [k, v] of Object.entries(obj)) {
          if (typeof v === 'string' && k && v) {
            clearKeys[base64UrlToHex(k)] = base64UrlToHex(v);
          }
        }
      }
    } catch { }
  } else if (raw.includes(':')) {
    for (const pair of raw.split(',')) {
      const idx = pair.indexOf(':');
      if (idx > 0) {
        const kid = pair.slice(0, idx).trim();
        const key = pair.slice(idx + 1).trim();
        if (kid && key) clearKeys[base64UrlToHex(kid)] = base64UrlToHex(key);
      }
    }
  }

  return Object.keys(clearKeys).length > 0 ? clearKeys : null;
}

function normalizeClientRawText(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.includes('#EXTM3U') || trimmed.includes('#EXTINF')) return trimmed;

  const links = Array.from(
    new Set(
      (trimmed.match(/https?:\/\/[^\s"'<>\\()]+?\.(?:m3u8?|mpd)(?:\?[^\s"'<>\\()]*)?/gi) || []).map((u) =>
        u.replace(/&amp;/g, '&')
      )
    )
  );
  if (links.length === 0) return '';

  const lines = ['#EXTM3U'];
  links.forEach((u, idx) => {
    lines.push(`#EXTINF:-1 tvg-id="${idx + 1}" group-title="Entertainment",Stream ${idx + 1}`);
    lines.push(u);
  });
  return lines.join('\n');
}

export async function fetchAndParseClientFallback(
  sourceId: PlaylistSourceId
): Promise<PlaylistResponse> {
  const url = FALLBACK_SOURCE_URLS[sourceId] || FALLBACK_SOURCE_URLS.s1;
  if (!url) {
    throw new Error(`Playlist URL for ${sourceId} is missing in .env`);
  }
  const raw = await fetchPlaylistWithCorsFallback(url);
  const text = normalizeClientRawText(raw);
  if (!text) throw new Error('Invalid playlist response');

  const lines = text.split(/\r?\n/);
  const channels: Channel[] = [];
  let globalTokenExpiry: number | null = null;

  let cur: {
    id: string;
    name: string;
    logo: string;
    group: string;
    parsedChno: number;
    kodiprop: Record<string, string>;
    userAgent: string;
    referrer: string;
    cookie: string;
    headers: Record<string, string>;
  } | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const idMatch = line.match(/tvg-id="([^"]*)"/);
      const nameMatch = line.match(/tvg-name="([^"]*)"/);
      const logoMatch = line.match(/tvg-logo="([^"]*)"/);
      const grpMatch = line.match(/group-title="([^"]*)"/);
      const chnoMatch = line.match(/(?:tvg-chno|channel-number|tvg-num|chno)=(?:"([^"]*)"|'([^']*)'|(\d+))/i);
      const commaIdx = line.lastIndexOf(',');
      const rawName = (commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '') || nameMatch?.[1] || 'Channel';
      const rawChnoStr = (chnoMatch?.[1] || chnoMatch?.[2] || chnoMatch?.[3] || '').trim();
      const parsedChno = /^\d+$/.test(rawChnoStr) ? parseInt(rawChnoStr, 10) : 0;

      // Clean redundant Stalker prefixes
      const name = rawName.replace(/^(?:ODIA|ODITVA|HINDI)\s*\|\s*/i, '').trim();

      cur = {
        id: idMatch?.[1] || String(channels.length + 1),
        name,
        logo: logoMatch?.[1] || '',
        group: grpMatch?.[1] || 'Entertainment',
        parsedChno: parsedChno > 0 ? parsedChno : 0,
        kodiprop: {},
        userAgent: '',
        referrer: '',
        cookie: '',
        headers: {},
      };
    } else if (cur && line.startsWith('#KODIPROP:')) {
      const kv = line.slice('#KODIPROP:'.length);
      const eq = kv.indexOf('=');
      if (eq > 0) cur.kodiprop[kv.slice(0, eq).trim()] = kv.slice(eq + 1).trim();
    } else if (cur && line.startsWith('#EXTVLCOPT:')) {
      const kv = line.slice('#EXTVLCOPT:'.length);
      if (kv.startsWith('http-user-agent=')) cur.userAgent = kv.slice('http-user-agent='.length).trim();
      else if (kv.startsWith('http-referrer=')) cur.referrer = kv.slice('http-referrer='.length).trim();
      else if (kv.startsWith('http-referer=')) cur.referrer = kv.slice('http-referer='.length).trim();
      else if (kv.startsWith('http-cookie=')) cur.cookie = kv.slice('http-cookie='.length).trim();
    } else if (cur && line.startsWith('#EXTHTTP:')) {
      try {
        const obj = JSON.parse(line.slice('#EXTHTTP:'.length)) as Record<string, string>;
        for (const [k, v] of Object.entries(obj)) {
          const l = k.toLowerCase();
          if (l === 'cookie') cur.cookie = v;
          else if (l === 'user-agent') cur.userAgent = v;
          else if (l === 'referer' || l === 'referrer') cur.referrer = v;
          else cur.headers[k] = v;
        }
      } catch { }
    } else if (cur && !line.startsWith('#')) {
      const pipeIdx = line.indexOf('|');
      const cleanUrl = pipeIdx >= 0 ? line.slice(0, pipeIdx).trim() : line;
      if (pipeIdx >= 0) {
        const parts = line.slice(pipeIdx + 1).split(/[&;]+/);
        for (const p of parts) {
          const eq = p.indexOf('=');
          if (eq <= 0) continue;
          const pk = p.slice(0, eq).trim().toLowerCase();
          const rawPv = p.slice(eq + 1).trim();
          let pv = rawPv;
          try {
            pv = decodeURIComponent(rawPv);
          } catch { }
          if (pk === 'user-agent' || pk === 'useragent') cur.userAgent = pv;
          else if (pk === 'referer' || pk === 'referrer') cur.referrer = pv;
          else if (pk === 'cookie') cur.cookie = pv;
          else if (pk === 'origin') cur.headers['Origin'] = pv;
        }
      }

      // Check Token Expiry from Cookie
      if (cur.cookie) {
        const expMatch = cur.cookie.match(/exp=(\d+)/);
        if (expMatch) {
          const expTime = Number(expMatch[1]) * 1000;
          if (!globalTokenExpiry || expTime < globalTokenExpiry) {
            globalTokenExpiry = expTime;
          }
        }
      }

      // Smart Language Detection
      let language = 'Hindi';
      const isForeign = FOREIGN_REGEX.test(cur.name) || FOREIGN_REGEX.test(cur.group);
      if (ODIA_REGEX.test(cur.name) || ODIA_REGEX.test(cur.group)) {
        language = 'Odia';
      } else if (ENGLISH_REGEX.test(cur.name) || cur.group.toLowerCase().includes('english')) {
        language = 'English';
      }

      // Exclude unwanted foreign channels
      if (!isForeign) {
        const rawLt = cur.kodiprop['inputstream.adaptive.license_type'] || 'none';
        const rawLk = cur.kodiprop['inputstream.adaptive.license_key'] || '';
        const clearKeys = parseClearKeysClient(rawLt, rawLk);
        const primary = clearKeys ? Object.entries(clearKeys)[0] : undefined;
        const kodiManifest = (cur.kodiprop['inputstream.adaptive.manifest_type'] || '').toLowerCase();
        const manifestType =
          kodiManifest === 'mpd' || kodiManifest === 'dash' || /\.mpd(\?|#|$)/i.test(cleanUrl)
            ? 'mpd'
            : /\.(mp4|mkv|webm|mov)(\?|#|$)/i.test(cleanUrl)
              ? 'direct'
              : 'hls';

        let targetHost = '';
        try {
          targetHost = new URL(cleanUrl).hostname;
        } catch {
          targetHost = '';
        }

        const isHD = /\b(HD|FHD|4K)\b/i.test(cur.name);

        channels.push({
          id: cur.id,
          channelNo: cur.parsedChno > 0 ? cur.parsedChno : channels.length + 1,
          channelNumber: cur.parsedChno > 0 ? cur.parsedChno : 0,
          name: cur.name,
          logo: cur.logo,
          language,
          genre: cur.group || 'Entertainment',
          rawGroup: cur.group,
          isHD,
          priority: isHD ? 60 : 30,
          manifestType,
          licenseType: clearKeys ? 'clearkey' : rawLt,
          clearKeys,
          ...(primary ? { drm: { type: 'clearkey', keyId: primary[0], key: primary[1] } } : {}),
          cookie: cur.cookie,
          userAgent: cur.userAgent,
          referrer: cur.referrer,
          ...(Object.keys(cur.headers).length > 0 ? { headers: cur.headers } : {}),
          streamUrl: cleanUrl,
          innerUrl: cleanUrl,
          proxyBase: '',
          targetHost,
          isGlobalPlayable: manifestType === 'hls',
        });
      }
      cur = null;
    }
  }

  // Preserve exact M3U tvg-chno; assign unique 1-based master index fallback otherwise
  const usedNumbers = new Set<number>();
  for (const ch of channels) {
    if (ch.channelNumber > 0) usedNumbers.add(ch.channelNumber);
  }
  for (let i = 0; i < channels.length; i++) {
    const ch = channels[i];
    if (ch.channelNumber > 0) {
      ch.channelNo = ch.channelNumber;
    } else {
      let candidate = i + 1;
      while (usedNumbers.has(candidate)) candidate++;
      usedNumbers.add(candidate);
      ch.channelNumber = candidate;
      ch.channelNo = candidate;
    }
  }

  // Calculate Language & Genre Counters for Frontend UI Tabs
  const byLanguage: Record<string, number> = {};
  const byGenre: Record<string, number> = {};
  for (const ch of channels) {
    byLanguage[ch.language] = (byLanguage[ch.language] || 0) + 1;
    byGenre[ch.genre] = (byGenre[ch.genre] || 0) + 1;
  }

  return {
    activeSourceId: sourceId,
    sources: [],
    fetchedAt: Date.now(),
    total: channels.length,
    tokenExpiry: globalTokenExpiry,
    byLanguage,
    byGenre,
    channels,
  };
}
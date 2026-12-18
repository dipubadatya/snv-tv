import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import {
  DEFAULT_SOURCE_ID,
  PLAYLIST_SOURCES,
  mergeParsedPlaylists,
  parseClearKeys,
  parseM3URaw,
} from './m3uParser.js';
import { epgService } from './epgService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '..', 'dist');

const app = express();
// Skip gzip on binary media segments in /api/stream & /api/stream-proxy for lowest latency & zero CPU overhead
app.use(
  compression({
    filter: (req, res) => {
      if (req.path === '/api/stream' || req.path === '/api/stream-proxy') return false;
      return compression.filter(req, res);
    },
  })
);
app.use(express.json({ limit: '8mb' }));

// Allow embedding inside preview iframes and cross-origin API access
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range, Authorization');
  res.setHeader(
    'Access-Control-Expose-Headers',
    'Content-Length, Content-Range, Accept-Ranges, Content-Type, X-Stream-Strategy, X-Final-Url'
  );
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// In-memory M3U caches + fast channel lookup map for stream relay headers (server-side sources only)
const singlePlaylistCache = new Map(); // sourceId -> { fetchedAt, parsed }
const mergedPlaylistCache = new Map(); // sourceMode -> { fetchedAt, data }
const inFlightSourceFetches = new Map(); // sourceId -> Promise
const sourceHealthMap = new Map(); // sourceId -> { ok, count, error, lastCheckedAt }
const channelLookup = new Map(); // channelId -> Channel
const sessionCookies = new Map(); // channelId -> merged cookie string
let activeSourceMode = DEFAULT_SOURCE_ID;
let lastAutoTokenRefreshAt = 0;
let inFlightTokenRefresh = null;
const PLAYLIST_TTL_MS = 5 * 60 * 1000;
const PLAYLIST_STALE_REVALIDATE_MS = 2 * 60 * 1000;

const SOURCE_BY_ID = new Map(PLAYLIST_SOURCES.map((s) => [s.id, s]));

function resolveSourceMode(rawSource) {
  const s = String(rawSource || '').trim().toLowerCase();
  if (s === 'all') return 'all';
  if (SOURCE_BY_ID.has(s)) return s;
  return DEFAULT_SOURCE_ID;
}

function getSourcesForMode(mode) {
  if (mode === 'all') return PLAYLIST_SOURCES;
  const match = SOURCE_BY_ID.get(mode);
  return match ? [match] : [PLAYLIST_SOURCES[0]];
}

function buildPublicSourcesSummary() {
  return PLAYLIST_SOURCES.map((src) => {
    const health = sourceHealthMap.get(src.id);
    const cached = singlePlaylistCache.get(src.id);
    return {
      id: src.id,
      label: src.label,
      name: src.name,
      subtitle: src.subtitle,
      ok: health ? health.ok : Boolean(cached),
      count: health ? health.count : cached?.parsed?.channels?.length || 0,
      error: health?.error,
      lastCheckedAt: health?.lastCheckedAt || cached?.fetchedAt || 0,
    };
  });
}

function indexChannels(payload, mode = DEFAULT_SOURCE_ID) {
  activeSourceMode = mode;
  channelLookup.clear();
  for (const ch of payload.channels || []) {
    channelLookup.set(String(ch.id), ch);
  }
}

function mergeCookies(baseCookie, setCookieHeaders) {
  const jar = new Map();
  const addPair = (raw) => {
    if (!raw) return;
    for (const part of raw.split(';')) {
      const trimmed = part.trim();
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        const k = trimmed.slice(0, eq).trim();
        const v = trimmed.slice(eq + 1).trim();
        if (!/^(path|domain|expires|max-age|secure|httponly|samesite)$/i.test(k)) {
          jar.set(k, v);
        }
      }
    }
  };
  addPair(baseCookie);
  for (const sc of setCookieHeaders || []) {
    const firstPart = String(sc).split(';')[0];
    addPair(firstPart);
  }
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

function escapeXmlAttr(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getDirUrl(fullUrl) {
  try {
    const u = new URL(fullUrl);
    u.search = '';
    u.hash = '';
    const idx = u.pathname.lastIndexOf('/');
    u.pathname = idx >= 0 ? u.pathname.slice(0, idx + 1) : '/';
    return u.toString();
  } catch {
    return '';
  }
}

function resolveHlsPlaylistUrls(m3u8Text, baseUrl) {
  return m3u8Text
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        // Rewrite URI="..." attributes inside #EXT-X-KEY / #EXT-X-MEDIA / #EXT-X-MAP
        return line.replace(/URI="([^"]+)"/g, (full, inner) => {
          if (/^(https?:|data:|blob:)/i.test(inner)) return full;
          try {
            return `URI="${new URL(inner, baseUrl).toString()}"`;
          } catch {
            return full;
          }
        });
      }
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      try {
        return new URL(trimmed, baseUrl).toString();
      } catch {
        return trimmed;
      }
    })
    .join('\n');
}

async function fetchTextWithCorsFallback(targetUrl, timeoutMs = 20000) {
  let lastErr = null;
  const maxAttempts = 2;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36',
          Accept: '*/*',
        },
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!response.ok) {
        lastErr = new Error(`HTTP ${response.status}`);
        if (response.status >= 400 && response.status < 500) break;
        continue;
      }
      const text = await response.text();
      if (!text || !text.trim()) {
        lastErr = new Error('Empty response');
        continue;
      }
      return { text, finalUrl: response.url || targetUrl };
    } catch (err) {
      clearTimeout(timer);
      lastErr = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastErr || new Error('Failed to fetch playlist from upstream endpoint');
}

function buildM3UFromEntries(entries) {
  const lines = ['#EXTM3U'];
  entries.forEach((entry, idx) => {
    const streamUrl = String(entry.url || '').trim();
    if (!streamUrl) return;
    const id = String(entry.id || idx + 1).replace(/"/g, '');
    const name = String(entry.name || `Channel ${idx + 1}`).replace(/[\r\n,]+/g, ' ').trim();
    const logo = String(entry.logo || '').replace(/"/g, '');
    const group = String(entry.group || 'Entertainment').replace(/"/g, '');
    lines.push(`#EXTINF:-1 tvg-id="${id}" tvg-name="${name}" tvg-logo="${logo}" group-title="${group}",${name}`);
    if (entry.licenseKey) {
      lines.push(`#KODIPROP:inputstream.adaptive.license_type=${entry.licenseType || 'clearkey'}`);
      lines.push(`#KODIPROP:inputstream.adaptive.license_key=${entry.licenseKey}`);
    }
    if (entry.userAgent) lines.push(`#EXTVLCOPT:http-user-agent=${entry.userAgent}`);
    if (entry.referrer) lines.push(`#EXTVLCOPT:http-referrer=${entry.referrer}`);
    lines.push(streamUrl);
  });
  return lines.length > 1 ? lines.join('\n') : '';
}

async function normalizeToM3UText(rawText, sourceUrl, depth = 0) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return '';
  if (trimmed.includes('#EXTM3U') || trimmed.includes('#EXTINF')) {
    return trimmed;
  }

  // Safely handle JSON payloads (channel lists or embedded playlist URLs)
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsedJson = JSON.parse(trimmed);
      const list = Array.isArray(parsedJson)
        ? parsedJson
        : Array.isArray(parsedJson?.channels)
          ? parsedJson.channels
          : Array.isArray(parsedJson?.data)
            ? parsedJson.data
            : Array.isArray(parsedJson?.streams)
              ? parsedJson.streams
              : null;

      if (list && list.length > 0) {
        const entries = [];
        for (const item of list) {
          if (!item || typeof item !== 'object') continue;
          const u = item.url || item.streamUrl || item.stream_url || item.m3u8 || item.link || item.src;
          if (typeof u === 'string' && /^https?:\/\//i.test(u.trim())) {
            entries.push({
              id: item.id || item.tvg_id || item.channelNo,
              name: item.name || item.title || item.channel_name,
              logo: item.logo || item.tvg_logo || item.img,
              group: item.group || item.genre || item.category || 'Entertainment',
              licenseType: item.licenseType || (item.clearKeys || item.drm ? 'clearkey' : ''),
              licenseKey:
                item.licenseKey ||
                (item.drm?.keyId && item.drm?.key ? `${item.drm.keyId}:${item.drm.key}` : ''),
              userAgent: item.userAgent || item['user-agent'],
              referrer: item.referrer || item.referer,
              url: u.trim(),
            });
          }
        }
        const built = buildM3UFromEntries(entries);
        if (built) return built;
      }

      // Single playlist redirect JSON (e.g. { m3u: "https://..." } or { url: "...m3u" })
      if (depth === 0) {
        const embeddedPlaylist = JSON.stringify(parsedJson).match(/https?:\/\/[^\s"'<>\\]+\.m3u8?(?:\?[^\s"'<>\\]*)?/i);
        if (embeddedPlaylist?.[0]) {
          const inner = await fetchTextWithCorsFallback(embeddedPlaylist[0], 15000);
          return normalizeToM3UText(inner.text, embeddedPlaylist[0], 1);
        }
      }
    } catch {
      // fall through to HTML / regex link extraction
    }
  }

  // Safely extract embedded .m3u / .m3u8 / .mpd URLs if endpoint returned HTML wrapper
  const urlMatches = Array.from(
    new Set(
      (trimmed.match(/https?:\/\/[^\s"'<>\\()]+?\.(?:m3u8?|mpd)(?:\?[^\s"'<>\\()]*)?/gi) || []).map((u) =>
        u.replace(/&amp;/g, '&')
      )
    )
  );

  if (urlMatches.length > 0) {
    // Follow an embedded .m3u playlist link once if found
    const m3uLink = urlMatches.find((u) => /\.m3u(\?|$)/i.test(u) && u !== sourceUrl);
    if (m3uLink && depth === 0) {
      try {
        const inner = await fetchTextWithCorsFallback(m3uLink, 15000);
        const normalized = await normalizeToM3UText(inner.text, m3uLink, 1);
        if (normalized) return normalized;
      } catch {
        // fallback to converting extracted stream URLs below
      }
    }

    const syntheticEntries = urlMatches.map((u, idx) => {
      let label = `Stream ${idx + 1}`;
      try {
        const parsed = new URL(u);
        const seg = parsed.pathname.split('/').filter(Boolean).pop() || '';
        const base = seg.replace(/\.(m3u8?|mpd)$/i, '').replace(/[_-]+/g, ' ').trim();
        if (base && !/^(index|playlist|master|live|chunklist)$/i.test(base)) {
          label = base;
        }
      } catch {
        // keep default label
      }
      return { id: String(idx + 1), name: label, group: 'Entertainment', url: u };
    });
    return buildM3UFromEntries(syntheticEntries);
  }

  return '';
}

async function fetchSingleSourceRaw(source, force = false) {
  const cached = singlePlaylistCache.get(source.id);
  const ageMs = cached ? Date.now() - cached.fetchedAt : Infinity;
  const isTokenExpiring =
    cached?.parsed?.tokenExpiry && cached.parsed.tokenExpiry <= Date.now() + 3 * 60 * 1000;

  if (!force && !isTokenExpiring && cached && ageMs < PLAYLIST_TTL_MS) {
    // Stale-while-revalidate: serve instantly from memory and refresh silently in background if >2m old
    if (ageMs >= PLAYLIST_STALE_REVALIDATE_MS && !inFlightSourceFetches.has(source.id)) {
      fetchSingleSourceRaw(source, true).catch(() => { });
    }
    return cached.parsed;
  }

  // Deduplicate concurrent fetches for the same source (prevents boot warmup + initial request doubling work)
  if (inFlightSourceFetches.has(source.id)) {
    return inFlightSourceFetches.get(source.id);
  }

  const runFetch = (async () => {
    if (!source?.url) {
      throw new Error(`Playlist URL for ${source?.name || source?.id || 'source'} is missing in .env`);
    }
    console.log(`[M3U] Fetching source "${source.id}" (${source.name})...`);
    try {
      const { text } = await fetchTextWithCorsFallback(source.url, 20000);
      const normalizedText = await normalizeToM3UText(text, source.url, 0);
      if (!normalizedText || (!normalizedText.includes('#EXTM3U') && !normalizedText.includes('#EXTINF'))) {
        throw new Error(`${source.name} returned invalid playlist data`);
      }

      const parsed = parseM3URaw(normalizedText);
      if (parsed.channels.length === 0) {
        throw new Error(`${source.name} returned 0 matching Indian channels`);
      }
      singlePlaylistCache.set(source.id, { fetchedAt: Date.now(), parsed });
      sourceHealthMap.set(source.id, {
        ok: true,
        count: parsed.channels.length,
        lastCheckedAt: Date.now(),
      });
      // Invalidate merged caches containing this source so next read picks up fresh data
      mergedPlaylistCache.delete(source.id);
      mergedPlaylistCache.delete('all');
      console.log(`[M3U] Parsed ${parsed.channels.length} channels from ${source.id} (${source.name})`);
      return parsed;
    } catch (err) {
      const errMsg = err?.message || 'Failed to fetch playlist';
      // Graceful stale cache fallback if source was previously valid and just had a transient error
      if (cached && cached.parsed?.channels?.length > 0) {
        console.warn(`[M3U] Refresh failed for ${source.id} (${errMsg}); serving cached snapshot`);
        sourceHealthMap.set(source.id, {
          ok: true,
          count: cached.parsed.channels.length,
          error: `Using cached snapshot (${errMsg})`,
          lastCheckedAt: Date.now(),
        });
        return cached.parsed;
      }
      sourceHealthMap.set(source.id, {
        ok: false,
        count: 0,
        error: errMsg,
        lastCheckedAt: Date.now(),
      });
      throw err;
    }
  })().finally(() => {
    inFlightSourceFetches.delete(source.id);
  });

  inFlightSourceFetches.set(source.id, runFetch);
  return runFetch;
}

async function fetchAndParseSourceMode(requestedMode = DEFAULT_SOURCE_ID, force = false, autoFallback = false, activateIndex = true) {
  const mode = resolveSourceMode(requestedMode);
  const cached = mergedPlaylistCache.get(mode);
  const ageMs = cached ? Date.now() - cached.fetchedAt : Infinity;
  const isTokenExpiring =
    cached?.data?.tokenExpiry && cached.data.tokenExpiry <= Date.now() + 3 * 60 * 1000;

  if (!force && !isTokenExpiring && cached && ageMs < PLAYLIST_TTL_MS) {
    const data = { ...cached.data, sources: buildPublicSourcesSummary() };
    if (activateIndex) indexChannels(data, mode);
    // Background revalidate if >2m old so website open is instant AND stays fresh
    if (ageMs >= PLAYLIST_STALE_REVALIDATE_MS) {
      fetchAndParseSourceMode(mode, true, false, false).catch(() => { });
    }
    return data;
  }

  const targetSources = getSourcesForMode(mode);
  const settled = await Promise.allSettled(
    targetSources.map((src) => fetchSingleSourceRaw(src, force))
  );

  const succeededParsed = [];
  settled.forEach((res) => {
    if (res.status === 'fulfilled') {
      succeededParsed.push(res.value);
    }
  });

  if (succeededParsed.length === 0) {
    // If autoFallback is enabled (e.g. on initial page open), automatically fall back to the first working server source
    if (autoFallback && mode !== 'all') {
      for (const candidate of PLAYLIST_SOURCES) {
        if (candidate.id === mode) continue;
        try {
          const fallbackParsed = await fetchSingleSourceRaw(candidate, force);
          const mergedFallback = mergeParsedPlaylists([fallbackParsed]);
          const payload = {
            activeSourceId: candidate.id,
            fallbackFrom: mode,
            sources: buildPublicSourcesSummary(),
            fetchedAt: Date.now(),
            ...mergedFallback,
          };
          mergedPlaylistCache.set(candidate.id, { fetchedAt: Date.now(), data: payload });
          sessionCookies.clear();
          indexChannels(payload, candidate.id);
          return payload;
        } catch {
          // try next server
        }
      }
    }
    const firstErr =
      sourceHealthMap.get(targetSources[0]?.id)?.error ||
      `${targetSources[0]?.name || 'Playlist'} is currently unavailable`;
    throw new Error(firstErr);
  }

  const merged = mergeParsedPlaylists(succeededParsed);
  const payload = {
    activeSourceId: mode,
    fallbackFrom: null,
    sources: buildPublicSourcesSummary(),
    fetchedAt: Date.now(),
    ...merged,
  };

  mergedPlaylistCache.set(mode, { fetchedAt: Date.now(), data: payload });
  if (activateIndex) {
    sessionCookies.clear();
    indexChannels(payload, mode);
  }
  console.log(
    `[M3U] Active source "${mode}": ${payload.total} channels (${succeededParsed.length}/${targetSources.length} feeds)`
  );
  return payload;
}

// --- API ROUTES ---

const VIEWER_TTL_MS = 90 * 1000;
const activeViewers = new Map(); // uid -> lastSeenMs

function pruneStaleViewers(now = Date.now()) {
  for (const [uid, lastSeen] of activeViewers.entries()) {
    if (now - lastSeen > VIEWER_TTL_MS) {
      activeViewers.delete(uid);
    }
  }
}

async function trackViewerInSharedRedis(uid, isLeave, now) {
  const restUrl = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  ).trim().replace(/\/+$/, '');
  const restToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();
  if (!restUrl || !restToken) return null;

  const key = 'snv:live_viewers';
  const cutoff = String(now - VIEWER_TTL_MS);
  const commands = [
    isLeave ? ['ZREM', key, uid] : ['ZADD', key, String(now), uid],
    ['ZREMRANGEBYSCORE', key, '-inf', cutoff],
    ['ZCARD', key],
    ['EXPIRE', key, '300'],
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${restUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${restToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const count = Number(data?.[2]?.result);
    return Number.isFinite(count) ? Math.max(isLeave ? 0 : 1, count) : null;
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function handleLivePing(req, res) {
  const now = Date.now();
  const rawUid = String(req.query.uid || req.body?.uid || '').trim().slice(0, 80);
  const uid = rawUid || `anon_${req.ip || 'client'}`;
  const isLeave =
    req.query.leave === '1' ||
    req.query.leave === 'true' ||
    req.body?.leave === '1' ||
    req.body?.leave === true;

  pruneStaleViewers(now);
  if (isLeave) {
    activeViewers.delete(uid);
  } else {
    activeViewers.set(uid, now);
  }

  const sharedCount = await trackViewerInSharedRedis(uid, isLeave, now);
  const online = sharedCount !== null ? sharedCount : Math.max(isLeave ? 0 : 1, activeViewers.size);

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json({ ok: true, online });
}

app.get('/api/ping', handleLivePing);
app.post('/api/ping', handleLivePing);

const ACCESS_COOKIE_NAME = 'snv_access';
const ACCESS_COOKIE_MAX_AGE_SEC = 30 * 24 * 60 * 60;
const FREE_SOURCE_IDS = new Set(['f1', 'f2', 'freetv']);

function readServerEnv(val) {
  return typeof val === 'string' ? val.trim().replace(/^['"]|['"]$/g, '') : '';
}

function getConfiguredAccessCode() {
  return (
    readServerEnv(process.env.ACCESS_CODE) ||
    readServerEnv(process.env.VITE_ACCESS_CODE)
  );
}

function getAccessSigningKey() {
  const seed =
    readServerEnv(process.env.ACCESS_TOKEN_SECRET) ||
    getConfiguredAccessCode() ||
    'snv-default-signing-key';
  return crypto.createHash('sha256').update(`snv_access_v1:${seed}`).digest();
}

function timingSafeMatch(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function parseCookies(header) {
  const cookies = {};
  if (!header || typeof header !== 'string') return cookies;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

function createAccessCookieToken() {
  const exp = String(Date.now() + ACCESS_COOKIE_MAX_AGE_SEC * 1000);
  const sig = crypto
    .createHmac('sha256', getAccessSigningKey())
    .update(exp)
    .digest('hex');
  return `${exp}.${sig}`;
}

function verifyAccessCookieToken(token) {
  if (!token || typeof token !== 'string') return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!/^\d+$/.test(exp) || !/^[0-9a-f]{64}$/i.test(sig)) return false;
  if (Number(exp) <= Date.now()) return false;

  const expectedSig = crypto
    .createHmac('sha256', getAccessSigningKey())
    .update(exp)
    .digest('hex');
  return timingSafeMatch(sig.toLowerCase(), expectedSig.toLowerCase());
}

function isRequestAccessUnlocked(req) {
  const cookies = parseCookies(req.headers.cookie);
  return verifyAccessCookieToken(cookies[ACCESS_COOKIE_NAME]);
}

function setAccessCookie(req, res, unlocked) {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  const secure = req.secure || proto === 'https';
  const attrs = [
    `${ACCESS_COOKIE_NAME}=${unlocked ? encodeURIComponent(createAccessCookieToken()) : ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${unlocked ? ACCESS_COOKIE_MAX_AGE_SEC : 0}`,
  ];
  if (secure) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

app.get('/api/access/status', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.json({ unlocked: isRequestAccessUnlocked(req) });
});

app.post('/api/access/unlock', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  const expected = getConfiguredAccessCode();
  const submitted = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

  if (!expected || !submitted || !timingSafeMatch(submitted, expected)) {
    setAccessCookie(req, res, false);
    return res.status(401).json({
      ok: false,
      unlocked: false,
      error: 'Incorrect access code',
    });
  }

  setAccessCookie(req, res, true);
  return res.json({ ok: true, unlocked: true });
});

app.post('/api/access/lock', (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  setAccessCookie(req, res, false);
  return res.json({ ok: true, unlocked: false });
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    epg: epgService.getStatus(),
    channelsIndexed: channelLookup.size,
    activeSourceId: activeSourceMode,
    sources: buildPublicSourcesSummary(),
    timestamp: Date.now(),
  });
});

app.get('/api/sources', (req, res) => {
  res.json({
    activeSourceId: activeSourceMode,
    sources: buildPublicSourcesSummary(),
  });
});

app.get('/api/playlist', async (req, res) => {
  try {
    const unlocked = isRequestAccessUnlocked(req);
    const requestedSource = req.query.source
      ? String(req.query.source)
      : unlocked
        ? DEFAULT_SOURCE_ID
        : 'f1';
    const resolvedMode = resolveSourceMode(requestedSource);

    if (!unlocked && !FREE_SOURCE_IDS.has(resolvedMode)) {
      return res.status(403).json({
        error: 'Access code required',
        code: 'LOCKED',
        accessUnlocked: false,
        sources: buildPublicSourcesSummary(),
      });
    }

    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const autoFallback =
      unlocked && (req.query.autoFallback === '1' || req.query.autoFallback === 'true');
    const data = await fetchAndParseSourceMode(resolvedMode, refresh, autoFallback);
    res.json({
      ...data,
      accessUnlocked: unlocked,
    });
  } catch (err) {
    console.error('[API /playlist] Error:', err.message);
    res.status(502).json({
      error: err.message || 'Failed to load M3U playlist',
      sources: buildPublicSourcesSummary(),
    });
  }
});

const DEFAULT_STREAM_UA = 'PlayTV/7.1.5 (Linux;Android 8.1.0) ExoPlayerLib/2.11.7';
const LEGACY_STREAM_UA = 'plaYtv/7.0.8 (Linux; Android 10)';
const DEFAULT_STREAM_REFERER = 'https://www.jiotv.com/';

/**
 * Stream Proxy Handler (/api/stream-proxy and /api/stream)
 * Forwards upstream requests with spoofed JioTV User-Agent & Referer (plus channel cookies if any),
 * exposes X-Final-Url on redirected manifests for zero-delay playlist refreshes,
 * converts HTTP upstream calls into secure proxy responses with open CORS headers,
 * and pipes media chunks / rewrites MPD & HLS manifests directly.
 */
async function handleStreamProxy(req, res) {
  const targetUrl = String(req.query.url || '').trim();
  const chId = String(req.query.ch || '').trim();
  const reqSrc = req.query.src ? resolveSourceMode(String(req.query.src)) : '';

  res.setHeader('Access-Control-Allow-Origin', '*');

  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return res.status(400).json({ error: 'Missing or invalid url query param' });
  }

  // Ensure channel index is loaded if stream requested right after boot / serverless cold start
  const lookupSource = reqSrc && reqSrc !== 'all' ? reqSrc : activeSourceMode;
  if (channelLookup.size === 0 || (reqSrc && !singlePlaylistCache.has(reqSrc))) {
    try {
      await fetchAndParseSourceMode(lookupSource, false, true, true);
    } catch {
      // continue even if warmup failed
    }
  }
  if (process.env.VERCEL && chId && !channelLookup.has(chId) && !mergedPlaylistCache.has('all')) {
    try {
      await fetchAndParseSourceMode('all', false, true);
    } catch {
      // continue even if all-source lookup failed
    }
  }

  // Abort upstream fetch immediately if viewer switches channels or disconnects
  let clientClosed = false;
  const activeControllers = new Set();
  req.on('close', () => {
    clientClosed = true;
    for (const ctrl of activeControllers) {
      try {
        ctrl.abort();
      } catch {
        // ignore
      }
    }
  });

  const getChannelAuth = () => {
    let ch = chId ? channelLookup.get(chId) : undefined;
    if (reqSrc && chId) {
      const srcChannels = singlePlaylistCache.get(reqSrc)?.parsed?.channels;
      const srcMatch = srcChannels?.find((c) => String(c.id) === chId);
      if (srcMatch) ch = srcMatch;
    }
    const ua = ch?.userAgent || DEFAULT_STREAM_UA;
    const cookie = (chId && sessionCookies.get(chId)) || ch?.cookie || '';
    const proxyBase = ch?.proxyBase || '';
    const referrer = ch?.referrer || DEFAULT_STREAM_REFERER;
    const extraHeaders = ch?.headers || {};
    return { ch, ua, cookie, proxyBase, referrer, extraHeaders };
  };

  const fetchUpstream = async (fetchUrl, ua, cookie, referrer, extraHeaders = {}) => {
    if (clientClosed) throw new Error('Client disconnected');
    const headers = {
      ...extraHeaders,
      'User-Agent': ua || DEFAULT_STREAM_UA,
      Referer: referrer || DEFAULT_STREAM_REFERER,
      Accept: '*/*',
      'Accept-Language': 'en-IN,en;q=0.9',
    };
    if (cookie) headers.Cookie = cookie;
    if (req.headers.range) headers.Range = String(req.headers.range);

    const controller = new AbortController();
    activeControllers.add(controller);
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const upstreamRes = await fetch(fetchUrl, {
        method: 'GET',
        headers,
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timer);
      activeControllers.delete(controller);
      return upstreamRes;
    } catch (err) {
      clearTimeout(timer);
      activeControllers.delete(controller);
      throw err;
    }
  };

  const tryStrategies = async () => {
    const { ua, cookie, proxyBase, referrer, extraHeaders } = getChannelAuth();

    // Strategy 1: Direct upstream fetch with spoofed UA + Referer + Cookie + Custom Headers
    let response = null;
    let strategy = 'direct';
    try {
      response = await fetchUpstream(targetUrl, ua, cookie, referrer, extraHeaders);
    } catch {
      response = null;
    }

    if (clientClosed) return { response: null, strategy, cookie };

    // Strategy 1b: If channel got 403/401, retry with standard JioTV / legacy spoofed headers
    if (response && (response.status === 403 || response.status === 401)) {
      const fallbackUAs = [DEFAULT_STREAM_UA, LEGACY_STREAM_UA].filter(
        (cand, idx, arr) => cand && cand !== ua && arr.indexOf(cand) === idx
      );
      for (const fallbackUa of fallbackUAs) {
        try {
          const spoofRes = await fetchUpstream(
            targetUrl,
            fallbackUa,
            cookie,
            DEFAULT_STREAM_REFERER,
            extraHeaders
          );
          if (spoofRes.ok) {
            response = spoofRes;
            strategy = 'spoofed-jiotv';
            break;
          }
        } catch {
          // continue fallback UAs
        }
      }
    }

    if (clientClosed) return { response: null, strategy, cookie };

    // Strategy 2: If direct failed, try through the M3U worker proxy WITH Cookie + UA
    if ((!response || !response.ok) && proxyBase && !targetUrl.startsWith(proxyBase)) {
      const proxiedUrl = `${proxyBase}${encodeURIComponent(targetUrl)}`;
      try {
        const proxyRes = await fetchUpstream(proxiedUrl, ua, cookie, referrer, extraHeaders);
        if (proxyRes.ok || !response) {
          response = proxyRes;
          strategy = 'worker-proxy';
        }
      } catch {
        // keep Strategy 1 response
      }
    }

    if (clientClosed) return { response: null, strategy, cookie };

    // Strategy 3: If JioTV CDN returned 403/401 and cookie exists, also try appending __hdnea__ query param
    if (
      response &&
      (response.status === 403 || response.status === 401) &&
      cookie &&
      targetUrl.includes('cdn.jio.com') &&
      !targetUrl.includes('__hdnea__=')
    ) {
      const withToken = `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}${cookie}`;
      try {
        const qRes = await fetchUpstream(withToken, ua, cookie, referrer, extraHeaders);
        if (qRes.ok) {
          response = qRes;
          strategy = 'direct-query-token';
        }
      } catch {
        // ignore
      }
    }

    return { response, strategy, cookie };
  };

  try {
    let { response, strategy, cookie } = await tryStrategies();
    if (clientClosed) return res.end();

    // Auto-refresh expired M3U tokens ONCE (deduplicated across parallel requests, 20s cooldown)
    const currentChannel = chId ? channelLookup.get(chId) : undefined;
    if (
      currentChannel?.cookie &&
      response &&
      (response.status === 403 || response.status === 401)
    ) {
      if (inFlightTokenRefresh) {
        await inFlightTokenRefresh.catch(() => { });
        ({ response, strategy, cookie } = await tryStrategies());
      } else if (Date.now() - lastAutoTokenRefreshAt > 20_000) {
        lastAutoTokenRefreshAt = Date.now();
        console.log(`[Stream Proxy] HTTP ${response.status} on CH ${chId} — auto-refreshing M3U tokens...`);
        inFlightTokenRefresh = fetchAndParseSourceMode(activeSourceMode, true, false).finally(() => {
          inFlightTokenRefresh = null;
        });
        try {
          await inFlightTokenRefresh;
          ({ response, strategy, cookie } = await tryStrategies());
        } catch (refreshErr) {
          console.warn('[Stream Proxy] Auto token refresh failed:', refreshErr.message);
        }
      }
    }

    if (clientClosed) return res.end();

    if (!response) {
      return res.status(502).json({ error: 'Upstream stream host unreachable' });
    }

    const setCookies =
      typeof response.headers.getSetCookie === 'function'
        ? response.headers.getSetCookie()
        : response.headers.get('set-cookie')
          ? [response.headers.get('set-cookie')]
          : [];
    if (chId && setCookies.length > 0) {
      sessionCookies.set(chId, mergeCookies(cookie, setCookies));
    }

    res.setHeader('X-Stream-Strategy', strategy);

    if (!response.ok) {
      console.warn(`[Stream Proxy] CH ${chId || '-'} (${strategy}) -> HTTP ${response.status} for ${targetUrl.slice(0, 90)}`);
      return res.status(response.status).end();
    }

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const finalUrl = strategy === 'worker-proxy' ? targetUrl : response.url || targetUrl;
    const isMpd =
      /dash\+xml|xml/i.test(contentType) ||
      /\.mpd(\?|#|$)/i.test(targetUrl) ||
      /\.mpd(\?|#|$)/i.test(finalUrl);
    const looksLikeSegment = /\.(ts|m4s|mp4|m4a|aac|mp3|vtt|key)(\?|#|$)/i.test(targetUrl);
    const isM3u8 =
      !isMpd &&
      (/mpegurl/i.test(contentType) ||
        /\.m3u8(\?|#|$)/i.test(targetUrl) ||
        /\.m3u8(\?|#|$)/i.test(finalUrl) ||
        (/text\/plain/i.test(contentType) && currentChannel?.manifestType === 'hls' && !looksLikeSegment));

    if (isMpd) {
      let xml = await response.text();
      const finalDir = getDirUrl(finalUrl) || getDirUrl(targetUrl);
      if (finalDir) {
        if (!/<BaseURL[\s>]/i.test(xml)) {
          xml = xml.replace(/(<MPD\b[^>]*>)/i, `$1\n  <BaseURL>${escapeXmlAttr(finalDir)}</BaseURL>`);
        } else {
          xml = xml.replace(/<BaseURL([^>]*)>([^<]+)<\/BaseURL>/gi, (full, attrs, inner) => {
            const trimmed = inner.trim();
            if (/^https?:\/\//i.test(trimmed)) return full;
            try {
              const abs = new URL(trimmed, finalDir).toString();
              return `<BaseURL${attrs}>${escapeXmlAttr(abs)}</BaseURL>`;
            } catch {
              return full;
            }
          });
        }
      }
      res.status(200);
      res.setHeader('X-Final-Url', finalUrl);
      res.setHeader('Content-Type', 'application/dash+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.send(xml);
    }

    if (isM3u8) {
      const rawM3u8 = await response.text();
      const rewritten = resolveHlsPlaylistUrls(rawM3u8, finalUrl);
      res.status(200);
      res.setHeader('X-Final-Url', finalUrl);
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.send(rewritten);
    }

    // Stream binary video/audio segments (.m4s, .ts, .mp4, etc.) directly with open CORS
    res.status(response.status);
    res.setHeader('Content-Type', contentType);
    const contentLength = response.headers.get('content-length');
    const contentRange = response.headers.get('content-range');
    const acceptRanges = response.headers.get('accept-ranges');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (contentRange) res.setHeader('Content-Range', contentRange);
    if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Cache-Control', 'no-cache');

    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body);
      nodeStream.on('error', () => {
        if (!res.headersSent) res.status(502).end();
        else res.end();
      });
      return nodeStream.pipe(res);
    }
    return res.end();
  } catch (err) {
    if (clientClosed) return res.end();
    console.error('[Stream Proxy] Error:', err.message);
    if (!res.headersSent) {
      return res.status(502).json({ error: err.message || 'Stream proxy failed' });
    }
    return res.end();
  }
}

app.get('/api/clearkey', async (req, res) => {
  const targetUrl = String(req.query.url || '').trim();
  const chId = String(req.query.ch || '').trim();
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return res.status(400).json({ error: 'Missing or invalid url query param' });
  }
  const ch = chId ? channelLookup.get(chId) : undefined;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const upstream = await fetch(targetUrl, {
      headers: {
        'User-Agent': ch?.userAgent || DEFAULT_STREAM_UA,
        Referer: ch?.referrer || DEFAULT_STREAM_REFERER,
        Accept: 'application/json, text/plain, */*',
        ...(ch?.cookie ? { Cookie: ch.cookie } : {}),
      },
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: `ClearKey license HTTP ${upstream.status}` });
    }
    const body = await upstream.text();
    const clearKeys = parseClearKeys('clearkey', body);
    if (!clearKeys) {
      return res.status(422).json({ error: 'No valid ClearKey entries returned' });
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    return res.json({ ok: true, clearKeys });
  } catch (err) {
    clearTimeout(timer);
    return res.status(502).json({ error: err?.message || 'ClearKey license fetch failed' });
  }
});

app.get('/api/stream-proxy', handleStreamProxy);
app.get('/api/stream', handleStreamProxy);

app.get('/api/epg/status', async (req, res) => {
  await epgService.ensureLoaded();
  res.json(epgService.getStatus());
});

app.get('/api/epg/summary', async (req, res) => {
  await epgService.ensureLoaded();
  if (channelLookup.size === 0) {
    await fetchAndParseSourceMode(activeSourceMode, false, true).catch(() => { });
  }
  const nowMs = Date.now();
  const activeChannels = Array.from(channelLookup.values());
  res.json({
    generatedAt: nowMs,
    status: epgService.getStatus(),
    summary: epgService.getSummary(nowMs, activeChannels),
  });
});

app.get('/api/epg/channel/:id', async (req, res) => {
  await epgService.ensureLoaded();
  const ch = channelLookup.get(req.params.id);
  const nameHint = String(req.query.name || ch?.name || '');
  const schedule = epgService.getChannelSchedule(req.params.id, nameHint);
  res.json({
    channelId: req.params.id,
    count: schedule.length,
    schedule,
  });
});

app.post('/api/epg/guide', async (req, res) => {
  await epgService.ensureLoaded();
  const { channelIds = [], channels = [], startMs, endMs } = req.body || {};
  const now = Date.now();
  const s = typeof startMs === 'number' ? startMs : now - 2 * 3600 * 1000;
  const e = typeof endMs === 'number' ? endMs : now + 10 * 3600 * 1000;

  let items = [];
  if (Array.isArray(channels) && channels.length > 0) {
    items = channels.slice(0, 120).map((c) => ({
      id: String(c?.id || ''),
      name: String(c?.name || channelLookup.get(String(c?.id || ''))?.name || ''),
    }));
  } else if (Array.isArray(channelIds)) {
    items = channelIds.slice(0, 120).map((id) => ({
      id: String(id),
      name: channelLookup.get(String(id))?.name || '',
    }));
  }

  res.json({
    startMs: s,
    endMs: e,
    channels: epgService.getGuide(items, s, e),
  });
});

app.get('/api/epg/featured', async (req, res) => {
  try {
    await epgService.ensureLoaded();
    const unlocked = isRequestAccessUnlocked(req);
    const rawRequested = req.query.source ? String(req.query.source) : activeSourceMode;
    const resolvedMode = resolveSourceMode(rawRequested);
    const safeSource =
      unlocked || FREE_SOURCE_IDS.has(resolvedMode) ? resolvedMode : 'f1';
    const playlist = await fetchAndParseSourceMode(
      safeSource,
      false,
      unlocked,
      safeSource === activeSourceMode
    );
    const featured = epgService.getFeatured(playlist.channels, Date.now());
    res.json({
      generatedAt: Date.now(),
      ...featured,
    });
  } catch (err) {
    console.error('[API /epg/featured] Error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/epg/refresh', async (req, res) => {
  await epgService.ensureLoaded(true);
  res.json(epgService.getStatus());
});

// Serve built React app if dist exists locally (on Vercel, CDN serves dist/)
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1h' }));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.send('JioSTB+ Live API Server is running. Build frontend with `npm run build`.');
  });
}

if (!process.env.VERCEL) {
  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JioSTB+ Live server listening on http://0.0.0.0:${PORT}`);
    // Warm up default source + EPG immediately on boot, then stagger secondary sources sequentially to avoid worker throttling
    epgService.ensureLoaded(false).catch((e) => console.error('[Warmup EPG]', e.message));
    fetchAndParseSourceMode(DEFAULT_SOURCE_ID, false, true)
      .catch((e) => console.error('[Warmup M3U]', e.message))
      .finally(async () => {
        for (const src of PLAYLIST_SOURCES) {
          if (src.id !== DEFAULT_SOURCE_ID) {
            await fetchSingleSourceRaw(src, false).catch(() => { });
          }
        }
      });
  });
}

export default app;

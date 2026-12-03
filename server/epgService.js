import zlib from 'node:zlib';
import { XMLParser } from 'fast-xml-parser';

const EPG_SOURCES = [
  'https://sflex.fun/content-jiotvplus.media.jio/metadata/v2/livechannels/epg.xml.gz',
  'https://mitthu786.github.io/tvepg/epg.xml.gz',
  'https://mitthu786.github.io/tvepg/jiotv/epg.xml.gz',
];

// Parse XMLTV timestamp like "20261127053000 +0530" into epoch ms
export function parseXmltvTime(str) {
  if (!str || typeof str !== 'string') return 0;
  const m = str.trim().match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4})?$/);
  if (!m) return 0;
  const [, yr, mo, dy, hr, mi, sc, tz] = m;
  let offsetMin = 0;
  if (tz) {
    const sign = tz[0] === '-' ? -1 : 1;
    const tzH = parseInt(tz.slice(1, 3), 10);
    const tzM = parseInt(tz.slice(3, 5), 10);
    offsetMin = sign * (tzH * 60 + tzM);
  }
  const utcMs = Date.UTC(
    parseInt(yr, 10),
    parseInt(mo, 10) - 1,
    parseInt(dy, 10),
    parseInt(hr, 10),
    parseInt(mi, 10),
    parseInt(sc, 10)
  );
  return utcMs - offsetMin * 60 * 1000;
}

function extractText(val) {
  if (val == null) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object' && '#text' in val) return String(val['#text']).trim();
  if (Array.isArray(val) && val.length > 0) return extractText(val[0]);
  return '';
}

function extractIcon(val) {
  if (!val) return '';
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val)) return extractIcon(val[0]);
  if (typeof val === 'object' && '@_src' in val) return String(val['@_src']).trim();
  return '';
}

const CHANNEL_NAME_ALIASES = new Map([
  ['sonytv', 'set'],
  ['sonyentertainmenttelevision', 'set'],
  ['sethd', 'set'],
  ['sabtv', 'sonysab'],
  ['sab', 'sonysab'],
  ['aapkacolors', 'colors'],
  ['andtv', 'tv'],
  ['andpictures', 'pictures'],
  ['andxplor', 'xplor'],
  ['odishatv', 'otv'],
  ['ddodiya', 'ddodia'],
  ['ddoriya', 'ddodia'],
  ['news18odisha', 'news18odia'],
  ['tarangtv', 'tarang'],
  ['zeekalinganews', 'zeekalinga'],
  ['starutsav', 'starutsav'],
  ['utsavplus', 'starplus'],
  ['utsavgold', 'stargold'],
  ['utsavbharat', 'starbharat'],
  ['cartoonnetwork', 'cartoonnetwork'],
  ['cn', 'cartoonnetwork'],
  ['nick', 'nickelodeon'],
  ['nickindia', 'nickelodeon'],
  ['nickjr', 'nickelodeonjr'],
  ['disneytv', 'disneychannel'],
  ['disney', 'disneychannel'],
  ['hungamatv', 'hungama'],
  ['abpnewsindia', 'abpnews'],
  ['zeenewshindi', 'zeenews'],
  ['cnbctv18prime', 'cnbctv18'],
  ['mtvindia', 'mtv'],
  ['zoomindia', 'zoom'],
  ['prarthanalife', 'prarthana'],
  ['sidharth', 'sidharthtv'],
]);

export function normalizeEpgName(rawName) {
  let s = String(rawName || '').toLowerCase();
  // Strip Stalker prefixes like "ODIA | " or "HINDI | " and suffixes like "| IN", "| UK", "(1080p)", "(Alt)", "BK"
  s = s.replace(/^(?:odia|oditva|hindi|english)\s*\|\s*/i, '');
  s = s.replace(/\|\s*(?:in|ind|india|uk|usa|us|ca|canada|bk)\b/gi, '');
  s = s.replace(/\((?:\d+p|4k|uhd|fhd|hd|sd|alt|not 24\/7|geo-blocked)\)/gi, '');
  s = s.replace(/\b(?:4k|uhd|fhd|hd|sd|bk|usa|uk|canada|india|digital)\b/gi, '');
  // Normalize "&TV" / "&Pictures"
  s = s.replace(/^&\s*/, 'and');
  s = s.replace(/[^a-z0-9]+/g, '');
  return CHANNEL_NAME_ALIASES.get(s) || s;
}

function extractAllChannelNames(chObj) {
  const names = [];
  const raw = chObj?.['display-name'];
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  for (const item of list) {
    const txt = extractText(item);
    if (txt) names.push(txt);
  }
  return names;
}

class EpgService {
  constructor() {
    this.programmesByChannel = new Map();
    this.nameToChannelId = new Map();
    this.lastLoadedAt = 0;
    this.sourceUsed = '';
    this.totalProgrammes = 0;
    this.totalChannelsWithEpg = 0;
    this.loadingPromise = null;
    this.lastError = null;
  }

  async ensureLoaded(force = false) {
    const ageMs = Date.now() - this.lastLoadedAt;
    if (!force && this.lastLoadedAt > 0 && ageMs < 60 * 60 * 1000) {
      return;
    }
    if (this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = this._load().finally(() => {
      this.loadingPromise = null;
    });
    return this.loadingPromise;
  }

  async _load() {
    let lastErr = null;
    for (const url of EPG_SOURCES) {
      try {
        console.log(`[EPG] Fetching ${url} ...`);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 30000);
        const res = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (JioSTB+ Live EPG Engine)' },
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const arrBuf = await res.arrayBuffer();
        const buf = Buffer.from(arrBuf);
        const xmlStr = url.endsWith('.gz') ? zlib.gunzipSync(buf).toString('utf8') : buf.toString('utf8');

        const parser = new XMLParser({
          ignoreAttributes: false,
          attributeNamePrefix: '@_',
          parseTagValue: false,
          trimValues: true,
        });
        const parsed = parser.parse(xmlStr);
        const tv = parsed?.tv;
        if (!tv || !tv.programme) throw new Error('No <programme> tags in XMLTV');

        const progs = Array.isArray(tv.programme) ? tv.programme : [tv.programme];
        const map = new Map();
        let count = 0;

        for (const p of progs) {
          const chId = String(p['@_channel'] || '').trim();
          if (!chId) continue;
          const start = parseXmltvTime(p['@_start']);
          const stop = parseXmltvTime(p['@_stop']);
          if (!start || !stop || stop <= start) continue;

          const title = extractText(p.title);
          if (!title) continue;
          const desc = extractText(p.desc);
          const category = extractText(p.category) || 'TV Show';
          const icon = extractIcon(p.icon);

          let list = map.get(chId);
          if (!list) {
            list = [];
            map.set(chId, list);
          }
          list.push({
            id: `${chId}_${start}`,
            channelId: chId,
            start,
            stop,
            title,
            desc,
            category,
            icon,
            isMovie: /movie|film/i.test(category),
          });
          count++;
        }

        // Sort each channel's schedule chronologically
        for (const list of map.values()) {
          list.sort((a, b) => a.start - b.start);
        }

        // Build display-name -> channelId index (only for channels that actually have programmes)
        const nameIndex = new Map();
        const rawChannels = Array.isArray(tv.channel) ? tv.channel : tv.channel ? [tv.channel] : [];
        for (const chObj of rawChannels) {
          const id = String(chObj?.['@_id'] || '').trim();
          if (!id || !map.has(id)) continue;
          const names = extractAllChannelNames(chObj);
          for (const rawName of names) {
            const norm = normalizeEpgName(rawName);
            if (!norm) continue;
            // Prefer exact non-HD or first seen channel with programmes, or higher programme count
            const existingId = nameIndex.get(norm);
            if (!existingId || (map.get(id)?.length || 0) > (map.get(existingId)?.length || 0)) {
              nameIndex.set(norm, id);
            }
          }
        }

        this.programmesByChannel = map;
        this.nameToChannelId = nameIndex;
        this.totalProgrammes = count;
        this.totalChannelsWithEpg = map.size;
        this.sourceUsed = url;
        this.lastLoadedAt = Date.now();
        this.lastError = null;
        console.log(
          `[EPG] Loaded ${count} programmes across ${map.size} channels (${nameIndex.size} name aliases) from ${url}`
        );
        return;
      } catch (err) {
        console.error(`[EPG] Failed loading ${url}:`, err.message);
        lastErr = err;
      }
    }
    this.lastError = lastErr ? lastErr.message : 'Unknown EPG error';
  }

  resolveChannelProgrammes(channelId, channelName = '') {
    const idStr = String(channelId || '').trim();
    if (idStr) {
      const direct = this.programmesByChannel.get(idStr);
      if (direct && direct.length > 0) return direct;
      // Strip __suffix collision disambiguation if any
      const baseId = idStr.replace(/__\d+$/, '');
      const baseDirect = this.programmesByChannel.get(baseId);
      if (baseDirect && baseDirect.length > 0) return baseDirect;
    }
    if (channelName) {
      const norm = normalizeEpgName(channelName);
      if (norm) {
        const mappedId = this.nameToChannelId.get(norm);
        if (mappedId) {
          return this.programmesByChannel.get(mappedId) || null;
        }
      }
    }
    return null;
  }

  getStatus() {
    return {
      ready: this.lastLoadedAt > 0,
      source: this.sourceUsed,
      lastLoadedAt: this.lastLoadedAt,
      totalProgrammes: this.totalProgrammes,
      totalChannelsWithEpg: this.totalChannelsWithEpg,
      lastError: this.lastError,
    };
  }

  findNowAndNext(list, nowMs) {
    if (!list || list.length === 0) return { now: null, next: null };

    let nowProg = null;
    let nextProg = null;

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.start <= nowMs && p.stop > nowMs) {
        nowProg = p;
        nextProg = list[i + 1] || null;
        break;
      }
      if (p.start > nowMs) {
        nextProg = p;
        break;
      }
    }
    return { now: nowProg, next: nextProg };
  }

  _buildSummaryItem(list, nowMs) {
    const { now, next } = this.findNowAndNext(list, nowMs);
    if (!now && !next) return null;
    return {
      now: now
        ? {
            title: now.title,
            start: now.start,
            stop: now.stop,
            category: now.category,
            isMovie: now.isMovie,
            icon: now.icon,
          }
        : null,
      next: next
        ? {
            title: next.title,
            start: next.start,
            stop: next.stop,
            category: next.category,
            isMovie: next.isMovie,
          }
        : null,
      count: list.length,
    };
  }

  getSummary(nowMs = Date.now(), activeChannels = []) {
    const summary = {};
    // 1. If active playlist channels are indexed, map every active channel by ID or normalized name
    if (Array.isArray(activeChannels) && activeChannels.length > 0) {
      for (const ch of activeChannels) {
        const list = this.resolveChannelProgrammes(ch.id, ch.name);
        if (!list) continue;
        const item = this._buildSummaryItem(list, nowMs);
        if (item) summary[ch.id] = item;
      }
    }
    // 2. Also include direct XMLTV channel IDs so legacy/direct lookups always work
    for (const [chId, list] of this.programmesByChannel.entries()) {
      if (summary[chId]) continue;
      const item = this._buildSummaryItem(list, nowMs);
      if (item) summary[chId] = item;
    }
    return summary;
  }

  getChannelSchedule(channelId, channelName = '') {
    return this.resolveChannelProgrammes(channelId, channelName) || [];
  }

  getGuide(channelItems, startMs, endMs) {
    const result = {};
    for (const item of channelItems) {
      const chId = typeof item === 'string' ? item : String(item?.id || '');
      const chName = typeof item === 'object' ? String(item?.name || '') : '';
      if (!chId) continue;
      const list = this.resolveChannelProgrammes(chId, chName);
      if (!list) continue;
      result[chId] = list.filter((p) => p.stop > startMs && p.start < endMs);
    }
    return result;
  }

  getFeatured(channels, nowMs = Date.now()) {
    const moviesNow = [];
    const moviesUpcoming = [];
    const odiaNow = [];
    const kidsNow = [];
    const hindiSerialsNow = [];
    const devotionalNow = [];

    for (const ch of channels) {
      const list = this.resolveChannelProgrammes(ch.id, ch.name);
      if (!list || list.length === 0) continue;
      const { now, next } = this.findNowAndNext(list, nowMs);

      if (now) {
        const entry = {
          channel: {
            id: ch.id,
            name: ch.name,
            logo: ch.logo,
            language: ch.language,
            genre: ch.genre,
            isHD: ch.isHD,
            priority: ch.priority,
          },
          programme: now,
          next: next ? { title: next.title, start: next.start, stop: next.stop, category: next.category } : null,
        };

        if (now.isMovie || ch.genre === 'Movies') {
          if (!/filler|teleshop|promo/i.test(now.title)) {
            moviesNow.push(entry);
          }
        }
        if (ch.language === 'Odia') {
          odiaNow.push(entry);
        }
        if (ch.genre === 'Kids') {
          kidsNow.push(entry);
        }
        if (ch.language === 'Hindi' && ch.genre === 'Entertainment' && !/teleshop/i.test(now.title)) {
          hindiSerialsNow.push(entry);
        }
        if (ch.genre === 'Devotional') {
          devotionalNow.push(entry);
        }
      }

      // Upcoming Feature Films in next 6 hours
      for (const p of list) {
        if (p.start > nowMs && p.start <= nowMs + 6 * 60 * 60 * 1000 && (p.isMovie || ch.genre === 'Movies')) {
          if (!/filler|teleshop|promo/i.test(p.title)) {
            moviesUpcoming.push({
              channel: {
                id: ch.id,
                name: ch.name,
                logo: ch.logo,
                language: ch.language,
                genre: ch.genre,
                isHD: ch.isHD,
                priority: ch.priority,
              },
              programme: p,
            });
            break; // 1 upcoming movie per channel
          }
        }
      }
    }

    const sortByPriority = (a, b) => (b.channel.priority || 0) - (a.channel.priority || 0);
    moviesNow.sort(sortByPriority);
    odiaNow.sort(sortByPriority);
    kidsNow.sort(sortByPriority);
    hindiSerialsNow.sort(sortByPriority);
    devotionalNow.sort(sortByPriority);
    moviesUpcoming.sort((a, b) => a.programme.start - b.programme.start);

    return {
      moviesNow: moviesNow.slice(0, 24),
      moviesUpcoming: moviesUpcoming.slice(0, 24),
      odiaNow: odiaNow.slice(0, 20),
      kidsNow: kidsNow.slice(0, 20),
      hindiSerialsNow: hindiSerialsNow.slice(0, 20),
      devotionalNow: devotionalNow.slice(0, 20),
    };
  }
}

export const epgService = new EpgService();

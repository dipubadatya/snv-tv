import { EpgProgramme } from '../types';

const clientEpgCache = new Map<string, { fetchedAt: number; items: EpgProgramme[] }>();
const CACHE_TTL = 15 * 60 * 1000;

// Direct JioTV CORS-open EPG API (works directly from Indian browsers for Today + Tomorrow + all 1100+ channels!)
export async function fetchDirectJioEpg(channelId: string, dayOffset = 0): Promise<EpgProgramme[]> {
  // JioTV's direct EPG endpoint only accepts 1-4 digit JioTV numeric channel IDs
  if (!/^\d{1,4}$/.test(channelId)) {
    return [];
  }
  const key = `${channelId}_${dayOffset}`;
  const cached = clientEpgCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL) {
    return cached.items;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://jiotv.data.cdn.jio.com/apis/v1.3/getepg/get/?offset=${dayOffset}&channel_id=${encodeURIComponent(channelId)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const rawList = Array.isArray(data?.epg) ? data.epg : [];
    const items: EpgProgramme[] = rawList
      .map((item: Record<string, unknown>) => {
        const start = Number(item.startEpoch || 0);
        const stop = Number(item.endEpoch || 0);
        const title = String(item.showname || '').trim();
        const cat = String(item.showCategory || 'TV Show').trim();
        const poster = String(item.episodePoster || item.episodeThumbnail || '').trim();
        const icon = poster
          ? poster.startsWith('http')
            ? poster
            : `https://jiotv.catchup.cdn.jio.com/dare_images/shows/${poster}`
          : '';
        return {
          id: `${channelId}_${start}`,
          channelId: String(channelId),
          start,
          stop,
          title,
          desc: String(item.description || '').trim(),
          category: cat,
          icon,
          isMovie: /movie|film/i.test(cat),
        };
      })
      .filter((p: EpgProgramme) => p.title && p.start > 0 && p.stop > p.start)
      .sort((a: EpgProgramme, b: EpgProgramme) => a.start - b.start);

    clientEpgCache.set(key, { fetchedAt: Date.now(), items });
    return items;
  } catch {
    return [];
  }
}

export async function fetchChannelScheduleSmart(
  channelId: string,
  dayOffset: 0 | 1 = 0,
  channelName = ''
): Promise<{ items: EpgProgramme[]; source: 'xmltv' | 'jiotv-live' | 'none' }> {
  // Check local XMLTV first for both Today and Tomorrow (sflex XMLTV includes 3-4 days!)
  try {
    const qs = channelName ? `?name=${encodeURIComponent(channelName)}` : '';
    const res = await fetch(`/api/epg/channel/${encodeURIComponent(channelId)}${qs}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.schedule) && data.schedule.length > 0) {
        if (dayOffset === 1) {
          const istOffsetMs = 5.5 * 3600 * 1000;
          const nowIst = new Date(Date.now() + istOffsetMs);
          const tomStart =
            Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() + 1) -
            istOffsetMs;
          const tomEnd = tomStart + 24 * 3600 * 1000;
          const tomItems = (data.schedule as EpgProgramme[]).filter(
            (p) => p.stop > tomStart && p.start < tomEnd
          );
          if (tomItems.length > 0) {
            return { items: tomItems, source: 'xmltv' };
          }
        } else {
          return { items: data.schedule, source: 'xmltv' };
        }
      }
    }
  } catch {
    // fallback below
  }

  // Fallback to JioTV direct CORS API for 1-4 digit JioTV IDs
  const directItems = await fetchDirectJioEpg(channelId, dayOffset);
  if (directItems.length > 0) {
    return { items: directItems, source: 'jiotv-live' };
  }
  return { items: [], source: 'none' };
}

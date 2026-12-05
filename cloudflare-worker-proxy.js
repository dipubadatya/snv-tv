// /**
//  * Standalone Cloudflare Worker IPTV CORS & Header-Spoofing Stream Proxy
//  *
//  * Deploy on Cloudflare Workers (free tier):
//  *   1. Create a Worker at dash.cloudflare.com -> Workers & Pages
//  *   2. Paste this file as worker.js and Deploy
//  *   3. Call: https://your-worker.workers.dev/?url=<ENCODED_STREAM_OR_M3U8_URL>
//  *      Optional query overrides:
//  *        &ua=<User-Agent>
//  *        &referer=<Referer>
//  *        &origin=<Origin>
//  *        &cookie=<Cookie>
//  */

// const DEFAULT_UA = 'plaYtv/7.0.8 (Linux; Android 10)';
// const DEFAULT_REFERER = 'https://www.jiotv.com/';

// const CORS_HEADERS = {
//   'Access-Control-Allow-Origin': '*',
//   'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
//   'Access-Control-Allow-Headers': 'Content-Type, Range, Authorization, Origin, Referer',
//   'Access-Control-Expose-Headers':
//     'Content-Length, Content-Range, Accept-Ranges, Content-Type, X-Final-Url',
// };

// function makeCorsHeaders(extra = {}) {
//   return new Headers({
//     ...CORS_HEADERS,
//     ...extra,
//   });
// }

// function buildWorkerProxyUrl(workerOrigin, targetUrl, extraParams) {
//   const params = new URLSearchParams();
//   params.set('url', targetUrl);
//   if (extraParams.ua) params.set('ua', extraParams.ua);
//   if (extraParams.referer) params.set('referer', extraParams.referer);
//   if (extraParams.origin) params.set('origin', extraParams.origin);
//   if (extraParams.cookie) params.set('cookie', extraParams.cookie);
//   return `${workerOrigin}/?${params.toString()}`;
// }

// function rewriteM3u8Manifest(rawText, finalManifestUrl, workerOrigin, extraParams) {
//   return rawText
//     .split(/\r?\n/)
//     .map((line) => {
//       const trimmed = line.trim();
//       if (!trimmed) return line;

//       // Rewrite URI="..." inside #EXT-X-KEY, #EXT-X-MAP, #EXT-X-MEDIA, etc.
//       if (trimmed.startsWith('#')) {
//         return line.replace(/URI="([^"]+)"/gi, (full, innerUri) => {
//           if (/^(data:|blob:)/i.test(innerUri)) return full;
//           try {
//             const abs = new URL(innerUri, finalManifestUrl).toString();
//             return `URI="${buildWorkerProxyUrl(workerOrigin, abs, extraParams)}"`;
//           } catch {
//             return full;
//           }
//         });
//       }

//       // Rewrite segment / child variant playlist URLs through this worker
//       try {
//         const abs = new URL(trimmed, finalManifestUrl).toString();
//         return buildWorkerProxyUrl(workerOrigin, abs, extraParams);
//       } catch {
//         return trimmed;
//       }
//     })
//     .join('\n');
// }

// function getDirUrl(fullUrl) {
//   try {
//     const u = new URL(fullUrl);
//     u.search = '';
//     u.hash = '';
//     const idx = u.pathname.lastIndexOf('/');
//     u.pathname = idx >= 0 ? u.pathname.slice(0, idx + 1) : '/';
//     return u.toString();
//   } catch {
//     return '';
//   }
// }

// export default {
//   async fetch(request) {
//     if (request.method === 'OPTIONS') {
//       return new Response(null, { status: 204, headers: makeCorsHeaders() });
//     }

//     const reqUrl = new URL(request.url);
//     const targetUrl = (reqUrl.searchParams.get('url') || '').trim();
//     if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
//       return new Response(
//         JSON.stringify({ error: 'Missing or invalid ?url= query parameter' }),
//         {
//           status: 400,
//           headers: makeCorsHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
//         }
//       );
//     }

//     const extraParams = {
//       ua: reqUrl.searchParams.get('ua') || '',
//       referer: reqUrl.searchParams.get('referer') || '',
//       origin: reqUrl.searchParams.get('origin') || '',
//       cookie: reqUrl.searchParams.get('cookie') || '',
//     };

//     const upstreamHeaders = new Headers({
//       'User-Agent': extraParams.ua || DEFAULT_UA,
//       Referer: extraParams.referer || DEFAULT_REFERER,
//       Accept: '*/*',
//       'Accept-Language': 'en-IN,en;q=0.9',
//     });

//     if (extraParams.origin) upstreamHeaders.set('Origin', extraParams.origin);
//     if (extraParams.cookie) upstreamHeaders.set('Cookie', extraParams.cookie);
//     const rangeHeader = request.headers.get('Range');
//     if (rangeHeader) upstreamHeaders.set('Range', rangeHeader);

//     try {
//       const upstreamRes = await fetch(targetUrl, {
//         method: request.method === 'HEAD' ? 'HEAD' : 'GET',
//         headers: upstreamHeaders,
//         redirect: 'follow',
//       });

//       const finalUrl = upstreamRes.url || targetUrl;
//       const contentType = upstreamRes.headers.get('Content-Type') || 'application/octet-stream';

//       if (!upstreamRes.ok) {
//         return new Response(upstreamRes.body, {
//           status: upstreamRes.status,
//           headers: makeCorsHeaders({
//             'Content-Type': contentType,
//             'X-Final-Url': finalUrl,
//           }),
//         });
//       }

//       const isM3u8 =
//         /mpegurl/i.test(contentType) ||
//         /\.m3u8?(\?|#|$)/i.test(targetUrl) ||
//         /\.m3u8?(\?|#|$)/i.test(finalUrl);

//       if (isM3u8 && request.method !== 'HEAD') {
//         const rawText = await upstreamRes.text();
//         const rewritten = rewriteM3u8Manifest(rawText, finalUrl, reqUrl.origin, extraParams);
//         return new Response(rewritten, {
//           status: 200,
//           headers: makeCorsHeaders({
//             'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
//             'Cache-Control': 'no-cache, no-store, must-revalidate',
//             'X-Final-Url': finalUrl,
//           }),
//         });
//       }

//       const isMpd =
//         /dash\+xml/i.test(contentType) ||
//         /\.mpd(\?|#|$)/i.test(targetUrl) ||
//         /\.mpd(\?|#|$)/i.test(finalUrl);

//       if (isMpd && request.method !== 'HEAD') {
//         let xml = await upstreamRes.text();
//         const baseDir = getDirUrl(finalUrl) || getDirUrl(targetUrl);
//         if (baseDir && !/<BaseURL[\s>]/i.test(xml)) {
//           xml = xml.replace(/(<MPD\b[^>]*>)/i, `$1\n  <BaseURL>${baseDir}</BaseURL>`);
//         }
//         return new Response(xml, {
//           status: 200,
//           headers: makeCorsHeaders({
//             'Content-Type': 'application/dash+xml; charset=utf-8',
//             'Cache-Control': 'no-cache, no-store, must-revalidate',
//             'X-Final-Url': finalUrl,
//           }),
//         });
//       }

//       const passthroughHeaders = makeCorsHeaders({
//         'Content-Type': contentType,
//         'Cache-Control': 'no-cache',
//         'X-Final-Url': finalUrl,
//       });
//       for (const h of ['Content-Length', 'Content-Range', 'Accept-Ranges']) {
//         const val = upstreamRes.headers.get(h);
//         if (val) passthroughHeaders.set(h, val);
//       }

//       return new Response(upstreamRes.body, {
//         status: upstreamRes.status,
//         headers: passthroughHeaders,
//       });
//     } catch (err) {
//       return new Response(
//         JSON.stringify({ error: err instanceof Error ? err.message : 'Proxy fetch failed' }),
//         {
//           status: 502,
//           headers: makeCorsHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
//         }
//       );
//     }
//   },
// };
/**
 * SNV-TV High-Speed IPTV Stream & CORS Proxy Worker
 * Features: M3U8 Manifest Rewriter, Header Spoofing, DRM Key Pass, Segment Edge Cache
 */

const DEFAULT_UA = 'plaYtv/7.0.8 (Linux; Android 10)';
const DEFAULT_REFERER = 'https://www.jiotv.com/';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Range, Authorization, Origin, Referer, Accept-Encoding',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, Content-Type, X-Final-Url',
};

function makeCorsHeaders(extra = {}) {
  return new Headers({
    ...CORS_HEADERS,
    ...extra,
  });
}

function buildWorkerProxyUrl(workerOrigin, targetUrl, extraParams) {
  const params = new URLSearchParams();
  params.set('url', targetUrl);
  if (extraParams.ua) params.set('ua', extraParams.ua);
  if (extraParams.referer) params.set('referer', extraParams.referer);
  if (extraParams.origin) params.set('origin', extraParams.origin);
  if (extraParams.cookie) params.set('cookie', extraParams.cookie);
  return `${workerOrigin}/?${params.toString()}`;
}

function rewriteM3u8Manifest(rawText, finalManifestUrl, workerOrigin, extraParams) {
  return rawText
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      // Rewrite DRM Keys & Media Maps
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/gi, (full, innerUri) => {
          if (/^(data:|blob:)/i.test(innerUri)) return full;
          try {
            const abs = new URL(innerUri, finalManifestUrl).toString();
            return `URI="${buildWorkerProxyUrl(workerOrigin, abs, extraParams)}"`;
          } catch {
            return full;
          }
        });
      }

      // Rewrite Video Segments (.ts, .aac, .m4s)
      try {
        const abs = new URL(trimmed, finalManifestUrl).toString();
        return buildWorkerProxyUrl(workerOrigin, abs, extraParams);
      } catch {
        return trimmed;
      }
    })
    .join('\n');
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

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: makeCorsHeaders() });
    }

    const reqUrl = new URL(request.url);
    const targetUrl = (reqUrl.searchParams.get('url') || '').trim();
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      return new Response(
        JSON.stringify({ error: 'Missing or invalid ?url= query parameter' }),
        {
          status: 400,
          headers: makeCorsHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
        }
      );
    }

    const extraParams = {
      ua: reqUrl.searchParams.get('ua') || '',
      referer: reqUrl.searchParams.get('referer') || '',
      origin: reqUrl.searchParams.get('origin') || '',
      cookie: reqUrl.searchParams.get('cookie') || '',
    };

    const upstreamHeaders = new Headers({
      'User-Agent': extraParams.ua || DEFAULT_UA,
      'Referer': extraParams.referer || DEFAULT_REFERER,
      'Accept': '*/*',
      'Accept-Language': 'en-IN,en;q=0.9',
    });

    if (extraParams.origin) upstreamHeaders.set('Origin', extraParams.origin);
    if (extraParams.cookie) upstreamHeaders.set('Cookie', extraParams.cookie);
    const rangeHeader = request.headers.get('Range');
    if (rangeHeader) upstreamHeaders.set('Range', rangeHeader);

    try {
      const isSegment = /\.(ts|m4s|aac|mp4)(\?|#|$)/i.test(targetUrl);

      const upstreamRes = await fetch(targetUrl, {
        method: request.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: upstreamHeaders,
        redirect: 'follow',
        // TS Segments ko Cloudflare edge par short cache karo for 0 buffering
        cf: isSegment ? { cacheTtl: 10, cacheEverything: true } : { cacheTtl: 0, cacheEverything: false },
      });

      const finalUrl = upstreamRes.url || targetUrl;
      const contentType = upstreamRes.headers.get('Content-Type') || 'application/octet-stream';

      if (!upstreamRes.ok) {
        return new Response(upstreamRes.body, {
          status: upstreamRes.status,
          headers: makeCorsHeaders({
            'Content-Type': contentType,
            'X-Final-Url': finalUrl,
          }),
        });
      }

      const isM3u8 =
        /mpegurl/i.test(contentType) ||
        /\.m3u8?(\?|#|$)/i.test(targetUrl) ||
        /\.m3u8?(\?|#|$)/i.test(finalUrl);

      // Handle HLS Playlist Rewrite
      if (isM3u8 && request.method !== 'HEAD') {
        const rawText = await upstreamRes.text();
        const rewritten = rewriteM3u8Manifest(rawText, finalUrl, reqUrl.origin, extraParams);
        return new Response(rewritten, {
          status: 200,
          headers: makeCorsHeaders({
            'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
            'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
            'X-Final-Url': finalUrl,
          }),
        });
      }

      // Handle DASH Manifest Rewrite
      const isMpd =
        /dash\+xml/i.test(contentType) ||
        /\.mpd(\?|#|$)/i.test(targetUrl) ||
        /\.mpd(\?|#|$)/i.test(finalUrl);

      if (isMpd && request.method !== 'HEAD') {
        let xml = await upstreamRes.text();
        const baseDir = getDirUrl(finalUrl) || getDirUrl(targetUrl);
        if (baseDir && !/<BaseURL[\s>]/i.test(xml)) {
          xml = xml.replace(/(<MPD\b[^>]*>)/i, `$1\n  <BaseURL>${baseDir}</BaseURL>`);
        }
        return new Response(xml, {
          status: 200,
          headers: makeCorsHeaders({
            'Content-Type': 'application/dash+xml; charset=utf-8',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'X-Final-Url': finalUrl,
          }),
        });
      }

      // Handle Video Chunks (.ts / .m4s / .mp4)
      const passthroughHeaders = makeCorsHeaders({
        'Content-Type': contentType,
        'Cache-Control': isSegment ? 'public, max-age=10' : 'no-cache',
        'X-Final-Url': finalUrl,
      });

      for (const h of ['Content-Length', 'Content-Range', 'Accept-Ranges']) {
        const val = upstreamRes.headers.get(h);
        if (val) passthroughHeaders.set(h, val);
      }

      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        headers: passthroughHeaders,
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: err instanceof Error ? err.message : 'Proxy fetch failed' }),
        {
          status: 502,
          headers: makeCorsHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
        }
      );
    }
  },
};
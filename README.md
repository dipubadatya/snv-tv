# SNV-TV+ Live

Full-stack live television streaming application, real-time Electronic Program Guide (EPG), and spatial Smart TV / desktop client built with React, TypeScript, Express, `hls.js`, and Shaka Player.
<p align="center">
  <img src="https://res.cloudinary.com/dkms3lzcm/image/upload/v1796734132/2_d6dvlt.png" alt="SNV-TV+ Live Player" width="100%" />
</p>
---

## Architecture Overview

SNV-TV+ separates playlist normalization, stream header/cookie relay, and XMLTV guide indexing on an Express backend from an adaptive dual-engine web player on the client.

```
Browser / Smart TV (React + Vite)
  ├── VideoPlayer       hls.js (HLS) + shaka-player (MPEG-DASH / ClearKey)
  ├── Spatial Nav       D-pad arrow navigation + 0–9 channel number dialer
  ├── Access Control    Free FTA default (f1/f2) + access-code gated servers (s1–s3)
  └── EPG & Discovery   Live schedule grid, Now/Next dock, reminders, show rails
          │
          ▼  /api/* (Vite dev proxy -> :3000 | Vercel -> api/index.js)
Express API Server (server/index.js)
  ├── /api/playlist     Fetches, normalizes, and caches M3U/JSON feeds per source
  ├── /api/stream       Stream & manifest relay with header/cookie forwarding
  └── /api/epg/*        Gzipped XMLTV ingestion, IST schedule indexing, featured rails
```

### Core Stack

- **Frontend:** React 18, TypeScript 5.7, Vite 6, Tailwind CSS 3.4, `lucide-react`
- **Media Engines:** `hls.js` (HLS `.m3u8` + native Safari fallback), `shaka-player` (MPEG-DASH `.mpd` + ClearKey DRM)
- **Backend & Parsers:** Node.js, Express 4, `compression`, `dotenv`, `fast-xml-parser`
- **Deployment Targets:** Node server (`server/index.js`), Vercel serverless (`api/index.js` + `vercel.json`), optional Cloudflare Worker edge relay (`cloudflare-worker-proxy.js`)

---

## Key Features

### Playback & Stream Handling
- **Dual Adaptive Engine:** Automatically selects `hls.js` for `.m3u8` / transport streams and `shaka-player` for MPEG-DASH / ClearKey feeds, with media error recovery and stall nudging.
- **Stream Relay Proxy:** `/api/stream` and `/api/stream-proxy` forward required `User-Agent`, `Referer`, and session cookies while rewriting relative HLS playlist segment URIs.
- **Player Controls:** Video quality selector, multi-audio track switching, Web Audio gain boost, aspect ratio modes (`Original Fit`, `Zoom Fill`, `Full Stretch`), Picture-in-Picture, slide-out live channel drawer, and mobile fullscreen landscape orientation lock.

### Multi-Source Playlists & Access Control
- **Five Configured Sources:**
  - Free servers: `f1` (`Free TV / India FTA`), `f2` (`Free TV+ / Hindi Live`)
  - Gated servers: `s1` (`Server 1 / SNV-Prime+`), `s2` (`Server 2 / SNV-Ultra`), `s3` (`Server 3 / Auto-Master`)
- **Locked by Default:** First-time visitors default to `f1` (`f1, f2, s1, s2, s3` ordering). Private sources (`s1`–`s3`) are never auto-fetched while locked.
- **Access Code Unlock:** Clicking `s1`, `s2`, or `s3` (or using **Settings > Channel source > Access Code**) validates against `VITE_ACCESS_CODE` / `ACCESS_CODE`, persists unlock state in `localStorage` (`snv_access_unlocked`), reorders servers to `s1, s2, s3, f1, f2`, and enables locking back to `f1` at any time.

### Channel Numbering, EPG & Spatial Navigation
- **Official M3U Channel Numbers:** Extracts `tvg-chno` (`channel-number` / `tvg-num` / `chno`) in `server/m3uParser.js` and falls back to 1-based playlist order when absent.
- **Direct 0–9 Channel Dialing:** Typing digits globally displays a top-right OSD preview (`channelNumber`, logo, channel name, current show) and tunes after 1.8s or immediately on `Enter`.
- **Smart TV Remote + Desktop Keyboard Nav:** `src/utils/tvNavigation.ts` decouples focus movement from active playback so arrow keys browse lists without switching the playing stream until `Enter` is pressed. Supports Samsung Tizen (`10009`), LG webOS (`461`), Android/Fire TV (`4`), and `ChannelUp`/`ChannelDown` (`427`/`428`, `PageUp`/`PageDown`).
- **EPG & Discovery:** Ingests XMLTV `.xml.gz` feeds in `server/epgService.js`, computes `Now` / `Next` progress in IST (`Asia/Kolkata`), powers the full TV Guide grid and Shows view, and supports local show reminders.

---

## Project Structure

```
.
├── api/
│   └── index.js                  # Vercel serverless entry wrapping server/index.js
├── scripts/
│   └── dev.js                    # Launches Express API (:3000) and Vite (:5173) together
├── server/
│   ├── index.js                  # Express app, playlist/stream proxy, and EPG endpoints
│   ├── m3uParser.js              # Playlist source config, M3U parser, tvg-chno & categorization
│   └── epgService.js             # Gzipped XMLTV fetcher, parser, and schedule indexer
├── src/
│   ├── components/
│   │   ├── AccessCodeModal.tsx   # Unlock dialog for gated servers (s1–s3)
│   │   ├── CategorySidebar.tsx   # Slide-over category/language/genre filter drawer
│   │   ├── ChannelList.tsx       # Virtualized-friendly channel list with search & filters
│   │   ├── ChannelLogo.tsx       # Resilient channel logo renderer
│   │   ├── DiscoveryHub.tsx      # Curated live & upcoming programme rails
│   │   ├── Navbar.tsx            # Top navigation, server switcher, search & clock
│   │   ├── NowNextSchedule.tsx   # Active channel Now/Next timeline & reminders
│   │   ├── SettingsModal.tsx     # Status, Channel sources, Access Code, Reminders, Shortcuts
│   │   ├── SnvIntro.tsx          # First-open session splash screen (skipped on reload)
│   │   ├── TVGuideGrid.tsx       # Multi-channel EPG schedule grid
│   │   ├── ToastContainer.tsx    # Deduplicated notification stack
│   │   └── VideoPlayer.tsx       # Dual HLS/Shaka player, HUD, drawer & orientation lock
│   ├── utils/
│   │   ├── accessCode.ts         # Env access-code validation & server ordering helpers
│   │   ├── epgClient.ts          # Client EPG fetch helpers
│   │   ├── playlistFetcher.ts    # Client-side M3U fallback parser & CORS relay helper
│   │   ├── time.ts               # IST time & remaining duration formatters
│   │   └── tvNavigation.ts       # Spatial keyboard/remote focus manager
│   ├── App.tsx                   # Application state, routing, dialing & persistence
│   ├── index.css                 # Tailwind base, glass surfaces & focus ring styling
│   ├── main.tsx                  # React root mount
│   └── types.ts                  # Shared TypeScript interfaces
├── cloudflare-worker-proxy.js    # Optional edge stream/playlist relay worker
├── vercel.json                   # Vercel rewrite and function duration rules
├── vite.config.ts                # Vite configuration, /api proxy & envPrefix
└── package.json
```

---

## Environment Setup

Create a `.env` file in the project root (`.env` is gitignored). Vite exposes variables prefixed with `VITE_`, `PLAYLIST_`, and `ACCESS_` via `vite.config.ts`, while the Express backend reads `process.env` via `dotenv`.

```env
#  Private  Server Playlists (s1, s2, s3)
PLAYLIST_SNV_PRIME=https://your-playlist-host.example/playlist-s1.m3u
PLAYLIST_SNV_ULTRA=https://your-playlist-host.example/playlist-s2.m3u
PLAYLIST_SNV_AUTO=https://your-playlist-host.example/playlist-s3.m3u

# Free-to-Air Playlists (f1, f2)
PLAYLIST_FREE_INDIA=https://iptv-org.github.io/iptv/countries/in.m3u
PLAYLIST_FREE_HINDI=https://iptv-org.github.io/iptv/languages/hin.m3u

# Access Code to unlock Server 1, 2 & 3 on the client
VITE_ACCESS_CODE=your_secret_code
```

### Environment Variable Reference

| Variable | Required | Used By | Purpose |
| :--- | :--- | :--- | :--- |
| `PLAYLIST_FREE_INDIA` | Yes (default `f1`) | `server/m3uParser.js`, `src/utils/playlistFetcher.ts` | Default free India playlist loaded on initial visit |
| `PLAYLIST_FREE_HINDI` | Recommended | `server/m3uParser.js`, `src/utils/playlistFetcher.ts` | Secondary free Hindi playlist (`f2`) |
| `PLAYLIST_SNV_PRIME` | Optional | `server/m3uParser.js`, `src/utils/playlistFetcher.ts` | Server 1 (`s1`) playlist URL |
| `PLAYLIST_SNV_ULTRA` | Optional | `server/m3uParser.js`, `src/utils/playlistFetcher.ts` | Server 2 (`s2`) playlist URL |
| `PLAYLIST_SNV_AUTO` | Optional | `server/m3uParser.js`, `src/utils/playlistFetcher.ts` | Server 3 (`s3`) playlist URL |
| `VITE_ACCESS_CODE` | Required for `s1`–`s3` unlock | `src/utils/accessCode.ts` | Secret code compared on unlock (`ACCESS_CODE` is also supported) |
| `PORT` | Optional | `server/index.js` | Express server port in production (defaults to `3000`) |

> Restart `npm run dev` after editing `.env` so Vite and Node reload the updated environment variables.

---

## Local Development & Running

### Prerequisites

- **Node.js** `18+` (includes `fetch` and ES module support)
- **npm** `9+`

### 1. Install dependencies

```bash
npm install
```

### 2. Configure `.env`

Create `.env` in the repository root using the template in [Environment Setup](#environment-setup).

### 3. Run in development

```bash
npm run dev
```

This runs both services concurrently via `scripts/dev.js`:
- **Frontend (Vite):** `http://localhost:5173` (proxies `/api/*` to `http://127.0.0.1:3000`)
- **Backend API (Express):** `http://localhost:3000`

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Runs Express API (`:3000`) and Vite dev server (`:5173`) concurrently |
| `npm run dev:client` | Runs only the Vite development server |
| `npm run dev:server` | Runs only the Express backend (`node server/index.js`) |
| `npm run build` | Builds the production frontend bundle to `dist/` |
| `npm start` | Starts `server/index.js` serving `/api/*` and static files from `dist/` |

---

## Controls & Usage

| Input | Action |
| :--- | :--- |
| `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` | Move focus across Navbar, Categories, Channels, and Player HUD without changing the playing stream |
| `Enter` / `OK` | Activate focused channel, category, or control |
| `0`–`9` | Dial channel by `tvg-chno` number (`Enter` tunes immediately, `Backspace` edits, `Escape` cancels) |
| `PageUp` / `PageDown` / `ChannelUp` / `ChannelDown` | Tune to next or previous channel |
| `Escape` / `Backspace` / TV Back (`10009`, `461`, `4`) | Close open modals/drawers or return to Live TV |
| `F` | Toggle fullscreen (auto-locks landscape on supported mobile browsers) |
| `M` | Toggle mute |
| `Space` | Play / pause when focused on player or surface |
| `Z` | Cycle video aspect mode (`Fit`, `Fill`, `Stretch`) |
| `G` | Toggle Live TV / Full Guide view |
| `/` | Focus channel search input |

---

## API Endpoints

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check, channel index count, active source, and EPG status |
| `/api/sources` | `GET` | Configured server list and online/channel counts |
| `/api/playlist?source=<id>&refresh=0&autoFallback=0` | `GET` | Returns normalized channels, counts by language/genre, and source metadata |
| `/api/stream` / `/api/stream-proxy` | `GET` | Relays `.m3u8`, `.mpd`, or media segments with upstream headers/cookies |
| `/api/epg/status` | `GET` | EPG cache readiness and programme counts |
| `/api/epg/summary` | `GET` | Compact `now` / `next` map across channels |
| `/api/epg/channel/:id` | `GET` | Full schedule for a single channel |
| `/api/epg/guide` | `POST` | Batch guide payload for requested channel IDs |
| `/api/epg/featured` | `GET` | Curated movie, serial, kids, regional, and devotional show rails |
| `/api/epg/refresh` | `POST` | Triggers background XMLTV refresh |

---

## Production Deployment

### Node.js Host

```bash
npm install
npm run build
npm start
```

Ensure all `.env` variables are present in the process environment. `server/index.js` serves `dist/` for non-API routes automatically.

### Vercel

The project includes `vercel.json` and `api/index.js`:

1. Import the repository into Vercel (`vite build` outputs `dist/`, `/api/*` rewrites to `api/index.js`).
2. Add your environment variables (`PLAYLIST_FREE_INDIA`, `PLAYLIST_FREE_HINDI`, `PLAYLIST_SNV_PRIME`, `PLAYLIST_SNV_ULTRA`, `PLAYLIST_SNV_AUTO`, and `VITE_ACCESS_CODE`) under **Project Settings > Environment Variables**.
3. Deploy.

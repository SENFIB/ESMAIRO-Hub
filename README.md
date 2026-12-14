# ESMAIRO Hub
All-in-one Windows 11 Smart Workspace & Launcher (Electron). Dashboard with draggable widgets, resizable columns,
Explorer-style views, FA/EN/AR (RTL) with Persian/Hijri/Gregorian calendars, live hardware monitor.
Ships with a built-in license system + an RTL Persian admin panel (also branded ESMAIRO Hub).

## Build the apps (no tools needed on your PC)

The GitHub Action **Build all ESMAIRO apps** builds **two programs for both platforms**, in one run:

| Artifact | Platform | Content |
|----------|----------|---------|
| `ESMAIRO-Hub-Windows-x64` | Windows | ESMAIRO Hub main app — NSIS installer (`ESMAIRO-Hub-Setup-<version>.exe`) |
| `ESMAIRO-Hub-Admin-Windows-x64` | Windows | ESMAIRO Hub Admin panel — packaged desktop app (zip) |
| `ESMAIRO-Hub-Android-APK` | Android | ESMAIRO Hub Android companion APK (debug) |
| `ESMAIRO-Hub-Admin-Android-APK` | Android | ESMAIRO Hub Admin Android APK (debug) |

1. Push to `main` (or open **Actions** -> **Build all ESMAIRO apps** -> **Run workflow**).
2. Open the run -> **Artifacts** -> download the four artifacts above.

The two Windows downloads are the installer and a zipped desktop app (the admin panel is a PWA wrapper — it loads the deployed panel over HTTPS and does not embed it). The Android downloads are debug builds and must be signed for production release.


## ESMAIRO Hub — License backend + admin panel

The app ships with a full **license system**: a Cloudflare Worker (Durable Object), a **Persian / RTL admin panel** (`/admin`, a PWA) and an **Electron license gate**. The app is branded **ESMAIRO Hub** everywhere.

### What was added
| File | What it does |
|------|--------------|
| `wrangler.jsonc` | Worker name `esmairo-hub-admin`, Durable Object `AuthDO`, `public/` assets |
| `src/index.js` | Public APIs (`/api/register`, `/login`, `/me`, `/redeem`, `/config`) + admin APIs (`/api/admin/<op>`, `x-admin-key`, constant-time auth, 15 fails/15 min per IP → 429) |
| `public/admin4.html` | RTL Persian admin panel (users / orders / codes / build / settings), Vazirmatn from CDN, dark + light glass/gold theme, PWA |
| `public/admin-app.json` | PWA manifest (`ESMAIRO Hub مدیریت`, standalone, RTL) |
| `public/admin-icon.svg` | ESMAIRO-Hub gold hub logo |
| `public/admin-sw.js` | Service worker (offline shell, cache-first) |
| `renderer/license.js` | In-app license gate: login / register / redeem page, Free (5 apps + 1 folder, settings open) vs Premium (everything) |
| `renderer/app.js` / `index.html` | License gate wiring + locked-tab overlay (minimal, non-breaking changes) |
| `main.js` / `preload.js` | `esmairo-hub-license.json` storage + `license:api` IPC (HTTPS-only, fixed default URL — see `LICENSE_API_DEFAULT`) |
| `.dev.vars.example` | Template for local dev secrets (never commit `.dev.vars`) |

**One-time migration:** on first start, data in `%APPDATA%\sen-launcher\` is copied to `%APPDATA%\esmairo-hub\` and the legacy `sen-data.json` / `sen-license.json` files are renamed automatically (kept on disk, never deleted).

### License codes
`ESM-XXXX-XXXX-XXXX` — 12 chars from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (60 bits via `crypto.getRandomValues`), single-use, adds whole days.
Login tokens: HMAC-SHA256 (`TOKEN_SECRET`), 120-day TTL. Panel actions (gen, codes, users, addDays, revoke, delUser, createUser, resetPass, delCode, orders, orderOk, delOrder, setCfg).

### License management (admin panel)
- **Users/Licenses**: list with status (active / expiring-soon / expired / unlimited / suspended), days remaining and used license codes.
- **Create**: generate single-use activation codes (custom days or 1/3/6/9/12 months presets) and create users directly (custom days or presets).
- **Adjust**: +30 days, custom add/subtract, exact days (e.g. 40 or 12), set unlimited, or bring a license back to limited days.
- **Temporary disable** (⛔): blocks the user without deleting their account; days still tick down while disabled — re-enable anytime from the panel.
- **Revoke**: deletes the subscription (without deleting the account).
- **Delete user**: permanently deletes the account — the username is banned and can never be created again.
- **Orders**: approve/delete manually.
- **App settings**: brand name (FA/EN/AR), power text (« قدرت گرفته از … »), contact and site URL — shown in the main app.

### In-app licensing (Electron)
- On boot the app shows the license page (ورود / ثبت‌نام / کد فعال‌سازی) and saves the token in `%APPDATA%\esmairo-hub\esmairo-hub-license.json`.
- **Free tier**: only adding apps (up to 5) and folders (up to 1) + the Settings tab; everything else is locked with a "🔒 premium" card.
- **Premium**: valid license (`exp > now`) → full app. On expiry the app falls back to the license page (re-login / redeem).
- Settings (always open) shows the brand/status, the power text and a button to manage the license.
- The panel Settings tab edits **the main app's** name, power text, contact and site — read by the app from `/api/config`.
- License API base URL is set in the license page (⚙️ پیکربندی) or via `ESMAIRO_LICENSE_API` env var.

### Local development
```bash
cp .dev.vars.example .dev.vars   # then fill in ADMIN_KEY + TOKEN_SECRET (NOT committed)
npx wrangler dev                 # local Worker on http://127.0.0.1:8787
```
- Panel: `http://127.0.0.1:8787/admin` — enter `ADMIN_KEY` to open the panel.
- Electron app: set the license API URL in the app's license page (it defaults to env `ESMAIRO_LICENSE_API`).

### Production deploy (needs your Cloudflare account — NOT done here)
```bash
npx wrangler deploy
npx wrangler secret put ADMIN_KEY
npx wrangler secret put TOKEN_SECRET
```
**Required secrets (never commit):** `ADMIN_KEY` (panel key) and `TOKEN_SECRET` (token signing).
App-side env var: `ESMAIRO_LICENSE_API` (base URL of the deployed worker, e.g. `https://<name>.workers.dev`).
Optional: `CONTACT_TEXT` (contact text shown on the license page). TURN is **not required** — the license system has no WebRTC.
After deploy, open the app, set the API URL, register/login, and use the panel to generate codes/users and configure the brand.

## Use
- Drag files/folders from Explorer into the window, or use **Add**. Right-click any entry for rename / icon / pin / hide / move / remove.
- Drag widget titles (⠿) between columns; drag column borders to resize; drag a widget's bottom edge to change its height.
- Settings -> Data -> **Import patchapss.json** brings in your old entries. Data lives in `%APPDATA%\esmairo-hub\esmairo-hub-data.json`.
- Removing an entry never uninstalls anything.

## Limits
- CPU temperature needs sensor access Windows often does not expose; GPU load/temp/VRAM are reliable mainly on NVIDIA. Otherwise **N/A** is shown.
- Windows "This PC / Recycle Bin / Settings…" use emoji glyphs; exe-based ones (Explorer, Task Manager, CMD, PowerShell) use real icons.
- Installer is unsigned: SmartScreen may warn ("More info" -> "Run anyway").
Dev: `npm install && npm run icon && npm start`.

## Media players (Video / Music)
- Playback position is saved per file. Next time a notice offers: continue / play from start / ✕. Until you choose, playback starts from the beginning.
- Embedded **text** subtitles (SRT/ASS/mov_text in MKV/MP4) and `.srt/.vtt/.ass` files next to the video are detected (bundled ffmpeg). Image subtitles (PGS/DVD) and switching audio tracks are not supported.
- Codecs the built-in engine cannot decode (e.g. HEVC on some PCs, AC3/DTS audio) show a button to open the file in your default player.

## v3 additions
- Popular & Frequent is one widget (sorted by most used). Telegram, Instagram, WhatsApp, Spotify, etc. are detected as desktop apps **or Microsoft Store apps** (via Start menu); only apps that are not installed fall back to their website. "Add -> Installed apps..." adds any Start/Store app.
- Browser tab (webview): tabs, vertical tabs, speed dial, bookmarks, history, downloads, ad/tracker blocking, private tabs, reader mode, dark pages, find, dev tools, 4 search engines. No Widevine DRM (Netflix/Spotify web will not play protected media) and no extensions.
- Weather tab (Open-Meteo, needs internet): Windows Location if allowed, otherwise manual city search (or approximate IP location).
- Appearance tab: 8 colour schemes, custom colour editor with saved schemes, sidebar/top layout, density, radius, glass strength, text size.
- Music player has 15 animated driving scenes.

## v4 additions
- **Download manager** (tab ⬇): multi-connection segmented downloads (up to 32, dynamic re-splitting), pause/resume (also after restart), retry, queue with parallel limit, speed limiter, daily scheduler, batch links (`file[01-20].jpg`), categories/folders, clipboard link watcher, capture of built-in-browser downloads, and a "detected media" button in the browser (direct video/audio files). Not supported: torrents, HLS/DASH streams, DRM.
- Lighter on CPU/RAM: CPU/RAM read through Node `os`, heavy sensors polled rarely and only when visible; scenes render at reduced resolution and pause when hidden; no per-widget blur; idle browser tabs are discarded after 10 minutes.
- Home: Windows Apps (desktop + Microsoft Store), Web Apps, Frequent, System (system apps only), Favorites; widgets and columns collapse with arrows; apps you add go to the Applications tab only (move them to Home from the right-click menu).
- Music player: 15 scenes; playlists group by folder.

## v5 notes
- **Workspace tab** (formerly Browser): web pages *and* a built-in File Explorer ("This PC") as tabs; 1 or 2 columns (panes). Web apps (Telegram Web, Instagram...) and This PC / folders open here. *Native Windows apps (e.g. desktop Telegram) cannot be embedded in a tab by Windows rules; use their web version here or launch them normally.*
- **Google sync** (Settings): create an OAuth client of type "Desktop app" in Google Cloud Console (APIs & Services -> Credentials), enable the Google Drive API, add your account as a test user, paste Client ID/secret in Settings, sign in. Bookmarks, speed dial, layout, theme, saved places and added apps are stored in your private Drive appDataFolder (`esmairo-hub-sync.json`, with automatic fallback to the legacy `sen-sync.json`) so a future mobile build can read the same file. Chrome Sync itself is not available to third-party apps, and Google often blocks sign-in inside embedded browsers, so sign-in uses your system browser.
- Weather: Open-Meteo forecast averaged over ECMWF, GFS and ICON models, air quality, place search through Open-Meteo + OpenStreetMap, Windows Location.

## Future platforms (architecture)
All native work goes through `preload.js` -> `main.js` (the `api` object); the UI in `renderer/` is plain HTML/JS. macOS/Linux builds mostly need the Windows-specific calls in `main.js` (PowerShell, shell: URIs, Start-menu/Store detection, explorer.exe) replaced. Android/iOS need a different shell (e.g. Capacitor) that re-implements the same `api`; game consoles are closed platforms and are not realistic targets.

## v6 notes
- **Analysis tab**: candlestick chart (black background, green/red candles, all colours editable) with smart-money overlays (market structure BOS/CHoCH, order blocks, FVG, liquidity pools EQH/EQL/PDH/PDL, premium/discount + OTE, stop-run markers), a projected "heartbeat" path with an alternative scenario, likely stop-hunt wick zones, multi-timeframe bias, economic calendar and headline sentiment. Data: Binance (crypto), Yahoo Finance (forex, metals, indices, stocks), Google News RSS, ForexFactory calendar mirror, tgju (Iran, best effort). **It is a rule-based educational model. It cannot guarantee profit or prevent loss.**
- **Default apps**: the installer registers ESMAIRO Hub as an available browser (http/https) and as a viewer for common video/audio files. Windows still requires you to pick it in Settings -> Default apps (button in ESMAIRO Hub Settings). Links/files opened this way arrive in the Workspace / players. Windows has no "default download manager" setting; downloads from the built-in browser and copied links are captured instead (capturing downloads from Chrome/Edge would need a browser extension).
- **Power saving** (Settings): auto on battery; halves monitor polling, lowers scene frame rate/resolution, removes blur and animations.

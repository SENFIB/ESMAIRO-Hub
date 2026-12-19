# ESMAIRO Hub

**Cross-platform personal launcher & workspace — Windows (Electron) + Android (Kotlin), one shared UI.**
Dashboard with draggable widgets, Explorer-style views, built-in browser, media players, download manager, market analysis, live hardware monitor — in **English / فارسی / العربية** with full RTL, Persian · Hijri · Gregorian calendars, and a cloud license system with a complete admin panel.

**Current release: [v2.17.0](https://github.com/SENFIB/ESMAIRO-Hub/releases/latest)** (Phone-First release)

---

## ⬇️ Download

| Platform | File | Notes |
|---|---|---|
| 🪟 Windows — Installer | [`ESMAIRO-Hub-Setup-2.17.0.exe`](https://github.com/SENFIB/ESMAIRO-Hub/releases/download/v2.17.0/ESMAIRO-Hub-Setup-2.17.0.exe) | Recommended |
| 🪟 Windows — Portable | [`ESMAIRO-Hub-Portable-2.17.0.exe`](https://github.com/SENFIB/ESMAIRO-Hub/releases/download/v2.17.0/ESMAIRO-Hub-Portable-2.17.0.exe) | No installation |
| 📱 Android — APK | [`ESMAIRO-Hub-Android-2.17.0.apk`](https://github.com/SENFIB/ESMAIRO-Hub/releases/download/v2.17.0/ESMAIRO-Hub-Android-2.17.0.apk) | versionCode 21 |
| 🪟 Admin Panel — Installer | [`ESMAIRO-Hub-Admin-Setup-2.0.1.exe`](https://github.com/SENFIB/ESMAIRO-Hub/releases/download/v2.17.0/ESMAIRO-Hub-Admin-Setup-2.0.1.exe) | Thin shell over `admin/` |
| 📱 Admin Panel — APK | [`ESMAIRO-Hub-Admin-Android-2.0.1.apk`](https://github.com/SENFIB/ESMAIRO-Hub/releases/download/v2.17.0/ESMAIRO-Hub-Admin-Android-2.0.1.apk) | Thin shell over `admin/` |

- All builds: **[Releases page](https://github.com/SENFIB/ESMAIRO-Hub/releases)** (every push to `main` republishes the current version automatically).
- The Windows installer is unsigned — SmartScreen may warn: *More info → Run anyway*.
- macOS / Linux builds are not produced yet (see [Platform support](#platform-support)).

---

## Features

### 🏠 Home & applications
- Resizable columns and draggable widgets (⠿ to move, bottom-edge to resize); widgets collapse with arrows.
- **Windows Apps** (desktop + Microsoft Store, detected from Start menu), **Web Apps**, **Frequent** (one widget, sorted by usage), **System** (system apps only), **Favorites**.
- Drag files/folders from Explorer into the window, or **Add** manually; right-click → rename / icon / pin / hide / move / remove. Removing an entry never uninstalls anything.
- Settings → Data → **Import** brings entries from older versions (`patchapss.json`).

### 🗂 Workspace & browser
- **Workspace tab**: web pages *and* a built-in File Explorer ("This PC") as tabs, 1 or 2 panes.
- Browser: tabs, vertical tabs, speed dial, bookmarks, history, downloads, ad/tracker blocking, private tabs, reader mode, dark pages, find-in-page, dev tools, 4 search engines.
- The installer registers ESMAIRO Hub as an available **browser** and **media viewer**; pick it in *Windows → Settings → Default apps*. Opened links/files arrive in the Workspace / players.

### 🎬 Media — video & music
- Position is saved per file; next time a notice offers *continue / start over / ✕*.
- Embedded **text** subtitles (SRT/ASS/mov_text) and sidecar `.srt/.vtt/.ass` files (bundled ffmpeg). Image subtitles and audio-track switching are not supported.
- Codecs the built-in engine cannot decode (e.g. HEVC, AC3/DTS) get a one-click button to open in your default player.
- **Background music (v2.17)**: leaving the player never stops playback — the audio keeps running and a **♪ now-playing pill** in the header shows live status and jumps back to the player. Stop or starting other media still ends it.
- 15 animated driving scenes; playlists group by folder. No Widevine DRM (Netflix/Spotify web won't play protected media) and no extensions.

### ⬇️ Download manager
Multi-connection segmented downloads (up to 32, dynamic re-splitting), pause/resume (survives restart), retry, queue with parallel limit, speed limiter, daily scheduler, batch links (`file[01-20].jpg`), categories/folders, clipboard link watcher, capture of built-in-browser downloads, and a *detected media* button for direct video/audio files. **Not supported**: torrents, HLS/DASH streams, DRM.

### 📈 Analysis
Candlestick chart (fully recolorable) with smart-money overlays (BOS/CHoCH, order blocks, FVG, liquidity pools, premium/discount + OTE, stop-run markers), projected *heartbeat* path with alternative scenario, stop-hunt wick zones, multi-timeframe bias, economic calendar and headline sentiment.
Data: Binance, Yahoo Finance, Google News RSS, ForexFactory mirror, tgju (best effort).
**Rule-based educational model — it cannot guarantee profit or prevent loss.**

### 🌤 Weather
Open-Meteo forecast averaged over ECMWF/GFS/ICON models, air quality, place search (Open-Meteo + OpenStreetMap), device location when allowed (otherwise manual city or approximate IP).

### 📊 Live monitor
CPU / RAM / storage / network throughput / ping / thermals, sampled natively and cheap:
- **Windows**: Node `os` + PowerShell sensors; ping via native HTTP timing.
- **Android**: `TrafficStats` network rates, `/proc/diskstats` I/O, `PSS` RAM, native ping timing — no extra permissions.
- GPU load/temp is NVIDIA-reliable on Windows and **off by default on phones** (always N/A there).
- Power saving (auto on battery): halves polling, lowers scene fps/resolution, removes blur.

### 📱 Phone mode (Android)
- **v2.17 phone-first**: zero Windows wording anywhere on Android (labels, settings, dialogs), Windows-only settings hidden, mobile-optimized performance (lighter shadows, tuned telemetry).
- **SMS & Calls with full dual-SIM separation**: every call and message carries its SIM; All/SIM1/SIM2 filters, SIM badges on rows and threads, **per-SIM backups plus a combined backup** (Smart SMS + Phone).
- Contacts, dialer (call with a chosen SIM), hidden-SMS folder, JSON backup/restore.

### 🎨 Appearance & wallpapers
- 8 colour schemes + custom colour editor with saved schemes; sidebar/top layout, density, radius, glass strength, text size.
- **Zero-CPU pure-CSS wallpapers** (13 presets) or **daily online photo wallpapers** (13 categories, quality up to 4K, auto/manual interval, dim slider, custom upload) — with a soft vignette overlay for depth on both platforms.
- Auto day/night theme with NOAA sun times; light & dark modes everywhere.

### 🌐 Languages
English (LTR), Persian (RTL, Persian calendar, Persian digits), Arabic (RTL, Hijri calendar). The clock follows the device; language changes calendar, numerals and locale only.

---

## 🚀 Quick start

**Windows**
1. Download the Setup or Portable exe from the table above.
2. Run it (accept the SmartScreen warning for unsigned builds).
3. The app opens in **Free mode** (up to 5 user-added apps on Home; Tools locked). Activate a license key from *Settings* or the Tools lock screen.

**Android**
1. Download the APK, open it, allow *install from unknown sources* if asked.
2. Grant permissions the features you use need (calls/SMS/phone state for Comms, location for weather).
3. Same Free mode and license activation as desktop.

---

## 🔑 License & admin

- Keys are created only in the **ESMAIRO Hub Admin Panel** — no built-in demo key exists.
- Validation goes through the Cloudflare Worker at `https://esmairo-hub-license.pocof5-2302.workers.dev/check?key=...` with local offline caching; clock-tampering and long offline periods trigger a hard lock.
- **Admin panel (live)**: [senfib.github.io/ESMAIRO-Hub](https://senfib.github.io/ESMAIRO-Hub/) — one responsive PWA in `admin/` (EN/FA/AR, dark/light), plus thin packaged shells (`admin-desktop/`, `android/admin/`). Overview KPIs, license manager (create/extend/suspend/limit/verify/reset-devices/export), audit log, settings & session security.
- Worker deployment (in Persian): [`license-worker/README.md`](license-worker/README.md). **Keys are never stored in the repo.**

---

## 🗂 Repository layout

| Path | What it is |
|---|---|
| `renderer/` | Shared UI (plain HTML/JS/CSS): app, tools, office, browser, media, comms, wallpapers |
| `main.js` / `preload.js` | Electron main process + the `api` bridge (all native Windows work) |
| `admin/` | Admin panel web app (PWA) — deployed to GitHub Pages |
| `admin-desktop/` | Thin Electron shell hosting `admin/` |
| `android/hub/` | Android app (Kotlin + WebView bridge `HubWebActivity`) |
| `android/admin/` | Thin Android shell for the admin panel |
| `license-worker/` | Cloudflare Worker license backend (KV) |
| `tests/` | Automated tests: worker, admin UI, office (25 checks) |
| `tools/`, `scripts/` | Dev servers and asset scripts |
| `.github/workflows/` | CI: `build-all`, `admin-site`, `deploy-worker`, `main` |

---

## 💻 Development

```bash
# Desktop (Windows / any OS with Electron)
npm install
npm run icon        # generate icons (Python)
npm start           # run the app
npm run dist        # build NSIS + portable installers

# Tests (also run in CI)
node --test tests/*.test.mjs

# Admin panel — local dev server against the real Worker
ADMIN_KEY="replace-with-local-random-key" node tools/admin-dev-server.mjs

# Android (JDK 17 + Android SDK)
cd android/hub
./gradlew assembleDebug        # or assembleRelease (CI signs with repo secrets)
```

**Rules of the house:** vanilla JS, no bundler, no runtime dependencies in the UI; all native work through `preload.js → main.js`; i18n strings live in the `T`/`DICT` tables (EN/FA/AR triples); never commit keystores (`.jks`/`.keystore`) or secrets.

## ⚙️ Continuous integration

| Workflow | Trigger | Does |
|---|---|---|
| `build-all.yml` | push to `main`, PRs | Builds Windows (NSIS + portable), Android APK, both admin shells, runs tests, **publishes/updates the GitHub Release** on `main` |
| `admin-site.yml` | push to `main` touching `admin/**` | Deploys the admin panel to GitHub Pages |
| `deploy-worker.yml` | push to `main` touching `license-worker/**` | Deploys the Cloudflare Worker |

---

## 📦 Platform support

| Platform | Status |
|---|---|
| Windows 10/11 | ✅ Full (installer + portable) |
| Android 8+ | ✅ Full (APK) |
| macOS / Linux | ⏳ Not built yet — the UI is portable; the Windows-specific calls in `main.js` (PowerShell, `shell:` URIs, Start-menu detection, `explorer.exe`) need OS-specific replacements |
| iOS / consoles | ❌ Closed platforms / unrealistic targets |

## ⚠️ Known limits

- CPU temperature needs sensor access Windows often doesn't expose; GPU load/temp/VRAM are reliable mainly on NVIDIA — otherwise **N/A** is shown.
- The Windows installer is unsigned (SmartScreen warning).
- No Widevine DRM, no browser extensions, no torrent/HLS downloads.
- Download capture works for the built-in browser and clipboard links only (Chrome/Edge capture would need an extension).

---

*All releases: [github.com/SENFIB/ESMAIRO-Hub/releases](https://github.com/SENFIB/ESMAIRO-Hub/releases)*

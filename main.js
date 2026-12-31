const { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, nativeImage, globalShortcut, Notification, clipboard, desktopCapturer, screen } = require('electron');
const { createLinkHost } = require('./link-host');
const path = require('path'), fs = require('fs'), cp = require('child_process'), http = require('http'), crypto = require('crypto');
const si = require('systeminformation');
// Portable builds set PORTABLE_EXECUTABLE_DIR: keep app data next to the .exe when writable.
const PORTABLE_DIR = (() => {
  const raw = process.env.PORTABLE_EXECUTABLE_DIR;
  if (!raw) return null;
  try {
    const d = path.join(raw, 'ESMAIRO-Hub-Data');
    fs.mkdirSync(d, { recursive: true });
    const probe = path.join(d, '.write-test');
    fs.writeFileSync(probe, '');
    fs.unlinkSync(probe);
    return d;
  } catch { return null; }
})();
if (PORTABLE_DIR) app.setPath('userData', PORTABLE_DIR);
if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch('disable-features', 'Translate,MediaRouter,AutofillServerCommunication,OptimizationHints');
app.commandLine.appendSwitch('disable-component-update'); app.commandLine.appendSwitch('no-pings'); app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win, tray, quitting = false, toTray = true, timer = null, busy = false, interval = 4000;
const U = () => app.getPath('userData');
const F = () => path.join(U(), 'esmiro-data.json');
const log = m => { try { fs.appendFileSync(path.join(U(), 'esmiro.log'), `${new Date().toISOString()} ${m}\n`); } catch {} };
const E = process.env;
const env = s => String(s || '').replace(/%([^%]+)%/g, (m, k) => E[k] || m);
const PF = E.ProgramFiles || 'C:\\Program Files', PF86 = E['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
const LA = E.LOCALAPPDATA || '', RA = E.APPDATA || '';

const POP = [
  { id: 'telegram', re: /^telegram/i, name: 'Telegram', c: '#27a7e7', l: 'T', exe: [RA + '\\Telegram Desktop\\Telegram.exe'], url: 'https://web.telegram.org' },
  { id: 'instagram', re: /^instagram/i, name: 'Instagram', c: '#e1306c', l: 'I', url: 'https://www.instagram.com' },
  { id: 'spotify', re: /^spotify/i, name: 'Spotify', c: '#1db954', l: 'S', exe: [RA + '\\Spotify\\Spotify.exe'], url: 'https://open.spotify.com' },
  { id: 'discord', re: /^discord/i, name: 'Discord', c: '#5865f2', l: 'D', exe: [LA + '\\Discord\\Update.exe'], args: ['--processStart', 'Discord.exe'], url: 'https://discord.com/app' },
  { id: 'whatsapp', re: /^whatsapp/i, name: 'WhatsApp', c: '#25d366', l: 'W', exe: [LA + '\\WhatsApp\\WhatsApp.exe'], url: 'https://web.whatsapp.com' },
  { id: 'youtube', re: /^youtube/i, name: 'YouTube', c: '#ff0000', l: 'Y', url: 'https://www.youtube.com' },
  { id: 'steam', re: /^steam$/i, name: 'Steam', c: '#1b2838', l: 'S', exe: [PF86 + '\\Steam\\steam.exe', PF + '\\Steam\\steam.exe'], url: 'https://store.steampowered.com' },
  { id: 'epic', re: /epic games launcher/i, name: 'Epic Games', c: '#2a2a2a', l: 'E', exe: [PF86 + '\\Epic Games\\Launcher\\Portal\\Binaries\\Win32\\EpicGamesLauncher.exe', PF + '\\Epic Games\\Launcher\\Portal\\Binaries\\Win64\\EpicGamesLauncher.exe'], url: 'https://store.epicgames.com' },
  { id: 'chrome', re: /^google chrome$/i, name: 'Google Chrome', c: '#4285f4', l: 'C', exe: [PF + '\\Google\\Chrome\\Application\\chrome.exe', PF86 + '\\Google\\Chrome\\Application\\chrome.exe', LA + '\\Google\\Chrome\\Application\\chrome.exe'], url: 'https://www.google.com/chrome' },
  { id: 'edge', re: /^microsoft edge$/i, name: 'Microsoft Edge', c: '#0f7ed8', l: 'E', exe: [PF86 + '\\Microsoft\\Edge\\Application\\msedge.exe', PF + '\\Microsoft\\Edge\\Application\\msedge.exe'], url: 'https://www.microsoft.com/edge' }
];
const found = p => (p.exe || []).find(x => fs.existsSync(x));

const run = (cmd, args = [], opt = {}) => new Promise(res => {
  try {
    const c = cp.spawn(cmd, args, { detached: true, stdio: 'ignore', ...opt });
    c.once('error', e => res({ ok: false, error: e.message }));
    c.once('spawn', () => { c.unref(); res({ ok: true }); });
  } catch (e) { res({ ok: false, error: e.message }); }
});
const ext = u => shell.openExternal(u).then(() => ({ ok: true }), e => ({ ok: false, error: String(e) }));
const SYS = {
  thispc: () => run('explorer.exe', ['shell:MyComputerFolder']),
  recycle: () => run('explorer.exe', ['shell:RecycleBinFolder']),
  control: () => run('control.exe'),
  settings: () => ext('ms-settings:'),
  store: () => ext('ms-windows-store:'),
  xbox: () => ext('xbox:'),
  explorer: () => run('explorer.exe'),
  taskmgr: () => run('taskmgr.exe'),
  terminal: () => run('wt.exe'),
  cmd: () => run('cmd.exe', ['/c', 'start', 'cmd.exe']),
  powershell: () => run('cmd.exe', ['/c', 'start', 'powershell.exe']),
  devmgr: () => run('mmc.exe', ['devmgmt.msc']),
  network: () => ext('ms-settings:network')
};

ipcMain.handle('launch', async (_, it) => {
  try {
    if (it.type === 'system') { const f = SYS[it.id.slice(4)]; return f ? await f() : { ok: false, error: 'unknown' }; }
    if (it.type === 'popular') {
      const p = POP.find(x => 'pop:' + x.id === it.id); if (!p) return { ok: false, error: 'unknown' };
      await loadStart(); const r = resolve(p);
      if (r.via === 'exe') return await run(r.exe, p.args || []);
      if (r.via === 'store') return await run('explorer.exe', ['shell:AppsFolder\\' + r.appid]);
      return { ...(await ext(p.url)), web: true };
    }
    if (it.type === 'store') return await run('explorer.exe', ['shell:AppsFolder\\' + it.path]);
    if (it.type === 'url' || it.type === 'web') return await ext(it.path);
    if (it.type === 'cmd') return await run('cmd.exe', ['/c', 'start "" ' + it.path], { windowsVerbatimArguments: true, windowsHide: true });
    if (!fs.existsSync(it.path)) return { ok: false, error: 'missing' };
    const r = await shell.openPath(it.path);
    return r ? { ok: false, error: r } : { ok: true };
  } catch (e) { log(e.stack); return { ok: false, error: e.message }; }
});
ipcMain.handle('path:info', (_, p) => {
  p = env(String(p || '').trim().replace(/^"|"$/g, ''));
  try {
    if (/^https?:\/\//i.test(p)) return { kind: 'url', path: p, name: new URL(p).hostname.replace(/^www\./, '') };
    try { const s = fs.statSync(p); return { kind: s.isDirectory() ? 'folder' : 'app', path: p, name: path.basename(p, path.extname(p)) || p }; } catch {}
    if (/^[a-z][a-z0-9+.-]{2,}:/i.test(p)) return { kind: 'url', path: p, name: p.split(':')[0] };
    if (p && !/[\\/]/.test(p) && cp.spawnSync('where.exe', [p.split(' ')[0]]).status === 0) return { kind: 'cmd', path: p, name: p.split(' ')[0] };
  } catch (e) { log(e.message); }
  return { kind: null, path: p };
});
ipcMain.handle('icon', async (_, p) => {
  try {
    p = env(p); let tgt = p;
    if (/\.lnk$/i.test(p)) { try { const l = shell.readShortcutLink(p); if (l.icon && /\.(ico|exe)$/i.test(l.icon) && !l.iconIndex && fs.existsSync(env(l.icon))) tgt = env(l.icon); else if (l.target) tgt = env(l.target); } catch {} }
    // Shell icons are more reliable than document thumbnails for applications and shortcuts.
    let i = null; try { i = await app.getFileIcon(tgt, { size: 'large' }); } catch {}
    if (!i || i.isEmpty()) { try { i = await nativeImage.createThumbnailFromPath(tgt, { width: 256, height: 256 }); } catch {} }
    if (!i) return null;
    return i.isEmpty() ? null : i.toDataURL();
  } catch { return null; }
});
ipcMain.handle('pick', async (_, k) => {
  const o = {
    files: { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Apps', extensions: ['exe', 'lnk', 'bat', 'cmd', 'msi', 'url'] }, { name: 'All', extensions: ['*'] }] },
    folder: { properties: ['openDirectory', 'multiSelections'] },
    image: { properties: ['openFile'], filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'ico', 'svg', 'webp'] }] },
    video: { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Video', extensions: MEDIA.video.map(x => x.slice(1)) }] },
    audio: { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Audio', extensions: MEDIA.music.map(x => x.slice(1)) }] },
    sub: { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Subtitles', extensions: ['srt', 'vtt', 'ass', 'ssa'] }] }
  }[k];
  const r = await dialog.showOpenDialog(win, o); if (r.canceled) return null;
  if (k === 'image') {
    const f = r.filePaths[0], e = path.extname(f).slice(1).toLowerCase();
    const mime = e === 'svg' ? 'image/svg+xml' : e === 'ico' ? 'image/x-icon' : 'image/' + (e === 'jpg' ? 'jpeg' : e);
    return `data:${mime};base64,` + fs.readFileSync(f).toString('base64');
  }
  return r.filePaths;
});
ipcMain.handle('data:load', () => {
  try { return JSON.parse(fs.readFileSync(F(), 'utf8')); }
  catch (e) { if (fs.existsSync(F())) try { fs.copyFileSync(F(), F() + '.corrupt'); } catch {} return null; }
});
ipcMain.handle('data:save', (_, d) => {
  try {
    if (!licState.licensed && d) {
      let prevApps = 0, prevGroups = 0;
      try {
        const prev = JSON.parse(fs.readFileSync(F(), 'utf8'));
        if (prev && Array.isArray(prev.items)) {
          prevApps = prev.items.filter(x => x && typeof x.id === 'string' && x.id.startsWith('u:')).length;
        }
        if (prev && Array.isArray(prev.widgets)) {
          prevGroups = prev.widgets.filter(w => w && w.kind === 'group').length;
        }
      } catch {}
      if (Array.isArray(d.items)) {
        const limit = Math.max(FREE_MAX_APPS, prevApps);
        let seen = 0;
        d = {
          ...d,
          items: d.items.filter(x => {
            if (!x || typeof x.id !== 'string' || !x.id.startsWith('u:')) return true;
            seen += 1;
            return seen <= limit;
          }),
        };
      }
      if (Array.isArray(d.widgets)) {
        const gLimit = Math.max(FREE_MAX_GROUPS, prevGroups);
        let gSeen = 0;
        d = {
          ...d,
          widgets: d.widgets.filter(w => {
            if (!w || w.kind !== 'group') return true;
            gSeen += 1;
            return gSeen <= gLimit;
          }),
        };
      }
      if (Array.isArray(d.customTabs) && d.customTabs.length > 0) {
        d = { ...d, customTabs: [] };
      }
    }
    const t = F() + '.tmp';
    fs.writeFileSync(t, JSON.stringify(d));
    fs.renameSync(t, F());
    return true;
  } catch (e) { log(e.message); return false; }
});
ipcMain.handle('json:open', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
  if (r.canceled) return null;
  try { return JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8')); } catch { return { __error: 1 }; }
});
ipcMain.handle('json:save', async (_, d) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: 'esmiro-hub-backup.json' });
  if (r.canceled) return false; fs.writeFileSync(r.filePath, JSON.stringify(d, null, 2)); return true;
});
ipcMain.handle('prefs', (_, p) => { toTray = !!p.tray; app.setLoginItemSettings({ openAtLogin: !!p.autostart }); return true; });
ipcMain.handle('opendate', () => ext('ms-settings:dateandtime'));
// ---- Windows selectable Launcher mode (app | autostart | shell via per-user HKCU Winlogon\Shell — zero admin needed, 100% reversible!) ----
const SHELL_REG_KEY = 'HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Winlogon';
function readWinShellReg() {
  return new Promise(resolve => {
    if (process.platform !== 'win32') return resolve('');
    cp.execFile('reg.exe', ['query', SHELL_REG_KEY, '/v', 'Shell'], { windowsHide: true }, (err, out) => {
      if (err || !out) return resolve('');
      const m = String(out).match(/Shell\s+REG_SZ\s+(.+)/i);
      resolve(m ? m[1].trim() : '');
    });
  });
}
ipcMain.handle('launcher:get-mode', async () => {
  if (process.platform !== 'win32') return { mode: 'app', platform: process.platform, isDefault: false, customShell: '' };
  const sh = await readWinShellReg();
  const exe = process.execPath.toLowerCase();
  const isShell = !!(sh && sh.toLowerCase().includes(exe));
  const login = app.getLoginItemSettings ? !!app.getLoginItemSettings().openAtLogin : false;
  return { mode: isShell ? 'shell' : login ? 'autostart' : 'app', platform: 'win32', isDefault: isShell, customShell: sh };
});
ipcMain.handle('launcher:set-mode', async (_, mode) => {
  if (process.platform !== 'win32') return { ok: false, error: 'win_only' };
  const m = String(mode || 'app');
  if (m === 'shell') {
    if (!app.isPackaged) return { ok: false, error: 'dev_mode' };
    const val = `"${process.execPath}"`;
    app.setLoginItemSettings({ openAtLogin: false });
    return await new Promise(resolve => {
      cp.execFile('reg.exe', ['add', SHELL_REG_KEY, '/v', 'Shell', '/t', 'REG_SZ', '/d', val, '/f'], { windowsHide: true }, err => {
        resolve(err ? { ok: false, error: err.message } : { ok: true, mode: 'shell' });
      });
    });
  }
  await new Promise(resolve => {
    cp.execFile('reg.exe', ['delete', SHELL_REG_KEY, '/v', 'Shell', '/f'], { windowsHide: true }, () => resolve());
  });
  app.setLoginItemSettings({ openAtLogin: m === 'autostart' });
  return { ok: true, mode: m === 'autostart' ? 'autostart' : 'app' };
});
ipcMain.handle('launcher:open-explorer', () => {
  try { if (process.platform === 'win32') cp.spawn('explorer.exe', [], { detached: true, stdio: 'ignore' }).unref(); return { ok: true }; }
  catch (e) { return { ok: false, error: String(e) }; }
});
ipcMain.handle('app:title', (_, title) => { const t = String(title || 'ESMAIRO Hub').trim() || 'ESMAIRO Hub'; if (win && !win.isDestroyed()) win.setTitle(t); if (tray) { try { tray.setToolTip(t); } catch {} } return true; });

// ---- hardware monitor ----
ipcMain.handle('mon:static', async () => {
  const g = await si.graphics().catch(() => null);
  return { cpu: (require('os').cpus()[0] || {}).model || null, gpu: g && g.controllers[0] ? g.controllers[0].model : null };
});
const num = v => (typeof v === 'number' && isFinite(v) ? v : null);
const os = require('os');
let sens = { cpu: 1, gpu: 1, ram: 1, disk: 1, net: 1 }, prevCpu = null, cache = { t: null, d: [], g: null, n: null, io: null }, tk = 0;
function cpuLoad() { const c = os.cpus(); let idle = 0, tot = 0; c.forEach(x => { for (const k in x.times) tot += x.times[k]; idle += x.times.idle; }); const r = prevCpu ? (1 - (idle - prevCpu.idle) / Math.max(1, tot - prevCpu.tot)) * 100 : null; prevCpu = { idle, tot }; return r; }
async function sample() {
  if (busy || !win || !win.isVisible() || win.isMinimized()) return;
  const T = tk++;
  busy = true;
  try {
    const ok = p => p.catch(() => null);
    if (sens.cpu && T % 4 === 0) { const t = await ok(si.cpuTemperature()); cache.t = t ? num(t.main) : null; }
    if (T % 12 === 0) { const bt = await ok(si.battery()); cache.b = bt && bt.hasBattery ? { pct: num(bt.percent), charging: !!bt.isCharging, temp: num(bt.temperature) } : null; }
    if (sens.disk && T % 24 === 0) { const d = await ok(si.fsSize()); if (Array.isArray(d)) cache.d = d.filter(x => x.size > 0).map(x => ({ mount: x.mount, size: x.size, used: x.used })); }
    if (sens.disk && T % 4 === 0) { const io = await ok(si.fsStats()); cache.io = io ? { r: num(io.rx_sec), w: num(io.wx_sec) } : null; }
    if (sens.net && T % 4 === 0) { const n = await ok(si.networkStats()); if (Array.isArray(n)) cache.n = { d: n.reduce((a, x) => a + (num(x.rx_sec) || 0), 0), u: n.reduce((a, x) => a + (num(x.tx_sec) || 0), 0) }; }
    if (sens.gpu && T % 6 === 0) { const g = await ok(si.graphics()); const c = g && g.controllers && g.controllers[0]; cache.g = c ? { load: num(c.utilizationGpu), temp: num(c.temperatureGpu), vu: num(c.memoryUsed), vt: num(c.memoryTotal) } : null; }
    const tm = os.totalmem(), fm = os.freemem();
    const tList = [cache.t, cache.g && cache.g.temp, cache.b && cache.b.temp].filter(v => typeof v === 'number' && v > 0 && v < 125);
    const overallT = tList.length ? Math.max(...tList) : null;
    win.webContents.send('mon', { cpu: sens.cpu ? cpuLoad() : null, cpuT: cache.t, overallT, batt: cache.b || null, ram: sens.ram ? { total: tm, used: tm - fm, avail: fm } : null, disk: cache.d, io: cache.io, net: cache.n, gpu: cache.g });
  } catch (e) { log('mon ' + e.message); } finally { busy = false; }
}
ipcMain.handle('mon:cfg', (_, ms, s) => { interval = Math.max(5000, ms | 0); if (s) sens = { ...sens, ...s }; clearInterval(timer); timer = setInterval(() => { if (!win || win.isDestroyed() || !win.isVisible() || win.isMinimized()) return; sample(); }, interval); if (win && win.isVisible() && !win.isMinimized()) sample(); return true; });
ipcMain.handle('notify:show', (_, title, body) => { try { if (Notification.isSupported()) new Notification({ title: String(title || 'ESMAIRO Hub').slice(0, 120), body: String(body || '').slice(0, 260) }).show(); return true; } catch { return false; } });

// ---------- media helpers (fast async scan, cached probe, lazy subs, VLC-grade audio track switch, lyrics) ----------
const MEDIA = {
  video: ['.mp4', '.mkv', '.webm', '.avi', '.mov', '.m4v', '.wmv', '.ts', '.mpg', '.mpeg', '.flv', '.vob', '.3gp', '.ogv', '.asf', '.m2ts', '.mts'],
  music: ['.mp3', '.flac', '.wav', '.ogg', '.m4a', '.aac', '.opus', '.wma', '.aiff', '.aif', '.alac', '.ac3', '.eac3', '.dts', '.ape', '.wv', '.mka', '.amr', '.mp2', '.mp1', '.weba', '.caf', '.tta', '.mpc', '.tak']
};
const MEDIA_SET = { video: new Set(MEDIA.video), music: new Set(MEDIA.music) };
const SUB_EXTS = new Set(['.srt', '.vtt', '.ass', '.ssa']);
const TXT_SUB_CODECS = new Set(['subrip', 'ass', 'ssa', 'mov_text', 'webvtt', 'text', 'srt']);
const LANG_NAMES = {
  fa: 'فارسی (Persian)', fas: 'فارسی (Persian)', per: 'فارسی (Persian)',
  en: 'English', eng: 'English',
  ar: 'العربية (Arabic)', ara: 'العربية (Arabic)',
  fr: 'Français', fra: 'Français', fre: 'Français',
  de: 'Deutsch', deu: 'Deutsch', ger: 'Deutsch',
  es: 'Español', spa: 'Español',
  ru: 'Русский', rus: 'Русский',
  tr: 'Türkçe', tur: 'Türkçe',
  ja: '日本語', jpn: '日本語',
  ko: '한국어', kor: '한국어',
  zh: '中文', zho: '中文', chi: '中文',
  hi: 'हिन्दी', hin: 'हिन्दी',
  it: 'Italiano', ita: 'Italiano',
  pt: 'Português', por: 'Português',
  und: 'Default / Undetermined',
};
let FF = null;
try { FF = require('@ffmpeg-installer/ffmpeg').path.replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep); if (!fs.existsSync(FF)) FF = null; } catch (e) { log('ffmpeg ' + e.message); }
const ff = (args, timeoutMs = 15000) => new Promise(res => {
  if (!FF) return res({ code: -1, err: 'noffmpeg' });
  let err = '', done = false;
  const c = cp.spawn(FF, args, { windowsHide: true });
  const tm = setTimeout(() => { if (!done) { done = true; try { c.kill('SIGKILL'); } catch {} res({ code: -2, err: 'timeout' }); } }, timeoutMs);
  c.stderr.on('data', d => { if (err.length < 200000) err += d; });
  c.on('error', e => { if (!done) { done = true; clearTimeout(tm); res({ code: -1, err: e.message }); } });
  c.on('close', code => { if (!done) { done = true; clearTimeout(tm); res({ code, err }); } });
});
const readText = f => { const b = fs.readFileSync(f); let s = b.toString('utf8'); if (s.includes('\uFFFD')) { try { s = new TextDecoder('windows-1256').decode(b); } catch {} } return s.replace(/^\uFEFF/, ''); };
const guessLang = f => { const m = f.match(/\.(fa|per|fas|ar|ara|en|eng|tr|tur|ru|rus|fr|de|es|ja|ko)\.[a-z]+$/i); return m ? m[1].toLowerCase() : ''; };
async function subToVtt(f) {
  const e = path.extname(f).toLowerCase(), s = readText(f);
  if (e === '.vtt') return s;
  if (e === '.srt') return 'WEBVTT\n\n' + s.replace(/\r/g, '').replace(/(\d+:\d+:\d+),(\d+)/g, '$1.$2');
  if (!FF) return null;
  const tmp = fs.mkdtempSync(path.join(app.getPath('temp'), 'sen-')), i = path.join(tmp, 'in' + e), o = path.join(tmp, 'o.vtt');
  fs.writeFileSync(i, s); await ff(['-hide_banner', '-nostdin', '-y', '-i', i, '-f', 'webvtt', o], 15000);
  let v = null; try { v = fs.readFileSync(o, 'utf8'); } catch {} try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} return v;
}

const probeCache = new Map();
const subCache = new Map();
const cacheKeyOf = file => { try { const st = fs.statSync(file); return `${file}|${st.size}|${st.mtimeMs}`; } catch { return file; } };
const setBounded = (map, k, v, max = 300) => {
  if (map.size >= max) { const first = map.keys().next().value; if (first !== undefined) map.delete(first); }
  map.set(k, v);
};
const prettyLang = code => { const c = String(code || '').toLowerCase(); return LANG_NAMES[c] || (c ? c.toUpperCase() : ''); };
const parseDurationSec = err => {
  const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(err || '');
  return m ? (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]) : 0;
};
function parseStreams(err) {
  const lines = String(err || '').split(/\r?\n/);
  const audio = [], subs = [];
  let cur = null;
  for (const line of lines) {
    const sm = /^\s*Stream #0:(\d+)(?:\[[^\]]*\])?(?:\(([^)]*)\))?:\s*(Audio|Subtitle|Video):\s*([^,\s]+)(.*)$/i.exec(line);
    if (sm) {
      const idx = +sm[1], lang = (sm[2] || '').toLowerCase(), kind = sm[3].toLowerCase(), codec = sm[4].toLowerCase(), rest = sm[5] || '';
      if (kind === 'audio') {
        const chMatch = /\b(mono|stereo|[0-9]+\.[0-9]+|[0-9]+ channels)\b/i.exec(rest);
        const def = /\(default\)/i.test(rest);
        cur = { idx, kind, lang, codec, channels: chMatch ? chMatch[1] : '', isDefault: def, title: '' };
        audio.push(cur);
      } else if (kind === 'subtitle') {
        const def = /\(default\)/i.test(rest);
        cur = { idx, kind, lang, codec, isDefault: def, title: '' };
        subs.push(cur);
      } else {
        cur = null;
      }
      continue;
    }
    if (cur) {
      if (/^\s*(?:Metadata:|title\s*:)/i.test(line)) {
        const tm = /^\s*title\s*:\s*(.+)$/i.exec(line);
        if (tm && !cur.title) cur.title = tm[1].trim().slice(0, 80);
      } else if (/^\s*(?:Output|Press|At least|Input|Chapter)/i.test(line)) {
        cur = null;
      }
    }
  }
  const fmtAudio = audio.map((a, n) => {
    const lp = prettyLang(a.lang);
    const parts = [a.title, lp || (!a.title ? `Track ${n + 1}` : ''), [a.codec, a.channels].filter(Boolean).join(' ')].filter(Boolean);
    return { ...a, order: n, label: `#${n + 1} · ${parts.join(' · ')}` };
  });
  const textSubs = subs.filter(s => TXT_SUB_CODECS.has(s.codec)).map((s, n) => {
    const lp = prettyLang(s.lang);
    const parts = [s.title, lp || 'und', s.codec].filter(Boolean);
    return { ...s, order: n, label: `#${n + 1} · ${parts.join(' · ')}` };
  });
  return { audio: fmtAudio, subs: textSubs, skippedSubs: subs.length - textSubs.length };
}

async function probeMedia(file) {
  const ck = cacheKeyOf(file);
  if (probeCache.has(ck)) return probeCache.get(ck);
  const out = { ffmpeg: !!FF, duration: 0, audio: [], subs: [], sidecars: [], skipped: 0 };
  try {
    const dir = path.dirname(file), base = path.basename(file, path.extname(file)).toLowerCase();
    const entries = await fs.promises.readdir(dir);
    for (const f of entries) {
      const extn = path.extname(f).toLowerCase();
      if (SUB_EXTS.has(extn) && f.toLowerCase().startsWith(base)) {
        out.sidecars.push({ file: path.join(dir, f), label: f, lang: guessLang(f) });
      }
    }
  } catch (e) { log('probe sidecar ' + e.message); }
  if (FF) {
    try {
      const info = await ff(['-hide_banner', '-i', file], 12000);
      out.duration = parseDurationSec(info.err);
      const parsed = parseStreams(info.err);
      out.audio = parsed.audio;
      out.subs = parsed.subs;
      out.skipped = parsed.skippedSubs;
    } catch (e) { log('probe ff ' + e.message); }
  }
  setBounded(probeCache, ck, out, 250);
  return out;
}

ipcMain.handle('media:probe', (_, file) => probeMedia(file));
ipcMain.handle('media:subfile', async (_, f) => { try { return { label: path.basename(f), lang: guessLang(f), vtt: await subToVtt(f) }; } catch (e) { log(e.message); return null; } });
ipcMain.handle('media:sub-extract', async (_, file, streamIdx) => {
  if (!FF) return null;
  const ck = `${cacheKeyOf(file)}#s${streamIdx}`;
  if (subCache.has(ck)) return subCache.get(ck);
  const tmp = fs.mkdtempSync(path.join(app.getPath('temp'), 'sen-'));
  const outVtt = path.join(tmp, 'sub.vtt');
  try {
    await ff(['-hide_banner', '-nostdin', '-y', '-i', file, '-map', '0:' + (streamIdx | 0), '-f', 'webvtt', outVtt], 25000);
    if (fs.existsSync(outVtt)) {
      const vtt = fs.readFileSync(outVtt, 'utf8');
      setBounded(subCache, ck, vtt, 80);
      return vtt;
    }
  } catch (e) { log('sub-extract ' + e.message); }
  finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} }
  return null;
});
ipcMain.handle('media:subs', async (_, file) => {
  const p = await probeMedia(file);
  const tracks = [];
  for (const s of p.sidecars) {
    try { const v = await subToVtt(s.file); if (v) tracks.push({ label: s.label, lang: s.lang, vtt: v }); } catch {}
  }
  return { tracks, embedded: p.subs, ffmpeg: p.ffmpeg, skipped: p.skipped };
});

// Local loopback HTTP streaming server for instant VLC-style embedded multi-audio track switching
// AND universal FFmpeg codec fallback for unsupported audio/video formats (WMA, ALAC, AC3, DTS, APE, AIFF, HEVC, AVI, etc.)
let streamServer = null, streamPort = 0, streamServerPromise = null, _ffEnc = null;
const streamSessions = new Map();
const streamEpoch = {music:0, video:0};
function killStreamProc(owner) {
  for (const key of owner ? [owner] : ['music','video']) {
    const entry = streamSessions.get(key);
    if (entry?.proc) { try { entry.proc.kill('SIGKILL'); } catch {} entry.proc = null; }
  }
}
function stopStream(owner) {
  for (const key of owner ? [owner] : ['music','video']) {
    streamEpoch[key]++; killStreamProc(key); streamSessions.delete(key);
  }
}
function detectFfEncoders() {
  if (_ffEnc) return _ffEnc;
  const info = { mp3: false, aac: true, h264: false, pcm: true };
  if (!FF) return (_ffEnc = info);
  try {
    const out = cp.execFileSync(FF, ['-hide_banner', '-encoders'], { encoding: 'utf8', timeout: 5000, windowsHide: true });
    info.mp3 = /\blibmp3lame\b/.test(out);
    info.aac = /\baac\b/.test(out);
    info.h264 = /\blibx264\b/.test(out);
  } catch {}
  return (_ffEnc = info);
}
function ensureStreamServer() {
  if (streamServer && streamPort) return Promise.resolve(streamPort);
  if (streamServerPromise) return streamServerPromise;
  streamServerPromise = new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      try {
        const u = new URL(req.url || '/', 'http://127.0.0.1');
        const m = /^\/s\/([a-f0-9]+)$/.exec(u.pathname);
        const cfg = m && [...streamSessions.values()].find(x => x.token === m[1]);
        if (!cfg) { res.statusCode = 403; res.end('Forbidden'); return; }
        const enc = detectFfEncoders();
        const mode = cfg.mode || 'video-audio';
        const isAudio = mode === 'audio';
        const useMp3 = isAudio && enc.mp3;
        const useWav = isAudio && !enc.mp3 && !enc.aac;
        const contentType = isAudio ? (useMp3 ? 'audio/mpeg' : (useWav ? 'audio/wav' : 'audio/mp4')) : 'video/mp4';

        if (req.method === 'HEAD') {
          res.statusCode = 200;
          res.setHeader('Content-Type', contentType);
          res.setHeader('Accept-Ranges', 'none');
          res.setHeader('Cache-Control', 'no-store');
          res.end();
          return;
        }

        const tSec = Math.max(0, Number(u.searchParams.get('t') ?? cfg.startSec) || 0);
        killStreamProc(cfg.owner);

        let args = ['-hide_banner', '-nostdin', '-loglevel', 'error', '-ignore_unknown'];
        if (tSec > 0.25) args.push('-ss', tSec.toFixed(2));
        args.push('-i', cfg.file);

        if (isAudio) {
          const aMap = cfg.audioIdx >= 0 ? `0:${cfg.audioIdx}` : '0:a:0';
          args.push('-map', aMap, '-vn', '-sn', '-dn', '-ac', '2', '-ar', '44100');
          if (useMp3) {
            args.push('-c:a', 'libmp3lame', '-b:a', '256k', '-f', 'mp3', 'pipe:1');
          } else if (useWav) {
            args.push('-c:a', 'pcm_s16le', '-f', 'wav', 'pipe:1');
          } else {
            args.push('-c:a', 'aac', '-b:a', '192k', '-movflags', 'frag_keyframe+empty_moov+default_base_moof', '-f', 'mp4', 'pipe:1');
          }
        } else if (mode === 'video-compat') {
          if (!enc.h264) {
            res.statusCode = 501;
            res.end('h264 encoder unavailable');
            return;
          }
          const aMap = cfg.audioIdx >= 0 ? `0:${cfg.audioIdx}` : '0:a:0?';
          args.push(
            '-map', '0:v:0',
            '-map', aMap,
            '-c:v', 'libx264',
            '-preset', 'ultrafast',
            '-tune', 'zerolatency',
            '-pix_fmt', 'yuv420p',
            '-crf', '23',
            '-c:a', 'aac',
            '-ac', '2',
            '-b:a', '192k',
            '-sn', '-dn',
            '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
            '-f', 'mp4',
            'pipe:1'
          );
        } else {
          args.push(
            '-map', '0:v:0',
            '-map', `0:${cfg.audioIdx >= 0 ? cfg.audioIdx : 'a:0?'}`,
            '-c:v', 'copy',
            '-c:a', 'aac',
            '-ac', '2',
            '-b:a', '192k',
            '-sn', '-dn',
            '-movflags', 'frag_keyframe+empty_moov+default_base_moof',
            '-f', 'mp4',
            'pipe:1'
          );
        }

        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        res.setHeader('Accept-Ranges', 'none');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Connection', 'close');

        const proc = cp.spawn(FF, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
        cfg.proc = proc;
        let errTxt = '';
        proc.stderr.on('data', d => { if (errTxt.length < 4000) errTxt += d; });
        proc.stdout.pipe(res);
        proc.on('error', () => { try { if (!res.headersSent) res.statusCode = 500; res.end(); } catch {} });
        proc.on('close', code => {
          if (cfg.proc === proc) cfg.proc = null;
          if (code !== 0 && code !== null && errTxt) log('stream ff exit ' + code + ': ' + errTxt.slice(0, 300));
          try { if (!res.writableEnded) res.end(); } catch {}
        });
        req.on('close', () => {
          if (cfg.proc === proc) killStreamProc(cfg.owner);
        });
      } catch (e) {
        log('stream srv ' + e.message);
        try { res.statusCode = 500; res.end(); } catch {}
      }
    });
    srv.on('error', err => { streamServerPromise = null; reject(err); });
    srv.listen(0, '127.0.0.1', () => {
      streamServer = srv;
      streamPort = srv.address().port;
      resolve(streamPort);
    });
  });
  return streamServerPromise;
}
ipcMain.handle('media:stream-start', async (_, file, audioIdx = -1, startSec = 0, opts = {}) => {
  if (!FF) return { ok: false, error: 'noffmpeg' };
  try {
    if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) return { ok: false, error: 'missing' };
    const mode = (opts && typeof opts === 'object' && (opts.mode === 'audio' || opts.mode === 'video-compat' || opts.mode === 'video-audio'))
      ? opts.mode
      : 'video-audio';
    const enc = detectFfEncoders();
    if (mode === 'video-compat' && !enc.h264) return { ok: false, error: 'noh264' };
    const owner = mode === 'audio' ? 'music' : 'video';
    stopStream(owner); const epoch = streamEpoch[owner];
    const port = await ensureStreamServer();
    if (streamEpoch[owner] !== epoch) return {ok:false,error:'cancelled'};
    const token = crypto.randomBytes(16).toString('hex');
    const sec = Math.max(0, Number(startSec) || 0);
    const aIdx = Number.isInteger(audioIdx) ? audioIdx : -1;
    streamSessions.set(owner, { owner, token, file, audioIdx: aIdx, startSec: sec, mode, proc:null });
    const p = await probeMedia(file);
    if (streamEpoch[owner] !== epoch) return {ok:false,error:'cancelled'};
    return {
      ok: true,
      mode,
      url: `http://127.0.0.1:${port}/s/${token}?t=${sec.toFixed(2)}`,
      offset: sec,
      duration: p.duration || 0,
    };
  } catch (e) {
    log('stream-start ' + e.message);
    return { ok: false, error: e.message };
  }
});
ipcMain.handle('media:stream-stop', (_, owner) => { if (owner != null && !['music','video'].includes(owner)) return false; stopStream(owner); return true; });
ipcMain.handle('media:pick-ext-audio', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Audio', extensions: ['mp3', 'm4a', 'aac', 'ogg', 'opus', 'wav', 'flac', 'ac3', 'eac3'] }] });
  return r.canceled ? null : r.filePaths[0];
});

// Async non-blocking recursive folder scanner (up to depth 8, 10,000 files)
ipcMain.handle('media:scan', async (_, dir, kind) => {
  const exts = MEDIA_SET[kind];
  if (!exts) return [];
  const out = [], maxFiles = 10000, maxDepth = 8;
  const walk = async (d, depth) => {
    if (depth > maxDepth || out.length >= maxFiles) return;
    let ents = [];
    try { ents = await fs.promises.readdir(d, { withFileTypes: true }); } catch { return; }
    ents.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const subdirs = [];
    for (const e of ents) {
      if (out.length >= maxFiles) break;
      const p = path.join(d, e.name);
      if (e.isDirectory()) subdirs.push(p);
      else if (exts.has(path.extname(e.name).toLowerCase())) out.push(p);
    }
    for (const sd of subdirs) {
      if (out.length >= maxFiles) break;
      await walk(sd, depth + 1);
    }
  };
  await walk(dir, 0);
  return out;
});

// ---------- music lyrics storage (.lrc / .txt sidecar + user-saved JSON) ----------
const LYRICS_FILE = path.join(U(), 'esmiro-lyrics.json');
let lyricsMap = null;
const loadLyricsMap = () => {
  if (lyricsMap) return lyricsMap;
  try { lyricsMap = JSON.parse(fs.readFileSync(LYRICS_FILE, 'utf8')) || {}; } catch { lyricsMap = {}; }
  return lyricsMap;
};
const saveLyricsMap = () => {
  try {
    const tmp = LYRICS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(loadLyricsMap()));
    fs.renameSync(tmp, LYRICS_FILE);
    return true;
  } catch (e) { log('saveLyrics ' + e.message); return false; }
};
const normLyrKey = p => String(p || '').toLowerCase();
ipcMain.handle('lyrics:get', (_, file) => {
  const m = loadLyricsMap(), k = normLyrKey(file);
  if (m[k] && typeof m[k].text === 'string' && m[k].text.trim()) {
    return { text: m[k].text, source: 'saved', updatedAt: m[k].at || 0 };
  }
  try {
    const dir = path.dirname(file), base = path.basename(file, path.extname(file));
    for (const extn of ['.lrc', '.txt']) {
      const candidate = path.join(dir, base + extn);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const txt = readText(candidate);
        if (txt.trim()) return { text: txt, source: 'sidecar', file: candidate };
      }
    }
  } catch {}
  return { text: '', source: 'none' };
});
ipcMain.handle('lyrics:save', (_, file, text) => {
  const m = loadLyricsMap(), k = normLyrKey(file), clean = String(text || '').replace(/\r/g, '');
  if (!clean.trim()) delete m[k];
  else m[k] = { text: clean, at: Date.now() };
  return saveLyricsMap();
});
ipcMain.handle('lyrics:delete', (_, file) => {
  const m = loadLyricsMap();
  delete m[normLyrKey(file)];
  return saveLyricsMap();
});
ipcMain.handle('lyrics:pick', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Lyrics', extensions: ['lrc', 'txt'] }, { name: 'All', extensions: ['*'] }] });
  if (r.canceled) return null;
  try { return { name: path.basename(r.filePaths[0]), text: readText(r.filePaths[0]) }; } catch (e) { log('lyrics:pick ' + e.message); return null; }
});

// ---------- full factory reset (wipes ALL app data, folders list, lyrics, caches, sessions — never user's real media files) ----------
ipcMain.handle('app:factory-reset', async (_, includeLicense = false) => {
  try {
    stopStream();
    probeCache.clear();
    subCache.clear();
    lyricsMap = {};
    const files = [
      F(), F() + '.tmp', F() + '.corrupt',
      LYRICS_FILE, LYRICS_FILE + '.tmp',
      BRANDING_FILE,
      path.join(U(), 'gsync.json'),
      path.join(U(), 'email-vault.dat'), path.join(U(), 'email-vault.dat.tmp'),
      path.join(U(), 'downloads.json'),
      path.join(U(), 'esmiro.log'),
    ];
    if (includeLicense) {
      files.push(LICENSE_FILE);
      licState = { licensed: false, plan: null, expires: null, keyMasked: '', checkedAt: Date.now(), hardLock: false };
    }
    for (const f of files) {
      try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch {}
    }
    emailClient.forget();
    // Remove temporary extracted subtitle/audio folders
    try {
      const tmpRoot = app.getPath('temp');
      for (const name of fs.readdirSync(tmpRoot)) {
        if (name.startsWith('sen-')) {
          try { fs.rmSync(path.join(tmpRoot, name), { recursive: true, force: true }); } catch {}
        }
      }
    } catch {}
    // Clear webview & session caches/cookies/storage
    for (const s of [session.defaultSession, session.fromPartition('persist:sen-web'), session.fromPartition('sen-private')]) {
      try { await s.clearCache(); await s.clearStorageData(); } catch {}
    }
    if (includeLicense) broadcastLicense();
    return { ok: true, license: { ...licState, maxFreeApps: FREE_MAX_APPS } };
  } catch (e) {
    log('factory-reset ' + e.message);
    return { ok: false, error: e.message };
  }
});

// ---------- Start-menu / Microsoft Store apps ----------
const { session } = require('electron');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/' + process.versions.chrome + ' Safari/537.36';
require('./gsync')({ app, ipcMain, shell, safeStorage: require('electron').safeStorage, log });
const emailClient = require('./email-client').createEmailClient({directory:U(), safeStorage:require('electron').safeStorage, shell});
const mailResult = async fn => { try { return {ok:true, data:await fn()}; } catch (e) { return {ok:false, error:String(e.message || 'Email operation failed.')}; } };
ipcMain.handle('email:list', () => mailResult(() => emailClient.list()));
ipcMain.handle('email:connect', (_, provider, clientId) => mailResult(() => emailClient.connect(provider, clientId, provider === 'google' ? (process.env.ESMAIRO_GOOGLE_MAIL_CLIENT_SECRET || '') : '')));
ipcMain.handle('email:inbox', (_, id, folder, search) => mailResult(() => emailClient.inbox(id, folder, search)));
ipcMain.handle('email:message', (_, id, messageId) => mailResult(() => emailClient.message(id, messageId)));
ipcMain.handle('email:update-message', (_, id, messageId, action) => mailResult(() => emailClient.updateMessage(id, messageId, action)));
// Staged outgoing files are chosen in a native dialog, remain in the main
// process, and are scoped to a single account. Renderer cannot supply paths.
const mailOutgoingFiles = new Map();
const mailFileMeta = id => (mailOutgoingFiles.get(id) || []).map(f => ({id:f.id,name:f.name,size:f.bytes.length}));
ipcMain.handle('email:draft-get', (_, id) => mailResult(() => emailClient.draft(id)));
ipcMain.handle('email:draft-save', (_, id, draft) => mailResult(() => emailClient.saveDraft(id, draft)));
ipcMain.handle('email:files-list', (_, id) => mailResult(() => { if (!emailClient.list().some(a => a.id === id)) throw new Error('Email account not found.'); return mailFileMeta(id); }));
ipcMain.handle('email:files-pick', (_, id) => mailResult(async () => {
  if (!emailClient.list().some(a => a.id === id)) throw new Error('Email account not found.');
  const selection = await dialog.showOpenDialog(win, {properties:['openFile','multiSelections']});
  if (selection.canceled) return mailFileMeta(id);
  const next = (mailOutgoingFiles.get(id) || []).slice();
  if (next.length + selection.filePaths.length > 10) throw new Error('At most 10 attachments are allowed.');
  let total = next.reduce((n,f) => n + f.bytes.length, 0);
  for (const filePath of selection.filePaths) {
    const handle = await fs.promises.open(filePath, 'r');
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size > 2 * 1024 * 1024 - total) throw new Error('Attachments must be files totalling at most 2 MiB.');
      const bytes = Buffer.alloc(info.size + 1); let readBytes = 0;
      while (readBytes < bytes.length) {
        const result = await handle.read(bytes, readBytes, bytes.length - readBytes, readBytes);
        if (!result.bytesRead) break;
        readBytes += result.bytesRead;
      }
      if (readBytes !== info.size) throw new Error('Attachment changed while reading. Please select it again.');
      const name = path.basename(filePath).replace(/[\x00-\x1f\x7f/\\]/g,'_').slice(0,180) || 'attachment';
      total += info.size; next.push({id:crypto.randomUUID(),name,bytes:bytes.subarray(0, info.size)});
    } finally { await handle.close(); }
  }
  mailOutgoingFiles.set(id,next); return mailFileMeta(id);
}));
ipcMain.handle('email:files-remove', (_, id, fileId) => mailResult(() => {
  if (!emailClient.list().some(a => a.id === id)) throw new Error('Email account not found.');
  if (typeof fileId !== 'string') throw new Error('Invalid attachment.');
  mailOutgoingFiles.set(id,(mailOutgoingFiles.get(id) || []).filter(f => f.id !== fileId)); return mailFileMeta(id);
}));
ipcMain.handle('email:send', (_, id, draft) => mailResult(async () => {
  const result = await emailClient.send(id, draft, mailOutgoingFiles.get(id) || []);
  mailOutgoingFiles.delete(id);
  return result;
}));
ipcMain.handle('email:save-attachment', (_, id, messageId, attachmentId) => mailResult(async () => {
  const file = await emailClient.attachment(id, messageId, attachmentId);
  // Never use a provider filename as a path or overwrite an existing file.
  const name = file.name.replace(/[\\/<>:"|?*\x00-\x1f]/g, '_').replace(/[. ]+$/g, '').slice(0,180) || 'attachment';
  const result = await dialog.showSaveDialog(win, {defaultPath:name, properties:['showOverwriteConfirmation']});
  if (result.canceled || !result.filePath) return {saved:false};
  try { await fs.promises.writeFile(result.filePath, file.bytes, {flag:'wx'}); }
  catch (e) { if (e.code === 'EEXIST') throw new Error('File already exists; choose a different name.'); throw new Error('Could not save the attachment.'); }
  return {saved:true};
}));
ipcMain.handle('email:remove', (_, id) => mailResult(() => { const result=emailClient.remove(id); mailOutgoingFiles.delete(id); return result; }));

const dm = require('./dm')({ app, ipcMain, shell, clipboard: require('electron').clipboard, getWin: () => win, log, UA });
const psRun = (cmd, timeout = 25000) => new Promise(res => {
  try {
    const c = cp.spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8;' + cmd], { windowsHide: true });
    const bufs = [], tm = setTimeout(() => { try { c.kill(); } catch {} }, timeout);
    c.stdout.on('data', d => bufs.push(d)); c.on('error', () => { clearTimeout(tm); res(''); }); c.on('close', () => { clearTimeout(tm); res(Buffer.concat(bufs).toString('utf8').replace(/^\uFEFF/, '')); });
  } catch { res(''); }
});
let startApps = null, startP = null;
function loadStart() {
  if (!startP) startP = (async () => {
    const o = await psRun('Get-StartApps | ConvertTo-Json -Compress');
    try { let j = JSON.parse(o.trim() || '[]'); if (!Array.isArray(j)) j = [j]; startApps = j.filter(x => x && x.Name && x.AppID).map(x => ({ name: String(x.Name), id: String(x.AppID) })); } catch { startApps = []; }
    return startApps;
  })();
  return startP;
}
ipcMain.handle('apps:list', () => loadStart());
const startMatch = p => p.re && (startApps || []).find(a => p.re.test(a.name) && !/uninstall|remove/i.test(a.name));
const resolve = p => { const e = found(p); if (e) return { via: 'exe', exe: e }; const s = startMatch(p); if (s) return { via: 'store', appid: s.id }; return { via: 'web' }; };
ipcMain.handle('boot', () => ({ ua: UA, appVersion: app.getVersion(), branding: brandingState, pricing: pricingState, license: licState, maxFreeApps: FREE_MAX_APPS, maxFreeGroups: FREE_MAX_GROUPS, pop: POP.map(p => ({ id: 'pop:' + p.id, name: p.name, c: p.c, l: p.l, ...resolve(p) })) }));
let pkgMap = null;
async function pkgs() {
  if (pkgMap) return pkgMap; pkgMap = {};
  const o = await psRun('Get-AppxPackage | Select-Object PackageFamilyName,InstallLocation | ConvertTo-Json -Compress', 40000);
  try { let j = JSON.parse(o.trim() || '[]'); if (!Array.isArray(j)) j = [j]; j.forEach(x => { if (x && x.PackageFamilyName) pkgMap[x.PackageFamilyName.toLowerCase()] = x.InstallLocation; }); } catch {}
  return pkgMap;
}
function logoOf(dir, appId) {
  try {
    const mf = fs.readFileSync(path.join(dir, 'AppxManifest.xml'), 'utf8');
    const m = mf.match(new RegExp('<Application[^>]*Id="' + appId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[\\s\\S]*?</Application>', 'i')), blk = m ? m[0] : mf;
    const L = blk.match(/Square44x44Logo="([^"]+)"/) || blk.match(/Square150x150Logo="([^"]+)"/) || mf.match(/<Logo>([^<]+)<\/Logo>/); if (!L) return null;
    const rel = L[1].replace(/\\/g, '/'), base = path.basename(rel, path.extname(rel)), d = path.join(dir, path.dirname(rel)); let best = null, bs = -1;
    for (const f of fs.readdirSync(d)) {
      if (!f.toLowerCase().endsWith('.png') || !f.startsWith(base) || /contrast|lightunplated/i.test(f)) continue;
      const sz = /targetsize-(\d+)/i.exec(f), sc = /scale-(\d+)/i.exec(f); let v = sz ? +sz[1] : sc ? 44 * (+sc[1]) / 100 : 1; if (v > 300) v = 0; if (/unplated/i.test(f)) v += .5;
      if (v > bs) { bs = v; best = f; }
    }
    return best ? path.join(d, best) : null;
  } catch { return null; }
}
ipcMain.handle('icon:app', async (_, id) => {
  try {
    if (!String(id).includes('!')) return null;
    const [pfn, aid] = id.split('!'), dir = (await pkgs())[pfn.toLowerCase()]; if (!dir) return null;
    const f = logoOf(dir, aid); return f ? 'data:image/png;base64,' + fs.readFileSync(f).toString('base64') : null;
  } catch { return null; }
});

// ---------- location + web data ----------
const GEO = "Add-Type -AssemblyName System.Device; $w=New-Object System.Device.Location.GeoCoordinateWatcher; [void]$w.TryStart($false,[TimeSpan]::FromSeconds(8)); $p=$w.Position.Location; if($p.IsUnknown){'unknown'}else{[string]::Format([Globalization.CultureInfo]::InvariantCulture,'{0},{1}',$p.Latitude,$p.Longitude)}";
ipcMain.handle('geo:get', async () => { const o = await psRun(GEO, 16000), m = /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(o); return m ? { lat: +m[1], lon: +m[2] } : null; });
const NETOK = ['api.open-meteo.com', 'geocoding-api.open-meteo.com', 'air-quality-api.open-meteo.com', 'nominatim.openstreetmap.org', 'ipwho.is', 'wallhaven.cc', 'api.openverse.org', 'commons.wikimedia.org', 'api.aladhan.com', 'www.bing.com', 'picsum.photos', 'loremflickr.com'];
ipcMain.handle('net:json', async (_, url) => {
  try {
    const u = new URL(url); if (u.protocol !== 'https:' || !NETOK.includes(u.hostname)) return { error: 'blocked' };
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 12000), r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'ESMAIRO Hub/2.0 (Windows desktop app)' } }); clearTimeout(tm);
    return r.ok ? { data: await r.json() } : { error: 'http ' + r.status };
  } catch (e) { return { error: e.message }; }
});

// ---------- built-in browser: webview hardening, ad/tracker blocking, downloads ----------
let adblock = true, blocked = 0, bsent = 0;
const AD = [
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'google-analytics.com',
  'googletagmanager.com', 'googletagservices.com', 'adservice.google.com', 'adnxs.com',
  'adsrvr.org', 'taboola.com', 'outbrain.com', 'criteo.com', 'criteo.net',
  'scorecardresearch.com', 'quantserve.com', 'hotjar.com', 'mixpanel.com', 'segment.io',
  'amplitude.com', 'moatads.com', 'pubmatic.com', 'rubiconproject.com', 'openx.net',
  'casalemedia.com', '2mdn.net', 'adform.net', 'advertising.com', 'yieldmo.com',
  'smartadserver.com', 'zedo.com', 'adcolony.com', 'applovin.com', 'popads.net',
  'propellerads.net', 'propellerads.com', 'exoclick.com', 'mgid.com', 'revcontent.com',
  'amazon-adsystem.com', 'ads-twitter.com', 'analytics.yahoo.com', 'bat.bing.com',
  'clarity.ms', 'media.net', 'clicktale.net', 'fullstory.com', 'mouseflow.com',
  'crazyegg.com', 'adroll.com', 'bidswitch.net', 'sharethrough.com', 'triplelift.com',
  'teads.tv', 'adsystem.com', 'popcash.net', 'hilltopads.net', 'adsterra.com',
  'sentry.io', 'bugsnag.com', 'branch.io', 'appsflyer.com', 'adjust.com'
];
const adAllow = new Set();
const isAd = u => { try { const h = new URL(u).hostname.toLowerCase(); if (adAllow.has(h)) return false; return AD.some(d => h === d || h.endsWith('.' + d)); } catch { return false; } };
function hook(s) {
  try {
    s.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => { if (adblock && isAd(d.url)) { blocked++; return cb({ cancel: true }); } cb({}); });
    s.setPermissionRequestHandler((wc, perm, cb) => cb(['fullscreen', 'clipboard-sanitized-write', 'pointerLock'].includes(perm)));
    s.webRequest.onHeadersReceived({ urls: ['http://*/*', 'https://*/*'] }, (d, cb) => {
      if (d.resourceType === 'media' && dm.cfg().sniff) {
        try {
          const H = d.responseHeaders || {}, g = k => { const v = H[k] || H[k.toLowerCase()]; return v ? v[0] : ''; }, ct = g('content-type');
          if (/^(video|audio)\//i.test(ct)) { const cr = /\/(\d+)$/.exec(g('content-range') || ''), size = cr ? +cr[1] : +g('content-length') || 0; if (size > 300000 && win) win.webContents.send('br:media', { url: d.url.split('#')[0], type: ct, size, referer: d.referrer || '' }); }
        } catch {}
      }
      cb({});
    });
    s.on('will-download', (e, item, wc) => {
      const url = item.getURL();
      if (dm.cfg().capture && /^https?:/i.test(url)) {
        e.preventDefault(); const name = item.getFilename(), ref = wc ? wc.getURL() : '';
        s.cookies.get({ url }).then(cs => dm.add([{ url, name, referer: ref, cookie: cs.map(c => c.name + '=' + c.value).join('; ') }], true)).catch(() => dm.add([{ url, name, referer: ref }], true));
        return;
      }
      const f = path.join(app.getPath('downloads'), item.getFilename()); item.setSavePath(f);
      item.once('done', (_, st) => { if (win) win.webContents.send('br:dl', { name: item.getFilename(), path: f, state: st }); });
    });
  } catch (e) { log('hook ' + e.message); }
}
const hooked = new Set(['persist:sen-web', 'sen-private']);
ipcMain.handle('br:part', (_, p) => { if (!hooked.has(p)) { hooked.add(p); hook(session.fromPartition(p)); } return true; });
ipcMain.handle('br:shot', (_, du) => { const dir = path.join(app.getPath('pictures'), 'ESMAIRO Hub'); fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, 'shot-' + Date.now() + '.png'); fs.writeFileSync(f, Buffer.from(String(du).split(',')[1], 'base64')); return f; });
ipcMain.handle('fs:list', async (_, p) => {
  try {
    if (typeof p !== 'string' || !path.isAbsolute(p)) throw new Error('Invalid path');
    const entries = (await fs.promises.readdir(p, { withFileTypes: true })).slice(0, 4000), items = [];
    // Bounded asynchronous batches prevent a large folder from freezing Electron's main process.
    for (let i = 0; i < entries.length; i += 64) {
      const batch = await Promise.all(entries.slice(i, i + 64).map(async e => {
        let stat = null; try { stat = await fs.promises.stat(path.join(p, e.name)); } catch {}
        return { n: e.name, d: e.isDirectory() || !!(stat && stat.isDirectory()), s: stat && !stat.isDirectory() ? stat.size : 0, m: stat ? stat.mtimeMs : 0, c: stat ? stat.birthtimeMs : 0 };
      })); items.push(...batch);
    }
    return { items };
  } catch (e) { return { error: e.code || e.message }; }
});
ipcMain.handle('fs:action', async (_, action, source, arg) => {
  try {
    if (typeof source !== 'string' || !path.isAbsolute(source)) throw new Error('Invalid path');
    const src = path.resolve(source), root = path.parse(src).root;
    if (src === root && action !== 'mkdir') throw new Error('Cannot modify a drive root');
    if (action === 'mkdir' || action === 'rename') {
      if (typeof arg !== 'string' || !arg.trim() || arg === '.' || arg === '..' || /[\\/<>:"|?*\x00-\x1f]/.test(arg) || /[. ]$/.test(arg)) throw new Error('Invalid name');
      const target = path.join(action === 'mkdir' ? src : path.dirname(src), arg);
      if (action === 'mkdir') await fs.promises.mkdir(target);
      else { try { await fs.promises.lstat(target); throw new Error('Destination already exists'); } catch (e) { if (e.code !== 'ENOENT') throw e; } await fs.promises.rename(src, target); }
    } else if (action === 'trash') await shell.trashItem(src);
    else if (action === 'hide' || action === 'unhide') {
      if (process.platform !== 'win32') throw new Error('Hidden attributes are supported on Windows only');
      // execFile passes the path as a literal argument; no shell or wildcards are interpreted here.
      if (/[?*]/.test(src)) throw new Error('Invalid path');
      await new Promise((resolve, reject) => cp.execFile('attrib.exe', [action === 'hide' ? '+h' : '-h', src], { windowsHide: true, timeout: 10000 }, (err, stdout, stderr) => err ? reject(new Error(String(stderr || stdout || err.message).trim())) : resolve()));
    }
    else if (action === 'copy') {
      if (typeof arg !== 'string' || !path.isAbsolute(arg)) throw new Error('Invalid destination');
      const dest = path.join(path.resolve(arg), path.basename(src));
      if (dest === src || dest.startsWith(src + path.sep)) throw new Error('Invalid destination');
      await fs.promises.cp(src, dest, { recursive: true, errorOnExist: true, force: false });
    } else throw new Error('Invalid operation');
    return { ok: true };
  } catch (e) { return { error: e.code || e.message }; }
});
ipcMain.handle('fs:drives', () => { const o = []; for (let c = 65; c <= 90; c++) { const p = String.fromCharCode(c) + ':\\'; try { if (fs.existsSync(p)) { let t = 0, f = 0; try { const s = fs.statfsSync(p); t = s.blocks * s.bsize; f = s.bavail * s.bsize; } catch {} o.push({ p, t, f }); } } catch {} } return o; });
ipcMain.handle('fs:known', () => ['desktop', 'documents', 'downloads', 'pictures', 'music', 'videos'].map(k => { try { return [k, app.getPath(k)]; } catch { return null; } }).filter(Boolean));
ipcMain.handle('br:adblock', (_, on) => { adblock = !!on; return true; });
ipcMain.handle('br:allow', (_, host, allow) => {
  const h = String(host || '').trim().toLowerCase();
  if (!h) return false;
  if (allow) adAllow.add(h); else adAllow.delete(h);
  return true;
});
ipcMain.handle('br:clear-site', async (_, partName) => {
  try {
    const s = session.fromPartition(partName || 'persist:sen-web');
    await s.clearCache();
    await s.clearStorageData({ storages: ['cookies', 'localstorage', 'cachestorage', 'serviceworkers'] });
    return { ok: true };
  } catch (e) { return { ok: false, error: e.message }; }
});
ipcMain.handle('sys:clip-read', () => { try { return require('electron').clipboard.readText(); } catch { return ''; } });
ipcMain.handle('sys:clip-write', (_, text) => { try { require('electron').clipboard.writeText(String(text || '')); return true; } catch { return false; } });
ipcMain.handle('net:ifaces', () => {
  const os = require('os'), ifs = os.networkInterfaces(), out = [];
  for (const [name, list] of Object.entries(ifs || {})) {
    for (const a of list || []) {
      if (!a.internal) out.push({ name, family: a.family, address: a.address, mac: a.mac, netmask: a.netmask });
    }
  }
  return out;
});
ipcMain.handle('net:ping', async (_, targetUrl) => {
  const t = String(targetUrl || '').trim();
  let u;
  try { u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); } catch { return { ok: false, error: 'Invalid URL / host' }; }
  const t0 = Date.now(), ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(u.toString(), { method: 'HEAD', signal: ctl.signal, redirect: 'follow' });
    return { ok: true, status: r.status, ms: Date.now() - t0, url: r.url };
  } catch (e) {
    return { ok: false, ms: Date.now() - t0, error: e.name === 'AbortError' ? 'Timeout (8s)' : e.message };
  } finally { clearTimeout(tm); }
});
ipcMain.handle('shell:reveal', (_, p) => { try { if (p) shell.showItemInFolder(p); return true; } catch { return false; } });
ipcMain.handle('file:save-text', async (_, defaultName, content, extFilter) => {
  const r = await dialog.showSaveDialog(win, {
    defaultPath: defaultName || 'note.txt',
    filters: extFilter ? [extFilter, { name: 'All Files', extensions: ['*'] }] : [{ name: 'Text / Markdown', extensions: ['txt', 'md', 'html', 'json', 'csv'] }, { name: 'All Files', extensions: ['*'] }]
  });
  if (r.canceled || !r.filePath) return { ok: false };
  try { fs.writeFileSync(r.filePath, String(content || ''), 'utf8'); return { ok: true, path: r.filePath }; }
  catch (e) { return { ok: false, error: e.message }; }
});
ipcMain.handle('disk:scan-large', async (_, rootDir, maxFiles = 15000) => {
  if (!rootDir || !fs.existsSync(rootDir)) return { ok: false, error: 'Folder not found' };
  const files = [], bySize = new Map();
  let scanned = 0, totalSize = 0;
  const stack = [rootDir];
  while (stack.length && scanned < maxFiles) {
    const cur = stack.pop();
    let ents;
    try { ents = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const e of ents) {
      if (scanned >= maxFiles) break;
      const fp = path.join(cur, e.name);
      if (e.isDirectory()) { stack.push(fp); continue; }
      if (!e.isFile()) continue;
      try {
        const st = fs.statSync(fp);
        scanned++; totalSize += st.size;
        files.push({ path: fp, name: e.name, size: st.size, mtime: st.mtimeMs });
        if (st.size > 0) {
          let arr = bySize.get(st.size);
          if (!arr) { arr = []; bySize.set(st.size, arr); }
          arr.push(fp);
        }
      } catch {}
    }
    if (scanned % 250 === 0) await new Promise(r => setImmediate(r));
  }
  const largest = files.sort((a, b) => b.size - a.size).slice(0, 60);
  const hashOf = fp => new Promise(res => {
    const h = crypto.createHash('sha256'), s = fs.createReadStream(fp);
    s.on('data', c => h.update(c));
    s.on('end', () => res(h.digest('hex')));
    s.on('error', () => res(null));
  });
  const dupGroups = [];
  for (const [sz, list] of bySize) {
    if (list.length < 2 || sz < 1024 || dupGroups.length >= 40) continue;
    const byHash = new Map();
    for (const fp of list.slice(0, 25)) {
      const h = await hashOf(fp);
      if (!h) continue;
      let a = byHash.get(h); if (!a) { a = []; byHash.set(h, a); } a.push(fp);
    }
    for (const [hash, g] of byHash) {
      if (g.length > 1) dupGroups.push({ size: sz, hash: hash.slice(0, 12), paths: g });
    }
  }
  return { ok: true, scanned, totalSize, truncated: scanned >= maxFiles, largest, dupGroups };
});
setInterval(() => { if (win && blocked !== bsent) { bsent = blocked; win.webContents.send('br:blocked', blocked); } }, 2000);
app.on('web-contents-created', (_, wc) => {
  wc.on('will-attach-webview', (e, wp) => { delete wp.preload; delete wp.preloadURL; wp.nodeIntegration = false; wp.contextIsolation = true; wp.sandbox = true; });
  if (wc.getType() === 'webview') {
    wc.setWindowOpenHandler(({ url }) => { if (win) win.webContents.send('br:open', url); return { action: 'deny' }; });
    wc.on('context-menu', (_, p) => {
      const items = [];
      const addUrl = (url, label) => {
        if (!url || !/^https?:/i.test(url)) return;
        items.push({ label, click: () => dm.add([{ url, referer: p.pageURL || '' }], true) });
      };
      if (p.linkURL) {
        items.push({ label: 'Open link in new tab', click: () => { if (win) win.webContents.send('br:open', p.linkURL); } });
        items.push({ label: 'Copy link address', click: () => clipboard.writeText(p.linkURL) });
        addUrl(p.linkURL, 'Download link with ESMAIRO DM');
        items.push({ type: 'separator' });
      }
      if (p.mediaType === 'image' && p.srcURL) {
        items.push({ label: 'Open image in new tab', click: () => { if (win) win.webContents.send('br:open', p.srcURL); } });
        items.push({ label: 'Copy image address', click: () => clipboard.writeText(p.srcURL) });
        addUrl(p.srcURL, 'Save image with ESMAIRO DM');
        items.push({ type: 'separator' });
      }
      if ((p.mediaType === 'video' || p.mediaType === 'audio') && p.srcURL) {
        items.push({ label: 'Copy media address', click: () => clipboard.writeText(p.srcURL) });
        addUrl(p.srcURL, 'Download media with ESMAIRO DM');
        items.push({ type: 'separator' });
      }
      if (p.isEditable) {
        items.push(
          { label: 'Undo', role: 'undo', enabled: p.editFlags.canUndo },
          { label: 'Redo', role: 'redo', enabled: p.editFlags.canRedo },
          { type: 'separator' },
          { label: 'Cut', role: 'cut', enabled: p.editFlags.canCut },
          { label: 'Copy', role: 'copy', enabled: p.editFlags.canCopy },
          { label: 'Paste', role: 'paste', enabled: p.editFlags.canPaste },
          { label: 'Select all', role: 'selectAll', enabled: p.editFlags.canSelectAll },
          { type: 'separator' }
        );
      } else if (p.selectionText) {
        items.push(
          { label: 'Copy', click: () => clipboard.writeText(p.selectionText) },
          { label: `Search Google for "${p.selectionText.slice(0, 28)}${p.selectionText.length > 28 ? '…' : ''}"`, click: () => { if (win) win.webContents.send('br:open', 'https://www.google.com/search?q=' + encodeURIComponent(p.selectionText)); } },
          { type: 'separator' }
        );
      }
      items.push(
        { label: 'Back', enabled: wc.canGoBack(), click: () => wc.goBack() },
        { label: 'Forward', enabled: wc.canGoForward(), click: () => wc.goForward() },
        { label: 'Reload', click: () => wc.reload() },
        { type: 'separator' },
        { label: 'Copy page URL', click: () => clipboard.writeText(p.pageURL || wc.getURL()) },
        { label: 'Print…', click: () => wc.print() },
        { label: 'Inspect element', click: () => wc.inspectElement(p.x, p.y) }
      );
      Menu.buildFromTemplate(items).popup({ window: win || undefined });
    });
  }
});

// ---------- Analysis / market-streaming engine removed for low hardware footprint ----------

function create() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600, backgroundColor: '#070d19', show: false, title: 'ESMAIRO Hub',
    icon: path.join(__dirname, 'renderer', 'logo.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, webviewTag: true, spellcheck: false }
  });
  // Professional startup: no white/flash frame — show only after the first real paint.
  win.once('ready-to-show', () => { try { win.show(); } catch {} });
  setTimeout(() => { try { if (win && !win.isDestroyed() && !win.isVisible()) win.show(); } catch {} }, 4000);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.on('close', e => { if (!quitting && toTray) { e.preventDefault(); win.hide(); } });
  try {
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'renderer', 'logo.png')).resize({ width: 16 }));
    tray.setToolTip('ESMAIRO Hub');
    tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Show ESMAIRO Hub', click: () => win.show() }, { label: 'Quit', click: () => { quitting = true; app.quit(); } }]));
    tray.on('click', () => win.show());
  } catch (e) { log('tray ' + e.message); }
}
const pendingOpen = []; let rendererReady = false;
function routeArg(a) {
  if (!a || a.startsWith('--')) return null; if (/^https?:\/\//i.test(a)) return { url: a };
  try { if (fs.existsSync(a) && fs.statSync(a).isFile()) return { file: a }; } catch {} return null;
}
function openArgs(argv) { for (const a of argv.slice(1)) { const r = routeArg(a); if (!r) continue; if (rendererReady && win) win.webContents.send('app:open', r); else pendingOpen.push(r); } }
ipcMain.handle('app:ready', () => { rendererReady = true; pendingOpen.splice(0).forEach(r => { if (win) win.webContents.send('app:open', r); }); return true; });
ipcMain.handle('app:defaults', () => ext('ms-settings:defaultapps'));
openArgs(process.argv);
app.on('second-instance', (e, argv) => { if (win) { win.show(); win.focus(); } openArgs(argv); });
app.on('before-quit', () => { quitting = true; try { globalShortcut.unregisterAll(); } catch {} killStreamProc(); if (streamServer) { try { streamServer.close(); } catch {} } });
app.on('window-all-closed', () => { try { globalShortcut.unregisterAll(); } catch {} killStreamProc(); app.quit(); });
// ---------- license state & verification (ESMAIRO Hub) ----------
const LICENSE_URL = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
const FREE_MAX_APPS = 5;
const FREE_MAX_GROUPS = 1;
const LICENSE_FILE = path.join(U(), 'esmiro-license.json');
const BRANDING_FILE = path.join(U(), 'esmiro-branding.json');
const PRICING_FILE = path.join(U(), 'esmiro-pricing.json');
const DEFAULT_BRANDING = {
  en: 'Powered by Esmaeil',
  fa: 'قدرت گرفته از اسماعیل',
  ar: 'مدعوم من إسماعيل',
};
const DEFAULT_PRICING = {
  plans: [1, 3, 6, 9, 12],
  toman: { '1': 150000, '3': 390000, '6': 690000, '9': 950000, '12': 1190000 },
  usdt: { '1': 5, '3': 12, '6': 21, '9': 29, '12': 36 },
  usdtTrc20Wallet: '',
  network: 'TRC20',
  emailOrdersEnabled: true,
  usdtAutoEnabled: false,
  purchasesEnabled: true,
  trialMode: false,
  trialDays: 3,
};

const loadPricing = () => { try { const j = JSON.parse(fs.readFileSync(PRICING_FILE, 'utf8')); return j && typeof j === 'object' ? { ...DEFAULT_PRICING, ...j } : { ...DEFAULT_PRICING }; } catch { return { ...DEFAULT_PRICING }; } };
const savePricing = p => { try { fs.writeFileSync(PRICING_FILE, JSON.stringify(p)); } catch (e) { log('savePricing ' + e.message); } };
let pricingState = loadPricing();

const sanitizeBranding = raw => {
  const pick = (v, fb) => {
    const s = String(v || '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 120);
    return s || fb;
  };
  const b = raw && typeof raw === 'object' ? raw : {};
  return {
    en: pick(b.en, DEFAULT_BRANDING.en),
    fa: pick(b.fa, DEFAULT_BRANDING.fa),
    ar: pick(b.ar, DEFAULT_BRANDING.ar),
  };
};
const loadBranding = () => { try { return sanitizeBranding(JSON.parse(fs.readFileSync(BRANDING_FILE, 'utf8'))); } catch { return { ...DEFAULT_BRANDING }; } };
const saveBranding = b => { try { fs.writeFileSync(BRANDING_FILE, JSON.stringify(b)); } catch (e) { log('saveBranding ' + e.message); } };
let brandingState = loadBranding();
const broadcastBranding = () => {
  try { if (win && !win.isDestroyed()) win.webContents.send('branding:changed', brandingState); } catch {}
};
async function refreshBranding() {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(LICENSE_URL + '/meta', { signal: ctl.signal, headers: { 'User-Agent': 'ESMAIRO Hub' } });
    const j = await r.json().catch(() => null);
    if (j && j.ok) {
      if (j.poweredBy) {
        brandingState = sanitizeBranding(j.poweredBy);
        saveBranding(brandingState);
        broadcastBranding();
      }
      if (j.pricing && typeof j.pricing === 'object') {
        pricingState = { ...DEFAULT_PRICING, ...j.pricing };
        savePricing(pricingState);
        try { if (win && !win.isDestroyed()) win.webContents.send('pricing:changed', pricingState); } catch {}
      }
    }
  } catch {} finally { clearTimeout(tm); }
  return brandingState;
}
ipcMain.handle('branding:refresh', () => refreshBranding());
ipcMain.handle('pricing:refresh', async () => { await refreshBranding(); return pricingState; });
ipcMain.handle('order:fa', async (_, email, months, note) => {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(LICENSE_URL + '/order/fa', {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'ESMAIRO Hub' },
      body: JSON.stringify({ email, months, note: note || '' }),
    });
    const j = await r.json().catch(() => ({ ok: false, error: 'Bad server response' }));
    return { ...j, status: r.status };
  } catch { return { ok: false, error: 'Network error — please check your internet connection.', status: 0 }; }
  finally { clearTimeout(tm); }
});
ipcMain.handle('order:usdt-verify', async (_, txid, months, email) => {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 18000);
  try {
    const r = await fetch(LICENSE_URL + '/order/usdt/verify', {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'ESMAIRO Hub' },
      body: JSON.stringify({ txid, months, email: email || '' }),
    });
    const j = await r.json().catch(() => ({ ok: false, error: 'Bad server response' }));
    return { ...j, status: r.status };
  } catch { return { ok: false, error: 'Network error — please check your internet connection.', status: 0 }; }
  finally { clearTimeout(tm); }
});

const normalizeLicKey = k => String(k || '').trim().toUpperCase().replace(/\s+/g, '-');
const isRealLicKey = k => Boolean(normalizeLicKey(k));
const maskLicKey = k => {
  const s = normalizeLicKey(k);
  if (s.length <= 8) return s ? '****' : '';
  return s.slice(0, 8) + '••••-' + s.slice(-4);
};

let licState = { licensed: false, plan: null, expires: null, keyMasked: '', checkedAt: 0, hardLock: false };

const broadcastLicense = () => {
  try {
    if (win && !win.isDestroyed()) win.webContents.send('license:changed', { ...licState, maxFreeApps: FREE_MAX_APPS, maxFreeGroups: FREE_MAX_GROUPS });
  } catch {}
};

const loadLicense = () => { try { return JSON.parse(fs.readFileSync(LICENSE_FILE, 'utf8')); } catch { return null; } };
const saveLicense = d => { try { fs.writeFileSync(LICENSE_FILE, JSON.stringify(d)); } catch (e) { log('saveLicense ' + e.message); } };
const clearLicenseFile = () => { try { if (fs.existsSync(LICENSE_FILE)) fs.unlinkSync(LICENSE_FILE); } catch {} };

const DEVICE_FILE = path.join(U(), 'esmiro-device.json');
let _cachedDeviceIds = null;
function readMachineGuidWin() {
  if (process.platform !== 'win32') return '';
  try {
    const out = cp.execFileSync('reg', ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'], { encoding: 'utf8', timeout: 3000, windowsHide: true });
    const m = out.match(/MachineGuid\s+REG_SZ\s+([a-fA-F0-9-]{16,64})/);
    return m ? m[1].trim().toLowerCase() : '';
  } catch { return ''; }
}
function getDeviceIds() {
  if (_cachedDeviceIds) return _cachedDeviceIds;
  let saved = null;
  try { saved = JSON.parse(fs.readFileSync(DEVICE_FILE, 'utf8')); } catch {}
  const savedId = saved && typeof saved.id === 'string' && /^win-[a-zA-Z0-9-]{8,64}$/.test(saved.id) ? saved.id : '';
  const savedLegacy = saved && typeof saved.legacyId === 'string' && /^win-[a-zA-Z0-9-]{8,64}$/.test(saved.legacyId) ? saved.legacyId : '';
  const guid = readMachineGuidWin();
  if (guid) {
    const hwId = 'win-' + crypto.createHash('sha256').update('esmairo-win:' + guid).digest('hex').slice(0, 32);
    const legacyId = savedId && savedId !== hwId ? savedId : (savedLegacy && savedLegacy !== hwId ? savedLegacy : '');
    try { fs.writeFileSync(DEVICE_FILE, JSON.stringify({ id: hwId, ...(legacyId ? { legacyId } : {}) })); } catch {}
    _cachedDeviceIds = { id: hwId, legacyId };
    return _cachedDeviceIds;
  }
  if (savedId) { _cachedDeviceIds = { id: savedId, legacyId: savedLegacy }; return _cachedDeviceIds; }
  const id = 'win-' + (crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'));
  try { fs.writeFileSync(DEVICE_FILE, JSON.stringify({ id })); } catch {}
  _cachedDeviceIds = { id, legacyId: '' };
  return _cachedDeviceIds;
}
function getDeviceId() { return getDeviceIds().id; }
function clearLegacyDeviceId() {
  const cur = getDeviceIds();
  if (!cur.legacyId) return;
  _cachedDeviceIds = { id: cur.id, legacyId: '' };
  try { fs.writeFileSync(DEVICE_FILE, JSON.stringify({ id: cur.id })); } catch {}
}

async function checkKey(key, reclaim = false) {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 12000);
  try {
    const ids = getDeviceIds();
    let q = 'key=' + encodeURIComponent(key) + '&deviceId=' + encodeURIComponent(ids.id) + '&platform=windows';
    if (ids.legacyId) q += '&prevDeviceId=' + encodeURIComponent(ids.legacyId);
    if (reclaim) q += '&reclaim=1';
    const r = await fetch(LICENSE_URL + '/check?' + q, { signal: ctl.signal, headers: { 'User-Agent': 'ESMAIRO Hub' } });
    const j = await r.json().catch(() => ({ ok: false, error: 'bad response' }));
    if (r.status >= 500 || r.status === 429) throw new Error('License service temporarily unavailable');
    if (j.ok && Number.isFinite(j.serverTime) && Math.abs(Date.now() - j.serverTime) > 5 * 60000) throw new Error('Device clock differs from server');
    if (j && j.ok) clearLegacyDeviceId();
    return j;
  } finally { clearTimeout(tm); }
}

async function deactivateKey(key) {
  if (!key) return;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 8000);
  try {
    const ids = getDeviceIds();
    await fetch(LICENSE_URL + '/deactivate', {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'ESMAIRO Hub' },
      body: JSON.stringify({ key, deviceId: ids.id, prevDeviceId: ids.legacyId || undefined, platform: 'windows' }),
    }).catch(() => {});
  } finally { clearTimeout(tm); }
}

const LIC_TAMPER_MS = 2 * 60000;
function licenseGrace(lic, now) {
  const maxSeen = Number(lic.maxSeen) || 0, lastOnline = Number(lic.lastOnlineCheck) || 0;
  const uptime = os.uptime() * 1000, prevUptime = Number(lic.lastUptime) || 0;
  const rollback = (maxSeen > 0 && now < maxSeen - LIC_TAMPER_MS) ||
    (prevUptime > 0 && uptime >= prevUptime && maxSeen > 0 && now + LIC_TAMPER_MS < maxSeen + uptime - prevUptime);
  const days = Math.max(1, Math.min(365, Number(lic.offlineDays) || 30));
  const stale = !lastOnline || now - lastOnline >= days * 86400000;
  const expiry = lic.expires ? Date.parse(lic.expires) : Infinity;
  const expired = !Number.isFinite(expiry) ? !!lic.expires : expiry <= now;
  return { licensed: !(rollback || stale || expired || lic.serverRejected), hardLock: false, verificationRequired: rollback || stale || !!lic.serverRejected };
}
function refreshLocalLicenseState() {
  const lic = loadLicense(); if (!lic || !lic.valid || !lic.key) return;
  const now = Date.now(), g = licenseGrace(lic, now);
  if (!g.verificationRequired) saveLicense({ ...lic, maxSeen: Math.max(Number(lic.maxSeen) || 0, now), lastUptime: os.uptime() * 1000 });
  if (licState.licensed !== g.licensed || licState.verificationRequired !== g.verificationRequired) {
    licState = { ...licState, licensed:g.licensed, hardLock:false, verificationRequired:g.verificationRequired, offline:true, checkedAt:now };
    broadcastLicense();
  }
}
async function refreshLicenseState() {
  const lic = loadLicense();
  if (!lic || !lic.valid || !lic.key) {
    licState = { licensed: false, plan: null, expires: null, keyMasked: '', checkedAt: Date.now(), hardLock: false };
    broadcastLicense();
    return { ...licState, maxFreeApps: FREE_MAX_APPS };
  }
  const key = normalizeLicKey(lic.key);
  if (!isRealLicKey(key)) {
    clearLicenseFile();
    licState = { licensed: false, plan: null, expires: null, keyMasked: '', checkedAt: Date.now(), hardLock: false };
    broadcastLicense();
    return { ...licState, maxFreeApps: FREE_MAX_APPS };
  }
  try {
    const res = await checkKey(key);
    if (res && res.ok) {
      const now = Date.now();
      const updated = { key, valid: true, plan: res.plan || 'pro', expires: res.expires || null, activatedAt: lic.activatedAt || now, lastOnlineCheck: now, maxSeen: now, lastUptime: os.uptime() * 1000, offlineDays: Math.max(1, Math.min(365, Number(res.offlineDays) || 30)) };
      saveLicense(updated);
      licState = { licensed: true, plan: updated.plan, expires: updated.expires, keyMasked: maskLicKey(key), checkedAt: now, hardLock: false };
    } else {
      saveLicense({ ...lic, serverRejected: true });
      licState = { licensed: false, plan: lic.plan || null, expires: lic.expires || null, keyMasked: maskLicKey(key), checkedAt: Date.now(), hardLock: false, verificationRequired: true };
    }
  } catch {
    // Offline: keep working inside the 30-day grace window — hard-lock when stale or clock tampered
    const now = Date.now();
    const g = licenseGrace(lic, now);
    if (!g.verificationRequired) saveLicense({ ...lic, key, maxSeen: Math.max(Number(lic.maxSeen) || 0, now), lastUptime: os.uptime() * 1000 });
    licState = { licensed: g.licensed, plan: lic.plan || 'pro', expires: lic.expires || null, keyMasked: maskLicKey(key), checkedAt: now, offline: true, hardLock: false, verificationRequired: g.verificationRequired };
  }
  broadcastLicense();
  return { ...licState, maxFreeApps: FREE_MAX_APPS };
}

let licenseWin = null, licenseDone = null;
ipcMain.handle('license:status', async (_, forceRefresh = false) => {
  if (forceRefresh) return await refreshLicenseState();
  return { ...licState, maxFreeApps: FREE_MAX_APPS };
});
ipcMain.handle('license:clear', async () => {
  const prev = loadLicense();
  if (prev && prev.key) {
    try { await deactivateKey(normalizeLicKey(prev.key)); } catch {}
  }
  clearLicenseFile();
  licState = { licensed: false, plan: null, expires: null, keyMasked: '', checkedAt: Date.now(), hardLock: false };
  broadcastLicense();
  return { ok: true, status: { ...licState, maxFreeApps: FREE_MAX_APPS } };
});
ipcMain.handle('license:submit', async (_, key, reclaim = false) => {
  key = normalizeLicKey(key);
  if (!key) return { ok: false, error: 'Please enter a license key.' };
  let res;
  try { res = await checkKey(key, Boolean(reclaim)); } catch { return { ok: false, error: 'Cannot reach the license server (offline?). Check your connection and try again.' }; }
  if (res && res.ok) {
    const nowSub = Date.now();
    const rec = { key, valid: true, plan: res.plan || 'pro', expires: res.expires || null, activatedAt: nowSub, lastOnlineCheck: nowSub, maxSeen: nowSub, lastUptime: os.uptime() * 1000, offlineDays: Math.max(1, Math.min(365, Number(res.offlineDays) || 30)) };
    saveLicense(rec);
    licState = { licensed: true, plan: rec.plan, expires: rec.expires, keyMasked: maskLicKey(key), checkedAt: nowSub, hardLock: false };
    broadcastLicense();
    if (licenseDone) licenseDone(true);
    return { ok: true, migrated: Boolean(res.migrated), reclaimed: Boolean(res.reclaimed), status: { ...licState, maxFreeApps: FREE_MAX_APPS } };
  }
  return {
    ok: false,
    code: (res && res.code) || '',
    slot: (res && res.slot) || '',
    canReclaim: Boolean(res && res.canReclaim),
    error: (res && res.error) || 'Invalid license key.',
  };
});
app.whenReady().then(async () => {
  hook(session.fromPartition('persist:sen-web'));
  hook(session.fromPartition('sen-private'));
  try { await refreshLicenseState(); } catch (e) { log('license check error: ' + e.message); }
  setInterval(() => { refreshLicenseState().catch(() => {}); }, 3600000);
  setInterval(refreshLocalLicenseState, 60000);
  refreshBranding().catch(() => {});
  create();
  // Register hardware keyboard media keys (Next/Prev/Play-Pause) reliably
  const sendMk = act => { try { if (win && !win.isDestroyed()) win.webContents.send('media:key', act); } catch {} };
  try { globalShortcut.register('MediaNextTrack', () => sendMk('next')); } catch {}
  try { globalShortcut.register('MediaPreviousTrack', () => sendMk('prev')); } catch {}
  try { globalShortcut.register('MediaPlayPause', () => sendMk('playpause')); } catch {}
});

// ---------- ESMAIRO Link (Offline LAN / Wi-Fi / Hotspot Remote Control) ----------
const linkHost = createLinkHost({ desktopCapturer, screen, clipboard });
ipcMain.handle('link:status', () => linkHost.status());
ipcMain.handle('link:start', (_, port) => linkHost.start(port));
ipcMain.handle('link:stop', () => linkHost.stop());
ipcMain.handle('link:regenPin', () => linkHost.regenPin());
ipcMain.handle('link:ifaces', () => linkHost.ifaces());
ipcMain.handle('power:act', (_, a) => { try { return linkHost.power(String(a || '')); } catch (e) { return { ok: false, error: e.message }; } });
ipcMain.handle('wol', (_, mac) => { try { return linkHost.wol(String(mac || '')); } catch (e) { return { ok: false, error: e.message }; } });
app.on('before-quit', () => { linkHost.stop().catch(() => {}); });

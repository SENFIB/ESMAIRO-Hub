import { Capacitor, registerPlugin } from '@capacitor/core';
import { FilePicker } from '@capawesome/capacitor-file-picker';
import { FileOpener } from '@capacitor-community/file-opener';
import { Browser } from '@capacitor/browser';

const HubNative = registerPlugin('HubNative');
const APP_LICENSE = 'esmairo-hub-license-v1';
// The license service (Cloudflare Worker) is a fixed default baked into the app —
// the app no longer asks the user for a service URL.
const LICENSE_API_DEFAULT = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
const fileInfo = new Map();
// License bridge for this app's in-app license gate (Electron equivalent: window.api licenseGet/Save/Api).
// The license object ({token, name, exp, hadSub, freeMode, updated}) is stored encrypted at rest via AndroidKeyStore.
async function readLicense() {
  try {
    const result = await HubNative.getLicense();
    const raw = String((result && result.license) || '');
    if (!raw) return {};
    const obj = JSON.parse(raw);
    return obj && typeof obj === 'object' ? obj : {};
  } catch { return {}; }
}
async function writeLicense(obj) {
  try {
    const result = await HubNative.saveLicense({ license: JSON.stringify(obj || {}) });
    return !!(result && result.saved);
  } catch { return false; }
}
let appCache = [];
const noop = () => {};
const mapFile = file => {
  const nativePath = file.path || file.webPath || '';
  if (nativePath) fileInfo.set(nativePath, { ...file, nativePath, kind: 'app' });
  return nativePath;
};
window.api = {
  isMobile: true,
  openExternal: async url => { try { const target = new URL(String(url || '')); if (target.protocol !== 'https:') return { ok: false }; await Browser.open({ url: target.toString() }); return { ok: true }; } catch (error) { return { ok: false, error: String(error?.message || error) }; } },
  load: async () => { try { return JSON.parse(localStorage.getItem('esmairo-hub-mobile-data-v1') || 'null'); } catch { return null; } },
  save: async data => { try { localStorage.setItem('esmairo-hub-mobile-data-v1', JSON.stringify(data)); return true; } catch { return false; } },
  boot: async () => ({ pop: [] }),
  prefs: async () => true, setTitle: async () => true, appReady: async () => true,
  monCfg: async () => true, monStatic: async () => ({ cpu: 'Android hardware monitor API pending' }), onMon: noop,
  apps: async () => {
    try { const result = await HubNative.listApps(); appCache = result.apps || []; return appCache; }
    catch { return []; }
  },
  info: async value => {
    const path = String(value || '').trim();
    const known = fileInfo.get(path);
    if (known) return { kind: known.kind || 'app', path, nativePath: known.nativePath || known.path || path, name: known.name || path.split('/').pop(), mimeType: known.mimeType };
    try { const url = new URL(path); if (['http:', 'https:'].includes(url.protocol)) return { kind: 'url', path: url.href, name: url.hostname.replace(/^www\./, '') }; } catch {}
    if (/^(content|file):\/\//i.test(path)) return { kind: 'app', path, name: decodeURIComponent(path.split('/').pop() || path) };
    return { kind: null, path };
  },
  pathOf: file => file?.name || '',
  mediaUrl: path => {
    const value = String(path || '');
    if (/^content:\/\//i.test(value) || /^file:\/\//i.test(value)) return Capacitor.convertFileSrc(value);
    if (/^\/(data|storage|sdcard)\//i.test(value)) return Capacitor.convertFileSrc('file://' + value);
    return value;
  },
  pick: async kind => {
    try {
      if (kind === 'folder') {
        const result = await HubNative.pickFolder();
        if (!result.path) return null;
        fileInfo.set(result.path, { kind: 'folder', name: result.name || 'Folder' });
        return [result.path];
      }
      if (kind === 'image') {
        const result = await FilePicker.pickImages({ limit: 1, readData: true });
        const file = result.files?.[0];
        return file?.data ? `data:${file.mimeType || 'image/png'};base64,${file.data}` : null;
      }
      const types = kind === 'video' ? ['video/*'] : kind === 'audio' ? ['audio/*'] : kind === 'sub' ? ['text/vtt', 'text/plain'] : undefined;
      const result = await FilePicker.pickFiles(types ? { types } : { limit: 0 });
      return (result.files || []).map(mapFile).filter(Boolean);
    } catch { return null; }
  },
  launch: async item => {
    const path = item?.path || '';
    try {
      if (item?.type === 'store') { await HubNative.launchApp({ packageName: path }); return { ok: true }; }
      if (/^https?:\/\//i.test(path)) { window.open(path, '_blank', 'noopener,noreferrer'); return { ok: true }; }
      if (item?.type === 'folder') { await HubNative.openFolder({ uri: path }); return { ok: true }; }
      if (item?.type === 'app') {
        const info = fileInfo.get(path) || {};
        await FileOpener.open({ filePath: info.nativePath || path, contentType: info.mimeType || '', openWithDefault: true });
        return { ok: true };
      }
      return { ok: false, error: 'این نوع مورد در اندروید پشتیبانی نمی‌شود.' };
    } catch (error) { return { ok: false, error: String(error?.message || error) }; }
  },
  icon: async () => null,
  iconApp: async packageName => appCache.find(app => app.id === packageName)?.icon || null,
  jsonOpen: async () => null, jsonSave: async () => false, openDate: async () => false, openDefaults: async () => false,
  geo: async () => new Promise(resolve => {
    if (!navigator.geolocation) return resolve({ error: 'Location is not available.' });
    navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }), e => resolve({ error: e.message }));
  }),
  json: async url => { try { const response = await fetch(url); return await response.json(); } catch (error) { return { error: String(error) }; } },
  adblock: async () => true,
  onBrOpen: noop, onBrDl: noop, onBlocked: noop,
  dmList: async () => ({ jobs: [], cfg: { max: 1, conn: 1, limit: 0, dir: '', clip: false, capture: false, sniff: false, retry: 0, sched: { on: false, time: '02:00' } } }),
  dmAdd: async () => ({ ok: false }), dmAct: async () => ({ ok: false }), dmCfg: async () => ({ ok: false }),
  onDm: noop, onDmClip: noop, onDmDone: noop, onDmCap: noop, onMedia: noop,
  subs: async () => ({ tracks: [] }), subFile: async () => null, scan: async () => [],
  gStatus: async () => ({ connected: false }), gSignin: async () => ({ error: 'Cloud sync is not available in this Android build.' }),
  gPull: async () => null, gPush: async () => false, gOut: async () => true,
  fsList: async () => [], fsDrives: async () => [], fsKnown: async () => [], brPart: async () => null,
  shot: async () => null, mkCandles: async () => null, mkText: async () => null, mkJson: async () => null,
  mkSub: async () => false, mkUnsub: async () => true, onMkTick: noop, onOpen: noop,
  galleryList: async () => { const result = await HubNative.listGallery(); return result.items || []; },
  galleryOpen: async item => HubNative.openMedia({ uri: item.uri, mimeType: item.mimeType || (item.type === 'video' ? 'video/*' : 'image/*') }),
  licenseGet: async () => readLicense(),
  licenseSave: async license => writeLicense(license),
  licenseApi: async ({ op, body, auth }) => {
    const base = LICENSE_API_DEFAULT;
    if (!base) return { status: 0, data: { err: 'not_configured' } };
    let u;
    try { u = new URL(base); } catch { return { status: 0, data: { err: 'bad_api' } }; }
    if (u.protocol !== 'https:') return { status: 0, data: { err: 'bad_api' } };
    try {
      const res = await fetch(new URL('/api/' + String(op || ''), u).toString(), {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(auth ? { authorization: 'Bearer ' + auth } : {}) },
        body: JSON.stringify(body || {}),
        signal: AbortSignal.timeout(15000)
      });
      const data = await res.json().catch(() => ({}));
      return { status: res.status, data };
    } catch { return { status: 0, data: { err: 'offline' } }; }
  }
};

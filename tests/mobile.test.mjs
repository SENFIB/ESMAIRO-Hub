import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../renderer/style.css', import.meta.url), 'utf8');
const link = readFileSync(new URL('../renderer/link.js', import.meta.url), 'utf8');

function navHarness() {
  const listeners = new Map();
  const doc = {
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); }
  };
  const context = vm.createContext({ document: doc, Date });
  const start = app.indexOf('let _navDragState = null;');
  const end = app.indexOf('function wxHeaderPill()', start);
  vm.runInContext(app.slice(start, end), context);
  const classes = { add() {}, remove() {} };
  const target = { dataset: { nid: 'b' }, classList: classes, getBoundingClientRect: () => ({ top: 10, bottom: 40, height: 30 }) };
  const row = { classList: classes };
  const nav = { querySelectorAll: () => [target] };
  const event = { button: 0, pointerType: 'touch', clientY: 0, target: { closest: () => false } };
  return { context, listeners, row, nav, event };
}

test('touch navigation leaves swipes to the browser and CSS permits scrolling', () => {
  const h = navHarness();
  h.context.startNavPointerDrag(h.event, 'a', h.row, h.nav);
  assert.equal(h.listeners.size, 0);
  assert.match(css, /nav \.nav-item\{touch-action:pan-x\}/);
  assert.match(css, /nav \.nav-item\{touch-action:pan-y\}/);
});

test('cancelled mouse drag removes document listeners without reordering', () => {
  const h = navHarness();
  h.event.pointerType = 'mouse';
  h.context.startNavPointerDrag(h.event, 'a', h.row, h.nav);
  assert.equal(h.listeners.size, 3);
  h.listeners.get('pointermove')({ clientY: 20 });
  h.listeners.get('pointercancel')();
  assert.equal(h.listeners.size, 0);
});

test('remote display exposes 120 FPS and guards stale polling loops', () => {
  assert.match(link, /\['120', '120 FPS'\]/);
  assert.match(link, /generation !== frameGeneration/);
  assert.match(link, /if \(document\.hidden\)/);
  assert.doesNotMatch(link, /Math\.min\(targetFps, 10\)/);
});

const android = readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt', import.meta.url), 'utf8');
const comms = readFileSync(new URL('../renderer/comms.js', import.meta.url), 'utf8');

test('phone and SMS search replace only results instead of the focused input', () => {
  assert.equal((comms.match(/searchQ = e\.target\.value; (?:phoneLimit|smsLimit) = 100; draw\(true\)/g) || []).length, 3);
  assert.equal((comms.match(/current\.replaceWith\(next\); return;/g) || []).length, 2);
  assert.match(comms, /detachList\(\);\s*current\.replaceWith\(next\);\s*attachList\(next, activeThread\)/);
  assert.match(comms, /state\.following = nearBottom\(list\)/);
});

test('Android native list requests share work and ignore stale responses', async () => {
  const start = android.indexOf('  const listRequests = Object.create(null);');
  const end = android.indexOf('  const jsonWaiters =', start);
  assert.ok(start > 0 && end > start);
  const timers = [];
  const win = {};
  const context = vm.createContext({ window: win, Promise, Object, Array, Date, Math,
    setTimeout: fn => { timers.push(fn); return timers.length; }, clearTimeout: () => {} });
  vm.runInContext(android.slice(start, end), context);
  const ids = [];
  const a = context.loadNativeList('contacts', 'contactsDone', id => ids.push(id));
  const b = context.loadNativeList('contacts', 'contactsDone', id => ids.push(id));
  assert.equal(a, b);
  assert.equal(ids.length, 1);
  timers[0]();
  assert.equal((await a).length, 0);
  const c = context.loadNativeList('contacts', 'contactsDone', id => ids.push(id));
  assert.equal(ids.length, 2);
  let settled = false;
  c.then(() => { settled = true; });
  win.contactsDone(ids[0], ['stale']);
  await Promise.resolve();
  assert.equal(settled, false);
  win.contactsDone(ids[1], ['current']);
  assert.deepEqual(await c, ['current']);
  const sms = context.loadNativeList('sms', 'smsDone', id => ids.push(id));
  win.smsDone(ids[2], null);
  await assert.rejects(sms, /SMS provider unavailable/);
  const smsRetry = context.loadNativeList('sms', 'smsDone', id => ids.push(id));
  win.smsDone(ids[3], []);
  assert.deepEqual(await smsRetry, []);
});

test('weather ignores stale location responses and fetches the new location', async () => {
  const start = app.indexOf('async function wxFetch() {');
  const end = app.indexOf('\nfunction wxEnter()', start);
  assert.ok(start > 0 && end > start);
  const pending = [];
  const context = vm.createContext({
    D: { weather: { loc: { lat: 1, lon: 2 }, model: 'best', cache: null } },
    WX: { busy: false, err: '' },
    api: { json: url => new Promise(resolve => pending.push({ url, resolve })) },
    activeToolKey: () => 'home', render() {}, save() {}, t: () => 'weather error', Date, Promise
  });
  vm.runInContext(app.slice(start, end), context);
  const first = context.wxFetch();
  await Promise.resolve(); await Promise.resolve();
  assert.equal(pending.length, 2);
  context.D.weather.loc = { lat: 9, lon: 8 };
  await context.wxFetch();
  pending[0].resolve({ data: { current: {}, hourly: { temperature_2m: [] }, daily: { temperature_2m_max: [], temperature_2m_min: [] } } });
  pending[1].resolve({});
  await first;
  await Promise.resolve(); await Promise.resolve();
  assert.equal(context.D.weather.cache, null);
  assert.equal(pending.length, 4);
  assert.match(pending[2].url, /latitude=9/);
  pending[2].resolve({ data: { current: { temperature_2m: 22 }, hourly: { temperature_2m: [] }, daily: { temperature_2m_max: [], temperature_2m_min: [] } } });
  pending[3].resolve({});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(context.D.weather.cache.d.current.temperature_2m, 22);
  assert.equal(context.WX.busy, false);
});

test('weather network failures do not leave the UI stuck loading', async () => {
  const start = app.indexOf('async function wxFetch() {');
  const end = app.indexOf('\nfunction wxEnter()', start);
  const context = vm.createContext({ D: { weather: { loc: { lat: 1, lon: 2 }, model: 'best' } },
    WX: { busy: false, err: '' }, api: { json: async () => { throw Error('offline'); } },
    activeToolKey: () => 'home', render() {}, save() {}, t: () => 'weather error', Date, Promise });
  vm.runInContext(app.slice(start, end), context);
  await context.wxFetch();
  assert.equal(context.WX.busy, false);
  assert.equal(context.WX.err, 'weather error');
});

test('Android browser and download manager use isolated native surfaces', () => {
  const app = readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
  const hub = readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/HubWebActivity.kt', import.meta.url), 'utf8');
  const browser = readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/BrowserActivity.kt', import.meta.url), 'utf8');
  const downloads = readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/DownloadManagerActivity.kt', import.meta.url), 'utf8');
  const scheduler = readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/DownloadScheduler.kt', import.meta.url), 'utf8');
  assert.match(app, /api\.inlineNavigate\(c\.url, c\.id\)/);
  assert.match(hub, /BrowserActivity::class\.java/);
  assert.doesNotMatch(browser, /addJavascriptInterface/);
  assert.match(browser, /DownloadManagerActivity::class\.java/);
  assert.match(downloads, /showAddDialog\(it\)/);
  assert.match(scheduler, /else "scheduled"/);
  assert.match(scheduler, /Incomplete download/);
});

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
});

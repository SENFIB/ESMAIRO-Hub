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

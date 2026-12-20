import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const tzlookup = require('../renderer/tz-lookup.js');
const context = { window: { tzlookup }, Intl, Date, Math, Number, JSON, String, setTimeout, clearTimeout };
vm.runInNewContext(readFileSync(new URL('../renderer/tools.js', import.meta.url), 'utf8'), context);
const { prayCompute, qiblaBearing, tzOffsetHours } = context.window.ESMAIRO_TOOLS._prayer;

test('prayer times agree within two minutes with independent MWL reference for Tehran', () => {
  // Adhan 4, MWL, 21 June 2026; 1-minute adjustment is included in its Dhuhr.
  const t = prayCompute(35.6892, 51.389, 2026, 6, 21, 3.5, 'mwl', 1);
  for (const [key, minutes] of Object.entries({fajr:180, sunrise:289, dhuhr:727, asr:955, maghrib:1164, isha:1265}))
    assert.ok(Math.abs(t[key] * 60 - minutes) < 2, `${key}: ${t[key] * 60}`);
});
test('city timezone and daylight saving use the requested date', () => {
  assert.equal(tzlookup(35.6892, 51.389), 'Asia/Tehran');
  assert.equal(tzlookup(40.7128, -74.006), 'America/New_York');
  assert.equal(tzOffsetHours('America/New_York', new Date('2026-01-15T12:00:00Z')), -5);
  assert.equal(tzOffsetHours('America/New_York', new Date('2026-07-15T12:00:00Z')), -4);
  assert.equal(tzOffsetHours('Asia/Tehran', new Date('2026-06-21T12:00:00Z')), 3.5);
});
test('Tehran method places Maghrib after sunset and Tokyo qibla points west-northwest', () => {
  const t = prayCompute(35.6892, 51.389, 2026, 6, 21, 3.5, 'tehran', 1);
  const mwl = prayCompute(35.6892, 51.389, 2026, 6, 21, 3.5, 'mwl', 1);
  assert.ok(t.maghrib > mwl.maghrib);
  assert.ok(Math.abs(qiblaBearing(35.676, 139.65) - 293) < 1);
});

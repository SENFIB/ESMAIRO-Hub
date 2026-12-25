import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const app = readFileSync(new URL('../renderer/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../renderer/style.css', import.meta.url), 'utf8');
const android = readFileSync(new URL('../android/hub/app/src/main/java/com/esmairo/hub/DownloadManagerActivity.kt', import.meta.url), 'utf8');
test('file manager is a separate workspace rather than a new browser tab', () => {
  assert.match(app, /tab = 'explorer'; ctSubTool = null/);
  assert.match(app, /tab === 'explorer' \? explorerView\(\)/);
  assert.doesNotMatch(app, /newTab\(\{ kind: 'fs'/);
  assert.match(app, /request !== c\.fsRequest/);
  assert.match(app, /legacyExplorer\.path/);
});
test('dashboard and media styles use local assets and responsive layouts', () => {
  assert.ok(existsSync(new URL('../renderer/assets/dashboard-landscape.jpg', import.meta.url)));
  assert.match(app, /dashboardShortcuts\(\)/);
  assert.match(app, /media-workspace media-/);
  assert.match(css, /\.dashboard-shortcuts/);
  assert.match(css, /@media\(max-width:600px\)/);
  assert.match(app, /ctlBar\('video'\)/);
});
test('Android download queue remains direct with schedule controls available', () => {
  assert.match(android, /card\.visibility = View\.GONE/);
  assert.match(android, /card\.visibility == View\.VISIBLE/);
  assert.match(android, /renderJobs\(\)/);
  assert.match(app, /if \(allowed\) api\.openDownloads\(\); else showLicenseModal/);
});

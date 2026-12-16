import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DICT } from '../admin/js/i18n.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

describe('ESMAIRO Hub Admin Panel static & security checks', () => {
  it('removes all legacy duplicated admin panels and keeps thin shells only', () => {
    assert.equal(fs.existsSync(path.join(ROOT, 'admin/main.js')), false);
    assert.equal(fs.existsSync(path.join(ROOT, 'admin/preload.js')), false);
    assert.equal(fs.existsSync(path.join(ROOT, 'admin/renderer')), false);
    assert.equal(fs.existsSync(path.join(ROOT, 'admin/web')), false);
    assert.equal(fs.existsSync(path.join(ROOT, 'android/admin/app/src/main/res/layout/activity_main.xml')), false);
    assert.equal(fs.existsSync(path.join(ROOT, 'android/admin/app/src/main/java/com/esmairo/hub/admin/WorkerApi.kt')), false);
    assert.equal(fs.existsSync(path.join(ROOT, 'admin-desktop/main.js')), true);
    assert.equal(fs.existsSync(path.join(ROOT, 'android/admin/app/src/main/java/com/esmairo/hub/admin/MainActivity.kt')), true);
  });

  it('passes JS syntax checks for worker, admin modules, desktop shell, and dev server', () => {
    const files = [
      path.join(ROOT, 'license-worker/worker.js'),
      path.join(ROOT, 'tools/admin-dev-server.mjs'),
      path.join(ROOT, 'admin-desktop/main.js'),
      path.join(ROOT, 'admin-desktop/preload.js'),
      ...walkFiles(path.join(ROOT, 'admin/js')).filter(f => f.endsWith('.js')),
    ];
    assert.ok(files.length >= 12);
    for (const file of files) {
      execFileSync(process.execPath, ['--check', file]);
    }
  });

  it('has complete EN, FA, and AR translations with no empty strings', () => {
    const keys = Object.keys(DICT);
    assert.ok(keys.length > 100);
    for (const k of keys) {
      const entry = DICT[k];
      assert.ok(Array.isArray(entry) && entry.length === 3, `i18n key ${k} must have [en, fa, ar]`);
      for (const idx of [0, 1, 2]) {
        assert.equal(typeof entry[idx], 'string', `i18n key ${k}[${idx}] must be string`);
        assert.ok(entry[idx].trim().length > 0, `i18n key ${k}[${idx}] must not be empty`);
      }
    }
  });

  it('never uses innerHTML or foreign product names in admin/ or license-worker/', () => {
    const targets = [
      ...walkFiles(path.join(ROOT, 'admin')),
      ...walkFiles(path.join(ROOT, 'license-worker')),
    ].filter(f => /\.(js|mjs|html|css|webmanifest|toml|md|svg)$/i.test(f));

    for (const file of targets) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(!/\.innerHTML\s*=/.test(content), `Unsafe innerHTML in ${path.relative(ROOT, file)}`);
      assert.ok(!/outerHTML\s*=/.test(content), `Unsafe outerHTML in ${path.relative(ROOT, file)}`);
      assert.ok(!/document\.write\s*\(/.test(content), `Unsafe document.write in ${path.relative(ROOT, file)}`);
      assert.ok(!/eval\s*\(/.test(content), `Unsafe eval in ${path.relative(ROOT, file)}`);
      assert.ok(!/ESMAIRO Party/i.test(content), `Wrong product name in ${path.relative(ROOT, file)}`);
      assert.ok(!/DEXORA/i.test(content), `Old leftover product name in ${path.relative(ROOT, file)}`);
      assert.ok(!/x-admin-key/i.test(content), `Legacy raw x-admin-key header in ${path.relative(ROOT, file)}`);
    }
  });

  it('verifies admin/index.html references valid local assets and ESMAIRO Hub name', () => {
    const html = fs.readFileSync(path.join(ROOT, 'admin/index.html'), 'utf8');
    assert.ok(html.includes('<title>ESMAIRO Hub — Admin Panel</title>'));
    assert.ok(html.includes('Content-Security-Policy'));
    const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]);
    assert.ok(refs.length >= 4);
    for (const ref of refs) {
      if (/^https?:\/\//.test(ref)) continue;
      assert.ok(fs.existsSync(path.join(ROOT, 'admin', ref)), `Missing referenced asset: ${ref}`);
    }
  });
});

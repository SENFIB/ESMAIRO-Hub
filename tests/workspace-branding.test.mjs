import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
test('Shabnam is bundled for web and Android with its license', () => {
  const css = read('../renderer/style.css');
  assert.match(css, /font-family:Shabnam/);
  for (const name of ['shabnam-regular.woff2','shabnam-medium.woff2','shabnam-bold.woff2'])
    assert.ok(statSync(new URL('../renderer/fonts/'+name, import.meta.url)).size > 10000);
  assert.match(read('../renderer/fonts/SHABNAM-LICENSE.txt'), /SIL OPEN FONT LICENSE/);
  assert.match(read('../android/hub/app/src/main/res/values/themes.xml'), /@font\/shabnam/);
  assert.ok(statSync(new URL('../android/hub/app/src/main/res/font/shabnam.ttf', import.meta.url)).size > 10000);
});
test('new installations start in Persian without discarding persisted settings', () => {
  assert.match(read('../renderer/app.js'), /s: \{ lang: 'fa'/);
});
test('Android download removal asks for confirmation before deleting the file', () => {
  const a = read('../android/hub/app/src/main/java/com/esmairo/hub/DownloadManagerActivity.kt');
  assert.match(a, /AlertDialog\.Builder\(this@DownloadManagerActivity\)[\s\S]*?setNegativeButton\([\s\S]*?setPositiveButton\([\s\S]*?DownloadScheduler\.deleteJob\(this@DownloadManagerActivity, j\.id, removeFile = true\)/);
});
test('preview releases reject empty outputs and include SHA-256 manifests', () => {
  const workflow = read('../.github/workflows/build-all.yml');
  assert.match(workflow, /Get-FileHash -Algorithm SHA256/);
  assert.match(workflow, /SHA256SUMS-windows\.txt/);
  assert.match(workflow, /test -s esmairo-output\.apk/);
  assert.match(workflow, /sha256sum esmairo-output\.apk/);
});

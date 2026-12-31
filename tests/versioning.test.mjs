import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('Hub version uses the semantic version format and matches Android', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  const gradle = readFileSync(new URL('../android/hub/app/build.gradle',import.meta.url),'utf8');
  const match = gradle.match(/versionName\s+"([^"]+)"/);
  const code = gradle.match(/versionCode\s+(\d+)/);
  assert.match(pkg.version,/^\d+\.\d+\.\d+$/);
  assert.equal(match?.[1],pkg.version);
  assert.ok(Number(code?.[1]) > 21);
});

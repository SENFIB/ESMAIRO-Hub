import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow = readFileSync(new URL('../.github/workflows/build-all.yml',import.meta.url),'utf8');
test('preview and production publication remain blocked while release gates are unmet', () => {
  for (const name of ['Publish separate Windows preview', 'Publish separate Android preview']) {
    const step = workflow.slice(workflow.indexOf('- name: '+name), workflow.indexOf('\n      - ', workflow.indexOf('- name: '+name)+1));
    assert.match(step, /if:\s*\$\{\{ false \}\}/, name);
  }
  assert.match(workflow, /publish-release:\s*\n\s*#.*\n\s*if:\s*\$\{\{ false \}\}/);
});
test('installer smoke test never disables NSIS integrity checks', () => {
  const script = readFileSync(new URL('../scripts/windows-installer-smoke.ps1',import.meta.url),'utf8');
  assert.doesNotMatch(script.replace(/^\s*#.*$/gm,''), /\/NCRC/i);
  assert.match(script, /Uninstall ESMAIRO Hub\.exe/);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow = readFileSync(new URL('../.github/workflows/build-all.yml',import.meta.url),'utf8');
test('test previews require explicit dispatch and production publication remains blocked', () => {
  for (const [name,input] of [['Publish separate Windows preview','publish_windows_preview'],['Publish separate Android preview','publish_android_preview']]) {
    const step = workflow.slice(workflow.indexOf('- name: '+name), workflow.indexOf('\n      - ', workflow.indexOf('- name: '+name)+1));
    assert.ok(step.includes("github.event_name == 'workflow_dispatch' && inputs."+input), name);
    assert.match(step,/--draft/);
  }
  assert.match(workflow, /publish-release:\s*\n\s*#.*\n\s*if:\s*\$\{\{ false \}\}/);
});
test('installer smoke test never disables NSIS integrity checks', () => {
  const script = readFileSync(new URL('../scripts/windows-installer-smoke.ps1',import.meta.url),'utf8');
  assert.doesNotMatch(script.replace(/^\s*#.*$/gm,''), /\/NCRC/i);
  assert.match(script, /Uninstall ESMAIRO Hub\.exe/);
});

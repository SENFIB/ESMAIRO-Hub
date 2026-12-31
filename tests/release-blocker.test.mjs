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
test('Windows preview repeats clean installs using unchanged verified installer bytes', () => {
  const start=workflow.indexOf('- name: Verify Windows preview executables before upload');
  const end=workflow.indexOf('- name: Publish separate Windows preview',start);
  const step=workflow.slice(start,end);
  assert.match(step,/foreach \(\$iteration in 1\.\.3\)/);
  assert.match(step,/Get-FileHash -Algorithm SHA256/);
  assert.match(step,/EsmairoPreviewSmoke\$iteration/);
  assert.doesNotMatch(step.replace(/^\s*#.*$/gm,''),/\/NCRC/i);
});

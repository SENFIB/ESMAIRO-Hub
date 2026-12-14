// ESMIRO Hub Admin — UI logic (runs in renderer)
const $ = id => document.getElementById(id);
const log = [];
function addLog(text, ok) {
  log.unshift({ text, ok, t: new Date().toLocaleTimeString() });
  $('log').innerHTML = log.slice(0, 20).map(e =>
    `<li><span class="dot ${e.ok ? 'ok' : 'bad'}"></span><span>${e.t}</span> — ${e.text}</li>`).join('');
}
async function refreshStatus() {
  $('status').textContent = 'checking…';
  const j = await window.api.validate('');
  if (j && j.ok) { $('status').textContent = '● Worker online'; $('status').className = 'status ok'; addLog('Worker online', true); }
  else { $('status').textContent = '● Worker error: ' + ((j && j.error) || 'unknown'); $('status').className = 'status bad'; addLog('Worker error: ' + ((j && j.error) || 'unknown'), false); }
}
async function validate() {
  const key = $('key').value.trim();
  if (!key) { $('result').textContent = 'Enter a key first.'; return; }
  $('result').textContent = 'validating…';
  const j = await window.api.validate(key);
  if (j && j.ok) {
    $('result').className = 'result ok';
    $('result').textContent = `Valid ✓ — plan: ${j.plan || 'pro'}, expires: ${j.expires || 'never'}`;
    addLog('Valid: ' + key, true);
  } else {
    $('result').className = 'result bad';
    $('result').textContent = 'Invalid ✗ — ' + ((j && j.error) || 'rejected');
    addLog('Invalid: ' + key, false);
  }
}
$('refresh').onclick = refreshStatus;
$('check').onclick = validate;
$('key').addEventListener('keydown', e => { if (e.key === 'Enter') validate(); });
refreshStatus();

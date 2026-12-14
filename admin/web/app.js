// ESMIRO Hub Admin — web build: talks directly to the license Worker
const WORKER = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
const $ = id => document.getElementById(id);
const log = [];

async function request(url) {
  // The Worker answers invalid keys with HTTP 403 — fetch still resolves, so parse regardless.
  const r = await fetch(url, {
    headers: { 'User-Agent': 'ESMIRO Hub Admin Web' },
    cache: 'no-store'
  });
  const j = await r.json().catch(() => ({ ok: false, error: 'bad response' }));
  return j;
}

function addLog(text, ok) {
  log.unshift({ text, ok, t: new Date().toLocaleTimeString() });
  $('log').innerHTML = log.slice(0, 20).map(e =>
    `<li><span class="dot ${e.ok ? 'ok' : 'bad'}"></span><span>${e.t}</span> — ${e.text}</li>`).join('');
}

async function refreshStatus() {
  $('status').textContent = 'checking…';
  $('status').className = 'status';
  try {
    const j = await request(WORKER + '/');
    if (j && j.ok) {
      $('status').textContent = '● Worker online';
      $('status').className = 'status ok';
      addLog('Worker online', true);
    } else {
      $('status').textContent = '● Worker error: ' + ((j && j.error) || 'unknown');
      $('status').className = 'status bad';
      addLog('Worker error: ' + ((j && j.error) || 'unknown'), false);
    }
  } catch (e) {
    $('status').textContent = '● Worker unreachable — ' + (e && e.message ? e.message : 'offline?');
    $('status').className = 'status bad';
    addLog('Worker unreachable', false);
  }
}

async function validate() {
  const key = $('key').value.trim();
  if (!key) { $('result').textContent = 'Enter a key first.'; return; }
  $('result').textContent = 'validating…';
  $('result').className = 'result';
  try {
    const j = await request(WORKER + '/check?key=' + encodeURIComponent(key));
    if (j && j.ok) {
      $('result').className = 'result ok';
      $('result').textContent = `Valid ✓ — plan: ${j.plan || 'pro'}, expires: ${j.expires || 'never'}`;
      addLog('Valid: ' + key, true);
    } else {
      $('result').className = 'result bad';
      $('result').textContent = 'Invalid ✗ — ' + ((j && j.error) || 'rejected');
      addLog('Invalid: ' + key, false);
    }
  } catch (e) {
    $('result').className = 'result bad';
    $('result').textContent = 'Could not reach the Worker — ' + (e && e.message ? e.message : 'offline?');
    addLog('Worker unreachable', false);
  }
}

$('refresh').onclick = refreshStatus;
$('check').onclick = validate;
$('demo').onclick = () => { $('key').value = 'ESMIRO-DEMO-0000-0000-0000'; };
$('key').addEventListener('keydown', e => { if (e.key === 'Enter') validate(); });
refreshStatus();

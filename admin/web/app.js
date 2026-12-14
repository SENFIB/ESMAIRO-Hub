/* ESMAIRO Hub Admin — web build: full license & subscription manager
   Talks directly to the license Worker. Admin key is stored in sessionStorage. */
const WORKER = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
const $ = id => document.getElementById(id);
const SECRET_KEY = 'esmairo_admin_secret';
const log = [];
let adminSecret = sessionStorage.getItem(SECRET_KEY) || '';
let subs = [];
let selectedKey = null;

/* ---------- helpers ---------- */
function addLog(text, ok) {
  log.unshift({ text, ok, t: new Date().toLocaleTimeString() });
  $('log').innerHTML = log.slice(0, 20).map(e => `<li><span class="dot ${e.ok ? 'ok' : 'bad'}"></span><span>${e.t}</span> — ${e.text}</li>`).join('');
}

function setStatus(ok, text) {
  const dot = $('statusDot');
  const status = $('statusText');
  status.textContent = text;
  dot.className = 'dot' + (ok === true ? ' ok' : ok === false ? ' bad' : '');
}

async function api(path, opts = {}) {
  const headers = Object.assign({ 'User-Agent': 'ESMAIRO Hub Admin Web', 'x-admin-key': adminSecret, 'cache-control': 'no-store' }, opts.headers || {});
  let r;
  try {
    r = await fetch(WORKER + path, Object.assign({ headers, cache: 'no-store' }, opts));
  } catch (e) {
    return { ok: false, error: 'Could not reach the Worker — ' + (e && e.message ? e.message : 'offline?') };
  }
  let j;
  try { j = await r.json(); } catch (_) { j = { ok: false, error: 'Invalid response from Worker' }; }
  if (r.status === 401) {
    adminSecret = ''; sessionStorage.removeItem(SECRET_KEY);
    setStatus(false, 'Disconnected — invalid admin key');
    return { ok: false, error: j.error || 'Invalid admin key', authError: true };
  }
  return j;
}

function fmtDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

function statusBadge(status) {
  const map = { active: 'Active', suspended: 'Suspended', expired: 'Expired', unlimited: 'Unlimited', 'built-in': 'Built-in' };
  const cls = status === 'suspended' ? 'warn' : status === 'expired' ? 'bad' : status === 'built-in' ? 'info' : 'ok';
  return `<span class="badge ${cls}">${map[status] || status}</span>`;
}

/* ---------- render ---------- */
function renderList() {
  const c = $('subs');
  if (!subs.length) { c.innerHTML = '<p class="hint">No subscriptions. Create one above.</p>'; return; }
  c.innerHTML = subs.map(s => {
    const checked = s.key === selectedKey ? ' selected' : '';
    const remaining = s.unlimited ? 'Unlimited' : (s.remainingDays != null ? s.remainingDays + ' days left' : '—');
    const expiry = s.unlimited ? 'never' : fmtDate(s.expiresAt);
    return `<div class="sub-row${checked}" data-key="${s.key}">
      <div class="sub-key">${s.key}</div>
      <div class="sub-meta">${statusBadge(s.status)} <span class="plan">${s.plan}</span> · expires ${expiry} · ${remaining}</div>
    </div>`;
  }).join('');
  c.querySelectorAll('.sub-row').forEach(row => {
    row.addEventListener('click', () => { select(row.getAttribute('data-key')); });
  });
}

function renderDetail(s) {
  const card = $('detailCard');
  if (!s) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  $('detailKey').textContent = s.key;
  const remaining = s.unlimited ? 'Unlimited' : (s.remainingDays != null ? s.remainingDays + ' days left' : '—');
  const expiry = s.unlimited ? 'never' : fmtDate(s.expiresAt);
  let extra = '';
  if (s.suspension && s.suspension.until) {
    extra = ` · suspended until ${new Date(s.suspension.until).toLocaleString()}` + (s.suspension.subtractDays ? ' (days deducted)' : '');
  }
  $('detailBody').innerHTML = `
    <dl class="kv">
      <dt>Plan</dt><dd>${s.plan}</dd>
      <dt>Status</dt><dd>${statusBadge(s.status)} ${remaining}</dd>
      <dt>Created</dt><dd>${fmtDate(s.createdAt)}</dd>
      <dt>Expires</dt><dd>${expiry}${extra}</dd>
    </dl>`;
  const sub = !!s.suspension;
  $('unsuspendBtn').style.display = sub ? '' : 'none';
  $('unlimitedBtn').style.display = (sub || s.unlimited) ? 'none' : '';
  $('limitBtn').style.display = sub ? 'none' : '';
}

function select(key) {
  selectedKey = key;
  renderList();
  const s = subs.find(x => x.key === key);
  renderDetail(s);
  $('detailResult').textContent = '';
}

/* ---------- actions ---------- */
async function loadSubs(announce = true) {
  setStatus(null, 'checking…');
  const r = await api('/admin/keys');
  if (r.authError) { setStatus(false, 'Not connected'); return; }
  if (!r.ok) {
    setStatus(false, 'Worker/admin error');
    addLog('Load failed: ' + (r.error || 'unknown'), false);
    return;
  }
  subs = r.keys || [];
  setStatus(true, 'Worker online — ' + subs.length + ' subscription(s)');
  renderList();
  if (selectedKey) {
    const s = subs.find(x => x.key === selectedKey);
    if (s) { renderDetail(s); } else { selectedKey = null; renderDetail(null); }
  }
  if (announce) addLog('Subscriptions loaded', true);
}

async function createLicense() {
  const mode = document.querySelector('input[name="mode"]:checked').value;
  const key = $('newKey').value.trim();
  const body = { plan: 'pro' };
  if (key) body.key = key;
  if (mode === 'months') body.months = Number($('months').value);
  if (mode === 'days') body.days = Number($('days').value);
  if (mode === 'unlimited') body.unlimited = true;

  $('createResult').textContent = 'creating…'; $('createResult').className = 'result';
  const r = await api('/admin/keys', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (r.authError) { $('createResult').textContent = r.error; return; }
  if (r.ok) {
    $('createResult').textContent = 'Created ' + r.license.key + ' ✓';
    $('createResult').className = 'result ok';
    $('newKey').value = '';
    addLog('Created ' + r.license.key, true);
    await loadSubs();
  } else {
    $('createResult').textContent = r.error || 'Create failed';
    $('createResult').className = 'result bad';
    addLog('Create failed: ' + (r.error || 'unknown'), false);
  }
}

async function extendSub() {
  const s = subs.find(x => x.key === selectedKey);
  if (!s) return;
  const ext = $('extDays').value.trim();
  const body = {};
  if (ext) body.days = Number(ext);
  else body.months = Number($('extMonths').value);
  const r = await api(`/admin/keys/${encodeURIComponent(selectedKey)}/extend`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (r.authError) { $('detailResult').textContent = r.error; return; }
  if (r.ok) { addLog('Extended ' + selectedKey, true); await loadSubs(); $('detailResult').textContent = 'Extended ✓'; $('detailResult').className = 'result ok'; }
  else { $('detailResult').textContent = r.error || 'Failed'; $('detailResult').className = 'result bad'; addLog('Extend failed: ' + (r.error || 'unknown'), false); }
}

async function suspendSub() {
  const s = subs.find(x => x.key === selectedKey);
  if (!s) return;
  const days = Number($('suspDays').value);
  if (!days || days < 1) { $('detailResult').textContent = 'Enter suspension days (1+).'; $('detailResult').className = 'result bad'; return; }
  const body = { days, subtractDays: $('suspSubtract').checked };
  const r = await api(`/admin/keys/${encodeURIComponent(selectedKey)}/suspend`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (r.authError) { $('detailResult').textContent = r.error; return; }
  if (r.ok) { addLog('Suspended ' + selectedKey, true); await loadSubs(); $('detailResult').textContent = 'Suspended ✓'; $('detailResult').className = 'result ok'; }
  else { $('detailResult').textContent = r.error || 'Failed'; $('detailResult').className = 'result bad'; addLog('Suspend failed: ' + (r.error || 'unknown'), false); }
}

async function unsuspendSub() {
  const r = await api(`/admin/keys/${encodeURIComponent(selectedKey)}/unsuspend`, { method: 'POST' });
  if (r.authError) { $('detailResult').textContent = r.error; return; }
  if (r.ok) { addLog('Unsuspended ' + selectedKey, true); await loadSubs(); $('detailResult').textContent = 'Unsuspended ✓'; $('detailResult').className = 'result ok'; }
  else { $('detailResult').textContent = r.error || 'Failed'; $('detailResult').className = 'result bad'; }
}

async function makeUnlimited() {
  const r = await api(`/admin/keys/${encodeURIComponent(selectedKey)}/unlimited`, { method: 'POST' });
  if (r.authError) { $('detailResult').textContent = r.error; return; }
  if (r.ok) { addLog('Unlimited: ' + selectedKey, true); await loadSubs(); $('detailResult').textContent = 'Now unlimited ✓'; $('detailResult').className = 'result ok'; }
  else { $('detailResult').textContent = r.error || 'Failed'; $('detailResult').className = 'result bad'; }
}

async function limitSub() {
  const s = subs.find(x => x.key === selectedKey);
  if (!s) return;
  const ext = $('limDays').value.trim();
  const body = {};
  if (ext) body.days = Number(ext);
  else body.months = Number($('limMonths').value);
  const r = await api(`/admin/keys/${encodeURIComponent(selectedKey)}/limit`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (r.authError) { $('detailResult').textContent = r.error; return; }
  if (r.ok) { addLog('Limited: ' + selectedKey, true); await loadSubs(); $('detailResult').textContent = 'Limited ✓'; $('detailResult').className = 'result ok'; }
  else { $('detailResult').textContent = r.error || 'Failed'; $('detailResult').className = 'result bad'; }
}

async function deleteSub() {
  const s = subs.find(x => x.key === selectedKey);
  if (!s) return;
  if (!confirm('Delete license ' + selectedKey + '? This cannot be undone.')) return;
  const r = await api(`/admin/keys/${encodeURIComponent(selectedKey)}`, { method: 'DELETE' });
  if (r.authError) { $('detailResult').textContent = r.error; return; }
  if (r.ok) {
    addLog('Deleted ' + selectedKey, true);
    selectedKey = null; renderDetail(null);
    await loadSubs();
  } else {
    $('detailResult').textContent = r.error || 'Failed'; $('detailResult').className = 'result bad';
    addLog('Delete failed: ' + (r.error || 'unknown'), false);
  }
}

/* ---------- events ---------- */
function updateMode() {
  const mode = document.querySelector('input[name="mode"]:checked').value;
  $('months').style.display = mode === 'months' ? '' : 'none';
  $('days').style.display = mode === 'days' ? '' : 'none';
}
document.querySelectorAll('input[name="mode"]').forEach(r => r.addEventListener('change', updateMode));

$('connectBtn').onclick = async () => {
  adminSecret = $('secret').value.trim();
  if (!adminSecret) { setStatus(false, 'Enter the admin key'); return; }
  sessionStorage.setItem(SECRET_KEY, adminSecret);
  setStatus(null, 'connecting…');
  const r = await api('/admin/keys');
  if (r.ok) {
    subs = r.keys || [];
    setStatus(true, 'Worker online — ' + subs.length + ' subscription(s)');
    renderList();
    selectedKey = null; renderDetail(null);
    addLog('Connected', true);
  } else {
    $('secret').value = '';
    setStatus(false, r.error || 'Cannot connect');
    if (r.authError) $('loginHint').textContent = 'Wrong admin key or not connected.';
    addLog('Connect failed: ' + (r.error || 'unknown'), false);
  }
};
$('disconnectBtn').onclick = () => {
  adminSecret = ''; sessionStorage.removeItem(SECRET_KEY); selectedKey = null; subs = [];
  $('secret').value = '';
  setStatus(false, 'Disconnected');
  $('subs').innerHTML = 'No subscriptions — connect to load.';
  renderDetail(null);
  addLog('Disconnected', false);
};
$('refreshBtn').onclick = () => loadSubs();
$('createBtn').onclick = createLicense;
$('extendBtn').onclick = extendSub;
$('suspendBtn').onclick = suspendSub;
$('unsuspendBtn').onclick = unsuspendSub;
$('unlimitedBtn').onclick = makeUnlimited;
$('limitBtn').onclick = limitSub;
$('deleteBtn').onclick = deleteSub;

// restore connection from session
(async () => {
  updateMode();
  if (adminSecret) {
    $('secret').value = adminSecret;
    setStatus(null, 'connecting…');
    const r = await api('/admin/keys');
    if (r.ok) {
      subs = r.keys || [];
      setStatus(true, 'Worker online — ' + subs.length + ' subscription(s)');
      renderList();
    } else if (r.authError) { setStatus(false, 'Disconnected'); $('secret').value = ''; }
    else { setStatus(false, 'Worker unreachable'); }
  } else {
    setStatus(false, 'Not connected — enter the admin key');
    $('secret').focus();
  }
})();

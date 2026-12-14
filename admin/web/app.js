/* اسمایرو پارتی — پنل مدیریت (وب)
   مدیریت کامل لایسنس‌ها: ساخت، تمدید، تعلیق، تنظیم دقیقت، غیرمحدود، حذف */
(() => {
  'use strict';

  const WORKER = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
  const SESSION_KEY = 'esmairo_admin_secret';
  const THEME_KEY = 'esmairo_admin_theme';

  const state = { secret: '', subs: [] };

  // ---------- backend request (web fetch OR Electron IPC bridge) ----------
  async function apiRequest(path, { method = 'GET', body, adminSecret } = {}) {
    if (window.api && typeof window.api.request === 'function') {
      return window.api.request(path, { method, body, adminSecret });
    }
    const headers = {
      'User-Agent': 'ESMAIRO Hub Admin Web',
      'x-admin-key': adminSecret || '',
      'accept': 'application/json',
      'cache-control': 'no-store',
    };
    if (body !== undefined && body !== null) headers['content-type'] = 'application/json';
    const r = await fetch(WORKER + path, {
      method,
      headers,
      body: body !== undefined && body !== null ? JSON.stringify(body) : undefined,
    });
    const j = await r.json().catch(() => ({ ok: false, error: 'bad response' }));
    return { status: r.status, json: j };
  }

  // ---------- helpers ----------
  const $ = (id) => document.getElementById(id);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const faNum = (n) => String(n).replace(/[0-9]/g, (d) => FA_DIGITS[+d]);

  function fmtDate(ts) {
    if (!ts) return '—';
    try {
      return new Intl.DateTimeFormat('fa-IR', {
        calendar: 'persian', day: 'numeric', month: 'long', year: 'numeric',
      }).format(new Date(ts));
    } catch (_) {
      return new Date(ts).toLocaleDateString('fa-IR');
    }
  }

  function fmtDateTime(ts) {
    if (!ts) return '—';
    try {
      return new Intl.DateTimeFormat('fa-IR', {
        calendar: 'persian', day: 'numeric', month: 'long', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }).format(new Date(ts));
    } catch (_) {
      return new Date(ts).toLocaleString('fa-IR');
    }
  }

  function nowTs() { return Date.now(); }

  function statusOf(s) {
    if (s.status === 'built-in') return 'builtin';
    if (s.suspension && s.suspension.until > nowTs()) return 'suspended';
    if (s.status === 'unlimited') return 'unlimited';
    if (s.status === 'expired') return 'expired';
    return 'active';
  }

  const STATUS_LABEL = {
    active: 'فعال', unlimited: 'نامحدود', expired: 'منقضی', suspended: 'تعلیق', builtin: 'پیش‌فرض',
  };

  function statusDesc(s) {
    const st = statusOf(s);
    return STATUS_LABEL[st] || st;
  }

  function remainingText(s) {
    if (statusOf(s) === 'builtin') return 'نامحدود';
    if (s.unlimited) return 'نامحدود';
    if (typeof s.remainingDays === 'number') return `مانده: ${faNum(s.remainingDays)} روز`;
    if (s.expiresAt) {
      const d = Math.ceil((s.expiresAt - nowTs()) / 86400000);
      return d > 0 ? `مانده: ${faNum(d)} روز` : 'مانده: صفر روز';
    }
    return 'مانده: —';
  }

  function expiryText(s) {
    if (s.unlimited) return 'پایان: —';
    if (s.expiresAt) return `پایان: ${fmtDate(s.expiresAt)}`;
    return 'پایان: —';
  }

  function createdText(s) {
    if (!s.createdAt) return 'ساخت حساب: —';
    return `ساخت حساب: ${fmtDate(s.createdAt)}`;
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function toast(msg, kind = 'ok') {
    const wrap = $('toastWrap');
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.classList.add('out'), 3200);
    setTimeout(() => el.remove(), 3700);
  }

  // ---------- theme ----------
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    $('themeBtn').textContent = '🌓';
  }
  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(cur === 'light' ? 'dark' : 'light');
  }

  // ---------- tabs ----------
  function switchTab(name) {
    $$('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    $$('.tab-panel').forEach((p) => {
      p.hidden = p.id !== `tab-${name}`;
    });
    if (name === 'codes') renderCodes();
  }

  // ---------- render ----------
  function renderStatusLine(text, state) {
    const line = $('statusLine');
    if (!text) { line.hidden = true; return; }
    line.hidden = false;
    line.classList.remove('ok', 'error');
    if (state === 'ok') line.classList.add('ok');
    if (state === 'error') line.classList.add('error');
    $('statusText').textContent = text;
  }

  function renderStats() {
    const subs = state.subs;
    const total = subs.length;
    const unlimited = subs.filter((s) => statusOf(s) === 'unlimited').length;
    const expired = subs.filter((s) => statusOf(s) === 'expired').length;
    const active = subs.filter((s) => statusOf(s) === 'active').length;
    const soon = subs.filter((s) => statusOf(s) === 'active' && typeof s.remainingDays === 'number' && s.remainingDays <= 7).length;

    const stats = [
      { label: 'همه', num: total, cls: '' },
      { label: 'فعال', num: active, cls: '' },
      { label: 'رو به پایان', num: soon, cls: '' },
      { label: 'منقضی', num: expired, cls: '' },
      { label: 'نامحدود', num: unlimited, cls: '' },
    ];

    const html = stats.map((st) => `
      <div class="stat">
        <div class="num">${faNum(st.num)}</div>
        <div class="label">${esc(st.label)}</div>
      </div>`).join('');

    $('statsRow').innerHTML = html;
    const ss = $('settingsStats');
    if (ss) ss.innerHTML = html;
  }

  function statusClass(s) {
    const st = statusOf(s);
    if (st === 'active') return 'active';
    if (st === 'unlimited') return 'unlimited';
    if (st === 'expired') return 'expired';
    if (st === 'suspended') return 'suspended';
    return 'builtin';
  }

  function cardHtml(s) {
    const st = statusOf(s);
    const name = s.name || (s.key === 'ESMAIRO-DEMO-0000-0000-0000' ? 'کد پیش‌فرض (دمو)' : 'بدون نام');
    const code = s.key;
    const isBuiltin = st === 'builtin';

    const rows = [
      ['مانده', remainingText(s).replace(/^مانده:\s*/, '')],
      ['پایان', s.unlimited ? '—' : (s.expiresAt ? fmtDate(s.expiresAt) : '—')],
      ['ساخت حساب', s.createdAt ? fmtDate(s.createdAt) : '—'],
    ].filter(([, v]) => v !== '—' || true);

    const codeBlock = code
      ? `<div class="sub-code"><span>🔑 کد لایسنس:</span><code class="code">${esc(code)}</code><button class="btn-copy" data-copy="${esc(code)}">کپی</button></div>`
      : `<div class="sub-code"><span class="no-code">بدون کد (هفتهٔ رایگان، خرید خودکار، یا اشتراک دستی)</span></div>`;

    const actions = isBuiltin
      ? ''
      : `<div class="sub-actions">
          <button class="btn-action" data-act="extend30" data-key="${esc(code)}">+۳۰ روز</button>
          <button class="btn-action" data-act="extend" data-key="${esc(code)}">روز دلخواه (اضافه)</button>
          <button class="btn-action" data-act="setDays" data-key="${esc(code)}">📅 تنظیم دقیق روز</button>
          <button class="btn-action" data-act="unlimited" data-key="${esc(code)}">∞ نامحدود</button>
          <button class="btn-action" data-act="limit" data-key="${esc(code)}">⏳ برگرداندن به محدود</button>
          <button class="btn-action warn" data-act="suspend" data-key="${esc(code)}">⏸️ تعلیق</button>
          <button class="btn-action danger" data-act="delete" data-key="${esc(code)}">حذف کاربر</button>
        </div>
        <div class="custom-extend" data-extend-input="${esc(code)}">
          <input type="number" min="1" max="3650" placeholder="روز">
          <button class="btn btn-sm btn-primary" data-apply-extend="${esc(code)}">اعمال</button>
          <button class="btn btn-sm" data-cancel-extend="${esc(code)}">بستن</button>
        </div>`;

    return `<article class="sub-card" data-key="${esc(code)}">
      <div class="sub-head">
        <h3 class="sub-name">${esc(name)} <span class="status-badge ${statusClass(s)}">${esc(statusDesc(s))}</span></h3>
      </div>
      <div class="sub-meta">
        ${rows.map(([k, v]) => `<span><b>${esc(k)}</b>: ${esc(v)}</span>`).join(' ')}
      </div>
      ${codeBlock}
      ${actions}
    </article>`;
  }

  function renderList() {
    const wrap = $('subsList');
    if (!state.subs.length) {
      wrap.innerHTML = '<div class="card"><p class="muted">هنوز لایسنسی نیست — با دکمهٔ «+ ساخت» یک لایسنس بسازید.</p></div>';
      return;
    }
    wrap.innerHTML = state.subs.map(cardHtml).join('');
    renderStats();
  }

  function renderCodes() {
    const wrap = $('codesList');
    if (!state.subs.length) {
      wrap.innerHTML = '<div class="card"><p class="muted">هنوز کدی نیست.</p></div>';
      return;
    }
    wrap.innerHTML = state.subs.map((s) => `
      <div class="code-row">
        <div>
          <div class="code">${esc(s.key)}</div>
          <div class="who">${esc(s.name || (s.key === 'ESMAIRO-DEMO-0000-0000-0000' ? 'کد پیش‌فرض (دمو)' : 'بدون نام'))} · ${esc(statusDesc(s))}</div>
        </div>
        <button class="btn-copy" data-copy="${esc(s.key)}">کپی</button>
      </div>`).join('');
  }

  // ---------- data ----------
  async function loadKeys(announce = true) {
    renderStatusLine('در حال اتصال به Worker…', null);
    let r;
    try {
      r = await apiRequest('/admin/keys', { method: 'GET', adminSecret: state.secret });
    } catch (e) {
      renderStatusLine('نمی‌توان به Worker وصل شد — اتصال اینترنت را بررسی کنید', 'error');
      toast('اتصال به Worker نشد: ' + (e && e.message ? e.message : e), 'error');
      return;
    }
    if (r.status === 401) {
      renderStatusLine('کلید ادمین اشتباه است', 'error');
      toast('کلید ادمین اشتباه است', 'error');
      return;
    }
    if (r.status === 503) {
      renderStatusLine('Worker تنظیمات ADMIN_KEY ندارد — لطفاً در Workers & Pages کلید را اضافه کنید', 'error');
      toast('Worker هنوز تنظیم نشده (ADMIN_KEY)', 'error');
      return;
    }
    const body = r.json || {};
    if (!body.ok) {
      renderStatusLine('خطای Worker: ' + (body.error || 'unknown'), 'error');
      toast('خطای Worker: ' + (body.error || 'unknown'), 'error');
      return;
    }
    state.subs = Array.isArray(body.keys) ? body.keys : [];
    renderList();
    const line = body.keys.length ? `${faNum(body.keys.length)} لایسنس — Worker آنلاین` : 'Worker آنلاین — هیچ لایسنسی نیست';
    renderStatusLine(line, 'ok');
    if (announce) toast('لایسنس‌ها بارگذاری شدند', 'ok');
  }

  async function connect() {
    const key = $('secretInput').value.trim();
    if (!key) {
      toast('کلید ادمین را وارد کنید', 'error');
      return;
    }
    state.secret = key;
    sessionStorage.setItem(SESSION_KEY, key);
    renderStatusLine('در حال اتصال…', null);
    await loadKeys(true);
    if (state.subs.length || $('statusLine').classList.contains('ok')) {
      switchTab('licenses');
      $('loginCard').hidden = true;
    }
  }

  async function disconnect() {
    state.secret = '';
    state.subs = [];
    sessionStorage.removeItem(SESSION_KEY);
    $('secretInput').value = '';
    $('settingsSecret').value = '';
    $('loginCard').hidden = false;
    $('statusLine').hidden = true;
    switchTab('licenses');
    renderStats();
    renderList();
    toast('از پنل خارج شدید', 'info');
  }

  // ---------- actions ----------
  async function adminPost(path, body) {
    return apiRequest(path, { method: 'POST', body, adminSecret: state.secret });
  }

  async function adminDelete(path) {
    return apiRequest(path, { method: 'DELETE', adminSecret: state.secret });
  }

  async function doExtend(key, days, btn) {
    setBusy(btn, true);
    try {
      const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/extend`, days ? { days } : { months: 1 });
      if (r.json && r.json.ok) { toast('تمدید شد ✓', 'ok'); await loadKeys(false); }
      else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
    } catch (e) { toast('خطا: ' + e.message, 'error'); }
    finally { setBusy(btn, false); }
  }

  async function doSetDays(key, days) {
    const body = { days };
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/limit`, body);
    if (r.json && r.json.ok) { toast('تنظیم شد ✓', 'ok'); await loadKeys(false); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doUnlimited(key) {
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/unlimited`, {});
    if (r.json && r.json.ok) { toast('نامحدود شد ✓', 'ok'); await loadKeys(false); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doLimit(key) {
    const days = parseInt(prompt('برای این لایسنس چند روز قرار دهیم؟', '30'), 10);
    if (!days || days < 1) return;
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/limit`, { days });
    if (r.json && r.json.ok) { toast('محدود شد ✓', 'ok'); await loadKeys(false); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doSuspend(key) {
    const days = parseInt(prompt('چند روز تعلیق کنیم؟', '30'), 10);
    if (!days || days < 1) return;
    const subtract = confirm('روزهای تعلیق باید از ماندهٔ لایسنس کسر شود؟ (تأیید = کسر، لغو = بدون کسر)');
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/suspend`, { days, subtractDays: subtract });
    if (r.json && r.json.ok) { toast('تعلیق شد ✓', 'ok'); await loadKeys(false); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doDelete(key) {
    if (!confirm('حذف این لایسنس؟ این عمل قابل بازگشت نیست.')) return;
    const r = await adminDelete(`/admin/keys/${encodeURIComponent(key)}`);
    if (r.json && r.json.ok) { toast('حذف شد ✓', 'ok'); await loadKeys(false); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  function setBusy(btn, busy) {
    if (!btn) return;
    if (busy) {
      if (!btn.dataset.label) btn.dataset.label = btn.textContent;
      btn.disabled = true;
      btn.textContent = '…';
    } else {
      btn.disabled = false;
      btn.textContent = btn.dataset.label || btn.textContent;
      delete btn.dataset.label;
    }
  }

  function openExtendPanel(key) {
    const panel = document.querySelector(`[data-extend-input="${CSS.escape(key)}"]`);
    if (!panel) return;
    panel.classList.toggle('open');
  }

  // ---------- event wiring ----------
  function bindEvents() {
    $('tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (b) switchTab(b.dataset.tab);
    });

    $('themeBtn').addEventListener('click', toggleTheme);
    $('logoutBtn').addEventListener('click', disconnect);

    $('refreshBtn').addEventListener('click', () => loadKeys(true));

    $('connectBtn').addEventListener('click', connect);
    $('settingsConnectBtn').addEventListener('click', () => {
      $('secretInput').value = $('settingsSecret').value;
      connect();
    });

    $('testConnBtn').addEventListener('click', async () => {
      $('workerState').textContent = 'در حال تست…';
      try {
        const r = await apiRequest('/admin/keys', { method: 'GET', adminSecret: state.secret });
        $('workerState').textContent = r.status === 200 && r.json && r.json.ok
          ? 'آنلاین ✓'
          : (r.json && r.json.error ? `خطا: ${r.json.error}` : 'offline');
      } catch (e) {
        $('workerState').textContent = 'خطا: ' + e.message;
      }
    });

    document.addEventListener('click', async (e) => {
      const copy = e.target.closest('[data-copy]');
      if (copy) {
        const text = copy.dataset.copy;
        try { await navigator.clipboard.writeText(text); toast('کپی شد ✓', 'ok'); }
        catch (_) { toast('کپی نشد — متن را دستی انتخاب کنید', 'error'); }
        return;
      }

      const actionBtn = e.target.closest('[data-act]');
      if (actionBtn) {
        const key = actionBtn.dataset.key;
        const act = actionBtn.dataset.act;
        if (act === 'extend30') { await doExtend(key, 30, actionBtn); return; }
        if (act === 'extend') { openExtendPanel(key); return; }
        if (act === 'setDays') {
          const days = parseInt(prompt('چند روز؟ (تنظیم دقیق)', '30'), 10);
          if (days && days >= 1) await doSetDays(key, days);
          return;
        }
        if (act === 'unlimited') { await doUnlimited(key); return; }
        if (act === 'limit') { await doLimit(key); return; }
        if (act === 'suspend') { await doSuspend(key); return; }
        if (act === 'delete') { await doDelete(key); return; }
        return;
      }

      const applyExt = e.target.closest('[data-apply-extend]');
      if (applyExt) {
        const key = applyExt.dataset.applyExtend;
        const panel = document.querySelector(`[data-extend-input="${CSS.escape(key)}"]`);
        const days = parseInt(panel && panel.querySelector('input').value, 10);
        if (!days || days < 1) { toast('روز صحیح وارد کنید', 'error'); return; }
        await doExtend(key, days, applyExt);
        // close panel after apply
        if (panel) panel.classList.remove('open');
        return;
      }

      const cancelExt = e.target.closest('[data-cancel-extend]');
      if (cancelExt) {
        const panel = document.querySelector(`[data-extend-input="${CSS.escape(cancelExt.dataset.cancelExtend)}"]`);
        if (panel) panel.classList.remove('open');
        return;
      }
    });

    // create form
    $('createForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('newName').value.trim() || undefined;
      const key = $('newKey').value.trim() || undefined;
      const modeEl = document.querySelector('input[name="mode"]:checked');
      const mode = modeEl ? modeEl.value : 'months';
      const body = { plan: 'pro' };
      if (name) body.name = name;
      if (key) body.key = key;
      if (mode === 'months') body.months = parseInt($('createMonths').value, 10);
      else if (mode === 'days') {
        const d = parseInt($('createDays').value, 10);
        if (!d || d < 1) { toast('روز را وارد کنید', 'error'); return; }
        body.days = d;
      } else body.unlimited = true;

      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'در حال ساخت…'; }
      try {
        const r = await adminPost('/admin/keys', body);
        if (r.json && r.json.ok) {
          const created = r.json.license ? r.json.license.key : '—';
          toast(`ساخت شد ✓ — ${created}`, 'ok');
          $('newName').value = '';
          $('newKey').value = '';
          $('createHint').textContent = '';
          await loadKeys(false);
          switchTab('licenses');
        } else {
          const err = (r.json && r.json.error) || 'خطا';
          $('createHint').textContent = err;
          $('createHint').classList.add('error');
          toast('خطا: ' + err, 'error');
        }
      } catch (err) {
        toast('خطا: ' + err.message, 'error');
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '➕ ساخت لایسنس'; }
      }
    });

    // Enter to submit login
    $('secretInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') connect(); });
    $('settingsSecret').addEventListener('keydown', (e) => { if (e.key === 'Enter') { $('secretInput').value = $('settingsSecret').value; connect(); } });
  }

  // ---------- mode radios in create form ----------
  function bindModeRadios() {
    // hide/reveal duration pieces by mode
    const applyMode = () => {
      const modeEl = document.querySelector('input[name="mode"]:checked');
      const mode = modeEl ? modeEl.value : 'months';
      $('createMonths').disabled = mode !== 'months';
      $('createDays').disabled = mode !== 'days';
      $('createMonths').style.opacity = mode === 'months' ? '1' : '.45';
      $('createDays').style.opacity = mode === 'days' ? '1' : '.45';
    };
    $$('input[name="mode"]').forEach((r) => r.addEventListener('change', applyMode));
    applyMode();
  }

  // ---------- init ----------
  function init() {
    // theme
    const storedTheme = localStorage.getItem(THEME_KEY) || 'dark';
    applyTheme(storedTheme);

    // seed secret from session
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) {
      state.secret = stored;
      $('secretInput').value = stored;
      $('settingsSecret').value = stored;
      // auto-load silently without a big toast
      loadKeys(false).then(() => {
        if ($('statusLine').classList.contains('ok')) {
          $('loginCard').hidden = true;
        }
      });
    }

    $('workerUrl').textContent = WORKER;

    bindEvents();
    bindModeRadios();

    switchTab('licenses');
  }

  init();
})();

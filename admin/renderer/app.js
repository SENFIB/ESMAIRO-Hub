/* اسمایرو هاب — پنل مدیریت (وب)
   مدیریت کامل لایسنس‌ها: ساخت، تمدید، تعلیق، تنظیم دقیق روز، غیرمحدود، حذف،
   کاربران (ساخت / تغییر رمز)، سفارشات، کدها، قدرت گرفته از، ظاهر */
(() => {
  'use strict';

  const WORKER = 'https://esmairo-hub-license.pocof5-2302.workers.dev';
  const SESSION_KEY = 'esmairo_admin_secret';
  const THEME_KEY = 'esmairo_admin_theme';
  const APPEAR_KEY = 'esmairo_admin_appearance';

  const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
  const faNum = (n) => String(n).replace(/[0-9]/g, (d) => FA_DIGITS[+d]);

  // ---------- backend request ----------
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

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fmtDate(ts) {
    if (!ts) return '—';
    try {
      return new Intl.DateTimeFormat('fa-IR', { calendar: 'persian', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ts));
    } catch (_) { return new Date(ts).toLocaleDateString('fa-IR'); }
  }

  function fmtDateTime(ts) {
    if (!ts) return '—';
    try {
      return new Intl.DateTimeFormat('fa-IR', { calendar: 'persian', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
    } catch (_) { return new Date(ts).toLocaleString('fa-IR'); }
  }

  function nowTs() { return Date.now(); }

  const STATUS_LABEL = {
    active: 'فعال', unlimited: 'نامحدود', expired: 'منقضی', suspended: 'تعلیق', builtin: 'پیش‌فرض',
  };

  function statusOf(s) {
    if (s.status === 'built-in') return 'builtin';
    if (s.suspension && s.suspension.until > nowTs()) return 'suspended';
    if (s.status === 'unlimited') return 'unlimited';
    if (s.status === 'expired') return 'expired';
    return 'active';
  }

  function statusClass(s) { return statusOf(s); }

  function remainingText(s) {
    if (statusOf(s) === 'builtin') return 'نامحدود';
    if (s.unlimited) return 'نامحدود';
    if (typeof s.remainingDays === 'number') return `${faNum(s.remainingDays)} روز`;
    if (s.expiresAt) {
      const d = Math.ceil((s.expiresAt - nowTs()) / 86400000);
      return d > 0 ? `${faNum(d)} روز` : '۰ روز';
    }
    return '—';
  }

  function expiryText(s) {
    if (s.unlimited) return '—';
    if (s.expiresAt) return fmtDate(s.expiresAt);
    return '—';
  }

  const PB_TEXTS = {
    fa: (n) => `قدرت گرفته از ${n}`,
    en: (n) => `Powered by ${n}`,
    ar: (n) => `مُشغَّل بواسطة ${n}`,
  };

  function toast(msg, kind = 'ok') {
    const wrap = $('toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.classList.add('out'), 3200);
    setTimeout(() => el.remove(), 3700);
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

  // ---------- state ----------
  const DEFAULT_APPEARANCE = {
    bg: '#0e1014', card: '#191d27', text: '#e9ecf4', muted: '#8b93a8',
    accent: '#34d399', danger: '#f87171', warn: '#fbbf24', border: '#334155',
    font: 'default', fontSize: 1,
  };

  function loadAppearance() {
    try {
      const raw = localStorage.getItem(APPEAR_KEY);
      if (raw) return { ...DEFAULT_APPEARANCE, ...JSON.parse(raw) };
    } catch (_) {}
    return { ...DEFAULT_APPEARANCE };
  }

  const state = {
    secret: '',
    subs: [],
    users: [],
    poweredByName: '',
    filter: 'all',
    detailKey: null,
    theme: localStorage.getItem(THEME_KEY) || 'dark',
    appearance: loadAppearance(),
  };

  function saveAppearance() {
    try { localStorage.setItem(APPEAR_KEY, JSON.stringify(state.appearance)); } catch (_) {}
  }

  // ---------- theme ----------
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    const b = $('themeBtn');
    if (b) b.textContent = '🌓';
  }

  function toggleTheme() {
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
    applyAppearance();
  }

  function fontStack(key) {
    return ({
      default: '"Vazirmatn", "Segoe UI", Tahoma, "Noto Sans Arabic", system-ui, sans-serif',
      vazir: '"Vazirmatn", Tahoma, system-ui, sans-serif',
      arabic: '"Noto Sans Arabic", "Noto Naskh Arabic", Tahoma, sans-serif',
      serif: 'Georgia, "Times New Roman", serif',
      mono: 'ui-monospace, "SFMono-Regular", Menlo, monospace',
    })[key] || null;
  }

  function applyAppearance() {
    const a = state.appearance;
    const el = document.documentElement;
    const themeVars = a.bg ? {
      '--bg': a.bg,
      '--card': a.card,
      '--text': a.text,
      '--muted': a.muted,
      '--accent': a.accent,
      '--accent-strong': a.accent,
      '--danger': a.danger,
      '--warn': a.warn,
      '--border': a.border,
    } : {};
    Object.entries(themeVars).forEach(([k, v]) => { if (v) el.style.setProperty(k, v); });
    const font = fontStack(a.font);
    if (font) el.style.setProperty('--font', font);
    el.style.setProperty('--fs', (Math.max(0.85, Math.min(1.3, +a.fontSize || 1)) * 15) + 'px');

    // sync the inputs
    if ($('apBg')) $('apBg').value = a.bg;
    if ($('apCard')) $('apCard').value = a.card;
    if ($('apText')) $('apText').value = a.text;
    if ($('apMuted')) $('apMuted').value = a.muted;
    if ($('apAccent')) $('apAccent').value = a.accent;
    if ($('apDanger')) $('apDanger').value = a.danger;
    if ($('apWarn')) $('apWarn').value = a.warn;
    if ($('apBorder')) $('apBorder').value = a.border;
    if ($('apFont')) $('apFont').value = a.font;
    if ($('apFontSize')) {
      $('apFontSize').value = a.fontSize;
      $('apFontSizeVal').textContent = a.fontSize.toFixed(2) + 'rem';
    }
  }

  function resetAppearance() {
    state.appearance = { ...DEFAULT_APPEARANCE };
    saveAppearance();
    applyAppearance();
    toast('ظاهر بازنشانی شد ✓', 'info');
  }

  // ---------- tabs ----------
  function switchTab(name) {
    $$('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    $$('.tab-panel').forEach((p) => { p.hidden = p.id !== `tab-${name}`; });
    if (name === 'codes') renderCodes();
    if (name === 'orders') renderOrders();
    if (name === 'licenses') renderAll();
    if (name === 'settings') renderPoweredBy();
  }

  // ---------- render ----------
  function renderStatusLine(text, state2) {
    const line = $('statusLine');
    if (!text) { line.hidden = true; return; }
    line.hidden = false;
    line.classList.remove('ok', 'error');
    if (state2 === 'ok') line.classList.add('ok');
    if (state2 === 'error') line.classList.add('error');
    $('statusText').textContent = text;
  }

  function statsData() {
    const subs = state.subs;
    return {
      all: subs.length,
      active: subs.filter((s) => statusOf(s) === 'active').length,
      soon: subs.filter((s) => statusOf(s) === 'active' && typeof s.remainingDays === 'number' && s.remainingDays <= 7).length,
      expired: subs.filter((s) => statusOf(s) === 'expired').length,
      unlimited: subs.filter((s) => statusOf(s) === 'unlimited' || statusOf(s) === 'builtin').length,
      suspended: subs.filter((s) => statusOf(s) === 'suspended').length,
    };
  }

  function renderStats() {
    const s = statsData();
    const chips = [
      { key: 'all', label: 'همه', num: s.all, icon: '📋' },
      { key: 'active', label: 'فعال', num: s.active, icon: '✅' },
      { key: 'soon', label: 'رو به پایان', num: s.soon, icon: '⏳' },
      { key: 'expired', label: 'منقضی', num: s.expired, icon: '❌' },
      { key: 'unlimited', label: 'نامحدود', num: s.unlimited, icon: '∞' },
      { key: 'suspended', label: 'معلّق', num: s.suspended, icon: '⏸️' },
    ];
    $('statsRow').innerHTML = chips.map((c) => `
      <button class="stat stat-chip ${state.filter === c.key ? 'active' : ''}" data-filter="${c.key}" type="button">
        <span class="stat-icon">${c.icon}</span>
        <span class="num">${faNum(c.num)}</span>
        <span class="label">${esc(c.label)}</span>
      </button>`).join('');
  }

  function filteredSubs() {
    if (state.filter === 'all') return state.subs;
    if (state.filter === 'soon') return state.subs.filter((s) => statusOf(s) === 'active' && typeof s.remainingDays === 'number' && s.remainingDays <= 7);
    if (state.filter === 'unlimited') return state.subs.filter((s) => statusOf(s) === 'unlimited' || statusOf(s) === 'builtin');
    return state.subs.filter((s) => statusOf(s) === state.filter);
  }

  function cardHtml(s) {
    const st = statusOf(s);
    const name = s.name || (st === 'builtin' ? 'کد پیش‌فرض (دمو)' : 'بدون نام');
    const code = s.key;
    const isBuiltin = st === 'builtin';
    const rows = [
      ['مانده', remainingText(s)],
      ['پایان', s.unlimited ? '—' : expiryText(s)],
      ['ساخت حساب', s.createdAt ? fmtDate(s.createdAt) : '—'],
    ];
    const codeBlock = code
      ? `<div class="sub-code"><span>🔑 کد لایسنس:</span><code class="code">${esc(code)}</code><button class="btn-copy" data-copy="${esc(code)}" type="button">کپی</button></div>`
      : `<div class="sub-code"><span class="no-code">بدون کد</span></div>`;
    return `<article class="sub-card" data-key="${esc(code)}" tabindex="0" role="button" aria-label="مشاهده ${esc(name)}">
      <div class="sub-head">
        <h3 class="sub-name">${esc(name)} <span class="status-badge ${st}">${esc(STATUS_LABEL[st] || st)}</span></h3>
      </div>
      <div class="sub-meta">
        ${rows.map(([k, v]) => `<span><b>${esc(k)}</b>: ${esc(v)}</span>`).join(' ')}
      </div>
      ${codeBlock}
      <div class="sub-cta">${isBuiltin ? '<span class="muted hint">کد دمو قابل ویرایش نیست</span>' : '<span class="muted hint">روی کارت بزنید تا جزئیات و اعمال را ببینید</span>'}</div>
    </article>`;
  }

  function renderList() {
    const wrap = $('subsList');
    const subs = filteredSubs();
    if (!subs.length) {
      wrap.innerHTML = '<div class="card"><p class="muted">لایسنسی پیدا نشد — لطفاً فیلتر متفاوتی را امتحان کنید.</p></div>';
      return;
    }
    wrap.innerHTML = subs.map(cardHtml).join('');
  }

  function renderAll() {
    renderStats();
    renderList();
  }

  function renderCodes() {
    const wrap = $('codesList');
    if (!state.subs.length) {
      wrap.innerHTML = '<div class="card"><p class="muted">هنوز کدی نیست.</p></div>';
      return;
    }
    wrap.innerHTML = state.subs.map((s) => {
      const st = statusOf(s);
      const name = s.name || (st === 'builtin' ? 'کد پیش‌فرض (دمو)' : 'بدون نام');
      return `
      <div class="code-row">
        <div>
          <div class="code">${esc(s.key)}</div>
          <div class="who">${esc(name)} · ${esc(STATUS_LABEL[st] || st)}${st === 'active' ? ' · آزاد' : ''}</div>
        </div>
        <button class="btn-copy" data-copy="${esc(s.key)}" type="button">کپی</button>
      </div>`;
    }).join('');
  }

  function renderOrders() {
    const wrap = $('ordersList');
    const sorted = [...state.subs].filter((s) => statusOf(s) !== 'builtin').sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    if (!sorted.length) {
      wrap.innerHTML = '<div class="card"><p class="muted">هنوز سفارشی ساخته نشده است.</p></div>';
      return;
    }
    wrap.innerHTML = sorted.map((s, i) => {
      const st = statusOf(s);
      const name = s.name || 'بدون نام';
      return `
      <div class="order-row">
        <div class="order-num">#${faNum(i + 1)}</div>
        <div class="order-main">
          <div class="order-name">${esc(name)} <span class="status-badge ${st}">${esc(STATUS_LABEL[st] || st)}</span></div>
          <div class="order-meta"><code class="code-inline" dir="ltr">${esc(s.key)}</code> · ساخته: ${fmtDate(s.createdAt)} · ${s.unlimited ? 'نامحدود' : `پایان: ${fmtDate(s.expiresAt)}`}</div>
        </div>
        <button class="btn-copy" data-copy="${esc(s.key)}" type="button">کپی کد</button>
      </div>`;
    }).join('');
  }

  function renderUsers() {
    const sel = $('changePasswordUser');
    if (!sel) return;
    if (!state.users.length) {
      sel.innerHTML = '<option value="">— کاربر وجود ندارد —</option>';
      return;
    }
    sel.innerHTML = state.users.map((u) => `<option value="${esc(u.name)}">${esc(u.name)}</option>`).join('');
  }

  function renderPoweredBy() {
    const name = state.poweredByName || 'اسماعیل';
    $('poweredByName').value = name;
    $('pbPreviewFa').textContent = PB_TEXTS.fa(name);
    $('pbPreviewEn').textContent = PB_TEXTS.en(name);
    $('pbPreviewAr').textContent = PB_TEXTS.ar(name);
    $('pbNameFa').textContent = name;
    $('pbNameEn').textContent = name;
    $('pbNameAr').textContent = name;
  }

  // ---------- modal detail ----------
  function openDetail(key) {
    const s = state.subs.find((x) => x.key === key);
    if (!s) return;
    state.detailKey = key;
    const isBuiltin = statusOf(s) === 'builtin';
    const name = s.name || (isBuiltin ? 'کد پیش‌فرض (دمو)' : 'بدون نام');
    const st = statusOf(s);
    $('detailTitle').textContent = `🔑 ${name}`;
    $('detailBody').innerHTML = `
      <div class="detail-grid">
        <div class="detail-row"><span>وضعیت</span><span class="status-badge ${st}">${esc(STATUS_LABEL[st] || st)}</span></div>
        <div class="detail-row"><span>کلید</span><code class="code-inline" dir="ltr">${esc(s.key)}</code></div>
        <div class="detail-row"><span>مانده</span><b>${esc(remainingText(s))}</b></div>
        <div class="detail-row"><span>پایان</span><b>${esc(s.unlimited ? 'نامحدود' : expiryText(s))}</b></div>
        <div class="detail-row"><span>ساخت حساب</span><b>${esc(s.createdAt ? fmtDateTime(s.createdAt) : '—')}</b></div>
        ${s.suspension ? `<div class="detail-row"><span>تعلیق تا</span><b>${esc(fmtDateTime(s.suspension.until))}</b></div>` : ''}
      </div>`;
    ['quickExtendBtn', 'quickSetBtn', 'btnExtend30', 'btnUnlimited', 'btnLimit', 'btnSuspend', 'btnUnsuspend', 'btnDelete'].forEach((id) => {
      const b = $(id);
      if (b) b.style.display = isBuiltin ? 'none' : '';
    });
    $('btnUnsuspend').style.display = (!isBuiltin && s.suspension && s.suspension.until > nowTs()) ? '' : 'none';
    $('btnUnlimited').style.display = (!isBuiltin && !s.unlimited && !(s.suspension && s.suspension.until > nowTs())) ? '' : 'none';
    $('btnLimit').style.display = (!isBuiltin && !s.unlimited && !(s.suspension && s.suspension.until > nowTs())) ? '' : 'none';
    $('btnSuspend').style.display = (!isBuiltin && !(s.suspension && s.suspension.until > nowTs())) ? '' : 'none';
    $('quickExtendBtn').style.display = isBuiltin ? 'none' : '';
    $('quickSetBtn').style.display = isBuiltin ? 'none' : '';
    $('quickDays').disabled = isBuiltin;
    $('detailModal').hidden = false;
  }

  function closeDetail() {
    $('detailModal').hidden = true;
    state.detailKey = null;
  }

  // ---------- data ----------
  async function loadKeys(announce) {
    renderStatusLine('در حال اتصال به Worker…', null);
    let r;
    try {
      r = await apiRequest('/admin/keys', { method: 'GET', adminSecret: state.secret });
    } catch (e) {
      renderStatusLine('نمی‌توان به Worker وصل شد — اینترنت را بررسی کنید', 'error');
      toast('اتصال به Worker نشد: ' + (e && e.message ? e.message : e), 'error');
      return;
    }
    if (r.status === 401) {
      renderStatusLine('کلید ادمین اشتباه است', 'error');
      toast('کلید ادمین اشتباه است', 'error');
      return;
    }
    if (r.status === 503) {
      renderStatusLine('Worker تنظیمات ADMIN_KEY ندارد', 'error');
      toast('Worker هنوز تنظیم نشده (ADMIN_KEY)', 'error');
      return;
    }
    const body = r.json || {};
    if (!body.ok) {
      renderStatusLine('خطای Worker: ' + (body.error || 'ناشناخته'), 'error');
      toast('خطای Worker: ' + (body.error || 'ناشناخته'), 'error');
      return;
    }
    state.subs = Array.isArray(body.keys) ? body.keys : [];
    renderAll();
    renderOrders();
    renderCodes();
    const line = `${faNum(state.subs.length)} لایسنس — Worker آنلاین`;
    renderStatusLine(line, 'ok');
    if (announce) toast('لایسنس‌ها بارگذاری شدند', 'ok');
  }

  async function loadUsers() {
    let r;
    try {
      r = await apiRequest('/admin/users', { method: 'GET', adminSecret: state.secret });
    } catch (_) { state.users = []; renderUsers(); return; }
    const body = r.json || {};
    state.users = (body.ok && Array.isArray(body.users)) ? body.users : [];
    renderUsers();
  }

  async function loadPoweredBy() {
    try {
      const r = await apiRequest('/public/settings', { method: 'GET' });
      const body = r.json || {};
      if (body.poweredByName) state.poweredByName = body.poweredByName;
    } catch (_) {}
    renderPoweredBy();
  }

  async function connect() {
    const key = $('secretInput').value.trim();
    if (!key) { toast('کلید ادمین را وارد کنید', 'error'); return; }
    state.secret = key;
    sessionStorage.setItem(SESSION_KEY, key);
    renderStatusLine('در حال اتصال…', null);
    await loadKeys(true);
    await loadUsers();
    await loadPoweredBy();
    if (state.subs.length || $('statusLine').classList.contains('ok')) {
      switchTab('licenses');
      $('loginCard').hidden = true;
    }
  }

  async function disconnect() {
    state.secret = '';
    state.subs = [];
    state.users = [];
    state.poweredByName = '';
    sessionStorage.removeItem(SESSION_KEY);
    $('secretInput').value = '';
    $('settingsSecret').value = '';
    $('loginCard').hidden = false;
    $('statusLine').hidden = true;
    switchTab('licenses');
    renderAll();
    renderOrders();
    renderCodes();
    renderPoweredBy();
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
      if (r.json && r.json.ok) { toast('تمدید شد ✓', 'ok'); await loadKeys(false); if (state.detailKey === key) openDetail(key); }
      else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
    } catch (e) { toast('خطا: ' + (e && e.message ? e.message : e), 'error'); }
    finally { setBusy(btn, false); }
  }

  async function doSetDays(key, days) {
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/set`, { days });
    if (r.json && r.json.ok) { toast('تنظیم شد ✓', 'ok'); await loadKeys(false); if (state.detailKey === key) openDetail(key); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doUnlimited(key) {
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/unlimited`, {});
    if (r.json && r.json.ok) { toast('نامحدود شد ✓', 'ok'); await loadKeys(false); if (state.detailKey === key) openDetail(key); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doLimit(key, days) {
    const body = days ? { days } : { months: 1 };
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/limit`, body);
    if (r.json && r.json.ok) { toast('محدود شد ✓', 'ok'); await loadKeys(false); if (state.detailKey === key) openDetail(key); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doSuspend(key, days, subtract) {
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/suspend`, { days, subtractDays: subtract });
    if (r.json && r.json.ok) { toast('تعلیق شد ✓', 'ok'); await loadKeys(false); if (state.detailKey === key) openDetail(key); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doUnsuspend(key) {
    const r = await adminPost(`/admin/keys/${encodeURIComponent(key)}/unsuspend`, {});
    if (r.json && r.json.ok) { toast('رفع تعلیق شد ✓', 'ok'); await loadKeys(false); if (state.detailKey === key) openDetail(key); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doDelete(key) {
    if (!confirm('حذف این لایسنس؟ این عمل قابل بازگشت نیست.')) return;
    const r = await adminDelete(`/admin/keys/${encodeURIComponent(key)}`);
    if (r.json && r.json.ok) { toast('حذف شد ✓', 'ok'); closeDetail(); await loadKeys(false); }
    else toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
  }

  async function doCreateUser(name, password) {
    const r = await adminPost('/admin/users', { name, password });
    if (r.json && r.json.ok) { toast(`ساخت کاربر شد ✓ — ${name}`, 'ok'); await loadUsers(); return true; }
    toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
    return false;
  }

  async function doChangePassword(name, password) {
    const r = await adminPost(`/admin/users/${encodeURIComponent(name)}/password`, { password });
    if (r.json && r.json.ok) { toast(`رمز تغییر کرد ✓ — ${name}`, 'ok'); await loadUsers(); return true; }
    toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
    return false;
  }

  async function doSavePoweredBy(name) {
    const r = await adminPost('/admin/settings', { poweredByName: name });
    if (r.json && r.json.ok) {
      state.poweredByName = name;
      renderPoweredBy();
      toast('قدرت گرفته از ذخیره شد ✓', 'ok');
      return true;
    }
    toast('خطا: ' + ((r.json && r.json.error) || '—'), 'error');
    return false;
  }

  // ---------- create form ----------
  function bindModeRadios() {
    const applyMode = () => {
      const modeEl = document.querySelector('input[name="mode"]:checked');
      const mode = modeEl ? modeEl.value : 'months';
      const m = $('createMonths'), d = $('createDays');
      if (m) m.disabled = mode !== 'months';
      if (d) d.disabled = mode !== 'days';
      if (m) m.style.opacity = mode === 'months' ? '1' : '.45';
      if (d) d.style.opacity = mode === 'days' ? '1' : '.45';
    };
    $$('input[name="mode"]').forEach((r) => r.addEventListener('change', applyMode));
    applyMode();
  }

  function bindEvents() {
    $('tabs').addEventListener('click', (e) => {
      const b = e.target.closest('.tab');
      if (b) switchTab(b.dataset.tab);
    });

    $('themeBtn').addEventListener('click', toggleTheme);
    $('logoutBtn').addEventListener('click', disconnect);
    $('refreshBtn').addEventListener('click', () => { loadKeys(true); loadUsers(); });

    $('connectBtn').addEventListener('click', connect);
    $('settingsConnectBtn').addEventListener('click', () => {
      $('secretInput').value = $('settingsSecret').value;
      connect();
    });
    $('secretInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') connect(); });
    $('settingsSecret').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { $('secretInput').value = $('settingsSecret').value; connect(); }
    });

    $('testConnBtn').addEventListener('click', async () => {
      $('workerState').textContent = 'در حال تست…';
      try {
        const r = await apiRequest('/admin/keys', { method: 'GET', adminSecret: state.secret });
        $('workerState').textContent = r.status === 200 && r.json && r.json.ok ? 'آنلاین ✓' : (r.json && r.json.error ? `خطا: ${r.json.error}` : 'offline');
      } catch (e) {
        $('workerState').textContent = 'خطا: ' + e.message;
      }
    });

    // stats chips = filters
    $('statsRow').addEventListener('click', (e) => {
      const chip = e.target.closest('.stat-chip');
      if (!chip) return;
      state.filter = chip.dataset.filter;
      renderAll();
    });

    // card click (not on copy buttons)
    $('subsList').addEventListener('click', (e) => {
      if (e.target.closest('[data-copy]')) return;
      const card = e.target.closest('.sub-card');
      if (card) openDetail(card.dataset.key);
    });
    $('subsList').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const card = e.target.closest('.sub-card');
        if (card) { e.preventDefault(); openDetail(card.dataset.key); }
      }
    });

    // modal events
    $('detailClose').addEventListener('click', closeDetail);
    $('detailModal').addEventListener('click', (e) => { if (e.target === $('detailModal')) closeDetail(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDetail(); });

    $('quickExtendBtn').addEventListener('click', async () => {
      const key = state.detailKey; if (!key) return;
      const days = parseInt($('quickDays').value, 10);
      if (!days || days < 1) { toast('روز صحیح وارد کنید', 'error'); return; }
      await doExtend(key, days, $('quickExtendBtn'));
    });

    $('quickSetBtn').addEventListener('click', async () => {
      const key = state.detailKey; if (!key) return;
      const days = parseInt($('quickDays').value, 10);
      if (!days || days < 1) { toast('روز صحیح وارد کنید', 'error'); return; }
      await doSetDays(key, days);
    });

    $('btnExtend30').addEventListener('click', async () => {
      const key = state.detailKey; if (!key) return;
      await doExtend(key, 30, $('btnExtend30'));
    });

    $('btnUnlimited').addEventListener('click', async () => {
      const key = state.detailKey; if (!key) return;
      await doUnlimited(key);
    });

    $('btnLimit').addEventListener('click', async () => {
      const key = state.detailKey; if (!key) return;
      const days = parseInt(prompt('چند روز محدود کنیم؟', '30'), 10);
      if (days && days >= 1) await doLimit(key, days);
    });

    $('btnSuspend').addEventListener('click', async () => {
      const key = state.detailKey; if (!key) return;
      const days = parseInt(prompt('برای چند روز تعلیق کنیم؟', '30'), 10);
      if (!days || days < 1) return;
      const subtract = confirm('روزهای تعلیق از ماندهٔ لایسنس کسر شود؟ (تأیید = کسر، لغو = بدون کسر)');
      await doSuspend(key, days, subtract);
    });

    $('btnUnsuspend').addEventListener('click', async () => {
      const key = state.detailKey; if (!key) return;
      await doUnsuspend(key);
    });

    $('btnDelete').addEventListener('click', async () => {
      const key = state.detailKey; if (!key) return;
      await doDelete(key);
    });

    // copy buttons (global, works for any .code / [data-copy])
    document.addEventListener('click', async (e) => {
      const copy = e.target.closest('[data-copy]');
      if (copy) {
        const text = copy.dataset.copy;
        try { await navigator.clipboard.writeText(text); toast('کپی شد ✓', 'ok'); }
        catch (_) { toast('کپی نشد', 'error'); }
        e.stopPropagation();
        return;
      }
    });

    // create activation code form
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
        toast('خطا: ' + (err && err.message ? err.message : err), 'error');
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '➕ ساخت لایسنس'; }
      }
    });

    // create user form
    $('createUserForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('newUserName').value.trim();
      const password = $('newUserPassword').value;
      const hint = $('userHint');
      if (!name || !password) { hint.textContent = 'نام و رمز را وارد کنید'; hint.classList.add('error'); return; }
      if (password.length < 8) { hint.textContent = 'رمز باید حداقل ۸ کاراکتر باشد'; hint.classList.add('error'); return; }
      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'در حال ساخت…'; }
      const ok = await doCreateUser(name, password);
      if (ok) {
        $('newUserName').value = '';
        $('newUserPassword').value = '';
        hint.textContent = '';
        hint.classList.remove('error');
      } else {
        hint.textContent = 'ساخت ناموفق — نام تکراری یا رمز نامعتبر';
        hint.classList.add('error');
      }
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '➕ ساخت کاربر'; }
    });

    // change password form
    $('changePasswordForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('changePasswordUser').value;
      const password = $('newUserPassword2').value;
      const hint = $('passwordHint');
      if (!name) { hint.textContent = 'کاربر را انتخاب کنید'; hint.classList.add('error'); return; }
      if (!password || password.length < 8) { hint.textContent = 'رمز باید حداقل ۸ کاراکتر باشد'; hint.classList.add('error'); return; }
      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'در حال تغییر…'; }
      const ok = await doChangePassword(name, password);
      if (ok) {
        $('newUserPassword2').value = '';
        hint.textContent = '';
        hint.classList.remove('error');
      } else {
        hint.textContent = 'تغییر رمز ناموفق';
        hint.classList.add('error');
      }
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '🔑 تغییر رمز'; }
    });

    // powered-by save
    $('savePoweredByBtn').addEventListener('click', async () => {
      const name = $('poweredByName').value.trim();
      if (!name) { toast('نام را وارد کنید', 'error'); return; }
      const btn = $('savePoweredByBtn');
      setBusy(btn, true);
      await doSavePoweredBy(name);
      setBusy(btn, false);
      $('poweredByHint').textContent = '';
    });

    // appearance inputs
    const bindPicker = (id, key, isColor) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => {
        state.appearance[key] = el.value;
        saveAppearance();
        applyAppearance();
      });
    };
    bindPicker('apBg', 'bg', true);
    bindPicker('apCard', 'card', true);
    bindPicker('apText', 'text', true);
    bindPicker('apMuted', 'muted', true);
    bindPicker('apAccent', 'accent', true);
    bindPicker('apDanger', 'danger', true);
    bindPicker('apWarn', 'warn', true);
    bindPicker('apBorder', 'border', true);

    const fontSel = $('apFont');
    if (fontSel) fontSel.addEventListener('change', () => { state.appearance.font = fontSel.value; saveAppearance(); applyAppearance(); });

    const sizeRange = $('apFontSize');
    if (sizeRange) sizeRange.addEventListener('input', () => {
      state.appearance.fontSize = parseFloat(sizeRange.value);
      saveAppearance();
      applyAppearance();
    });

    $('resetAppearanceBtn').addEventListener('click', resetAppearance);
  }

  // ---------- init ----------
  function init() {
    applyTheme(state.theme);
    applyAppearance();

    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) {
      state.secret = stored;
      $('secretInput').value = stored;
      $('settingsSecret').value = stored;
      loadKeys(false)
        .then(() => loadUsers())
        .then(() => loadPoweredBy())
        .then(() => {
          if ($('statusLine').classList.contains('ok')) {
            $('loginCard').hidden = true;
          }
        });
    } else {
      loadPoweredBy();
    }

    $('workerUrl').textContent = WORKER;

    bindEvents();
    bindModeRadios();

    switchTab('licenses');
    renderPoweredBy();
  }

  init();
})();

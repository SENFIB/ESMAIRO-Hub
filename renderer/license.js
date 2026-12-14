// ESMAIRO Hub — license gate.
// Renders the license page (login / register / redeem), enforces the free/premium
// tier, and exposes brand config + limits to app.js. No external resources.
// The License server (Worker) URL is a fixed default baked into the app — the
// worker is deployed by the maintainers and the app simply talks to it.
window.ESMAIRO = (() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAY = 864e5;
  const FREE_APPS = 5, FREE_FOLDERS = 1;
  const DEFAULT_BRAND = 'ESMAIRO Hub';
  const DEFAULT_POWER = 'قدرت گرفته از اسماعیل';
  const LOGO = '<svg width="54" height="54" viewBox="0 0 64 64"><defs><linearGradient id="eg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc7a"/><stop offset="1" stop-color="#b8902a"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#eg)"/><g fill="#14110a"><circle cx="32" cy="33" r="7.5"/><circle cx="32" cy="13.5" r="4.5"/><circle cx="49.5" cy="42" r="4.5"/><circle cx="14.5" cy="42" r="4.5"/></g><g stroke="#14110a" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M32 25.5 L32 18"/><path d="M45 36.5 L36.5 31"/><path d="M19 36.5 L27.5 31"/></g></svg>';

  let st = {
    mode: 'guest',      // 'guest' | 'free' | 'premium' | 'expired' | 'suspended'
    brand: DEFAULT_BRAND,
    power: DEFAULT_POWER,
    contact: '', site: '',
    name: null, token: null, exp: 0, hadSub: false, updated: 0, offline: false,
    freeMode: false,    // user explicitly chose the free (limited) edition
    locked: false,      // license page is currently rendered
  };

  // ---------------- persistence ----------------
  async function readFile() {
    try { return (await api.licenseGet()) || {}; } catch { return {}; }
  }
  async function writeFile(patch) {
    const cur = await readFile();
    const next = { ...cur, ...patch, updated: Date.now() };
    try { await api.licenseSave(next); } catch {}
    st.token = next.token || null; st.exp = next.exp || 0; st.hadSub = !!next.hadSub; st.updated = next.updated; st.freeMode = !!next.freeMode;
    return next;
  }

  // ---------------- network ----------------
  async function loadConfig() {
    try {
      const r = await api.licenseApi({ op: 'config', body: {} });
      const c = r && r.data;
      if (r && r.status && c && !c.err) {
        if (c.brand) st.brand = c.brand;
        if (c.power) st.power = c.power;
        if (c.contact) st.contact = c.contact;
        if (c.site) st.site = c.site;
        return true;
      }
    } catch {}
    return false;
  }
  async function call(op, body, auth) {
    try {
      const r = await api.licenseApi({ op, body: body || {}, auth: auth || st.token || '' });
      if (!r) return { status: 0, data: { err: 'offline' } };
      return r;
    } catch { return { status: 0, data: { err: 'offline' } }; }
  }
  const meOnline = async () => {
    if (!st.token) return null;
    const r = await call('me', {}, st.token);
    const d = r && r.data;
    if (r && r.status === 200 && d && !d.err) return d.user;
    if (r && r.status === 401) return { unauthorized: true };
    return null;
  };

  // ---------------- mode resolution ----------------
  async function resolve() {
    const file = await readFile();
    st.token = file.token || null;
    st.exp = file.exp || 0;
    st.hadSub = !!file.hadSub;
    st.freeMode = !!file.freeMode;
    st.offline = false;
    if (!st.token) {
      // no token: free if the user explicitly chose the free edition, otherwise guest (gate)
      st.mode = st.freeMode ? 'free' : 'guest';
      return st.mode;
    }
    const now = Date.now();
    if (st.exp <= now) {
      // expired / never-paid: free if the user opted into the free edition, else gate
      if (st.freeMode) { st.mode = 'free'; return st.mode; }
      st.mode = st.hadSub ? 'expired' : 'free';
      return st.mode;
    }
    // token exists; verify online (fall back to local exp when offline)
    const u = await meOnline();
    if (u && u.suspended) {
      st.name = u.name || file.name || null;
      st.exp = u.exp || st.exp;
      st.mode = 'suspended';
      st.notice = '⛔ حساب شما موقتاً غیرفعال شده است — با پشتیبان تماس بگیرید';
      await writeFile({ token: st.token, name: st.name, exp: st.exp, hadSub: st.hadSub, freeMode: st.freeMode, updated: Date.now() });
      return st.mode;
    }
    if (u && !u.unauthorized) {
      st.name = u.name || file.name || null;
      st.exp = u.exp || st.exp;
      st.mode = st.exp > now ? 'premium' : (st.hadSub ? 'expired' : 'free');
      if (st.mode === 'premium') st.freeMode = false;
      await writeFile({ token: st.token, name: st.name, exp: st.exp, hadSub: st.mode === 'premium', freeMode: st.freeMode });
    } else if (u && u.unauthorized) {
      st.mode = st.hadSub ? 'expired' : 'guest';
      if (st.mode === 'guest') { st.token = null; st.freeMode = false; }
      await writeFile({ token: st.mode === 'guest' ? null : st.token, exp: st.mode === 'guest' ? 0 : st.exp, hadSub: st.hadSub, freeMode: st.freeMode });
    } else {
      st.offline = true; st.mode = st.exp > now ? 'premium' : (st.hadSub ? 'expired' : 'free');
      if (st.mode === 'premium') st.freeMode = false;
      await writeFile({ token: st.token, name: file.name || st.name || null, exp: st.exp, hadSub: st.mode === 'premium', freeMode: st.freeMode });
    }
    return st.mode;
  }

  // ---------------- helpers exposed to app.js ----------------
  const isPremium = () => st.mode === 'premium';
  const isFree = () => st.mode === 'free';
  const isGuest = () => st.mode === 'guest' || st.mode === 'expired' || st.mode === 'suspended';
  const isGated = () => st.locked;
  const isFreeTier = () => st.mode === 'free';

  const limits = () => {
    const free = isFreeTier();
    const addedApps = window.ESMAIRO_ITEMS ? window.ESMAIRO_ITEMS().apps : 0;
    const addedFolders = window.ESMAIRO_ITEMS ? window.ESMAIRO_ITEMS().folders : 0;
    return { free, apps: { cur: addedApps, max: free ? FREE_APPS : Infinity }, folders: { cur: addedFolders, max: free ? FREE_FOLDERS : Infinity } };
  };
  const itemTypeOk = (kind) => {
    if (isPremium()) return { ok: true };
    const L = limits();
    if (kind === 'folder') {
      if (L.folders.cur >= FREE_FOLDERS) return { ok: false, reason: 'folder' };
    } else {
      if (L.apps.cur >= FREE_APPS) return { ok: false, reason: 'app' };
    }
    return { ok: true };
  };

  // ---------------- license page render ----------------
  function page() {
    const notice = st.mode === 'expired'
      ? '<div class="e-ban">⚠️ لایسنس شما منقضی شده است. لطفاً کد جدید وارد کنید یا دوباره وارد شوید.</div>'
      : st.notice
        ? '<div class="e-ban">' + esc(st.notice) + '</div>'
        : (st.freeMode ? '<div class="e-ban e-off">نسخه رایگان فعال است — برای دسترسی کامل، کد فعال‌سازی وارد کنید.</div>' : '');
    const tabActive = (id) => (st.tab || 'login') === id ? ' on' : '';
    return `
<style>
#gate{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:22px;overflow:auto;background:radial-gradient(900px 480px at 50% -10%,#d4af3722,transparent 60%),radial-gradient(700px 480px at 50% 110%,#7a5cff12,transparent 60%),#0b0b0f;color:#e9e2d3;font-family:inherit;direction:rtl;text-align:center}
#gate .e-card{width:100%;max-width:420px;background:color-mix(in srgb,#17171f 82%,transparent);border:1px solid #ffffff1c;border-radius:20px;padding:22px;box-shadow:0 20px 60px #000c;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);display:flex;flex-direction:column;gap:14px}
#gate h1{font-size:26px;font-weight:800;background:linear-gradient(135deg,#f6dc7a,#d4af37);-webkit-background-clip:text;background-clip:text;color:transparent;margin:0}
#gate .e-sub{color:#9a9486;margin-top:-8px;font-size:14px}
#gate .e-logo{filter:drop-shadow(0 8px 24px #d4af3750);margin:0 auto}
#gate .e-tabs{display:flex;gap:2px;background:#101016;border:1px solid #ffffff14;border-radius:13px;padding:3px}
#gate .e-tabs button{flex:1;border:0;background:none;color:#9a9486;font-weight:700;padding:8px 4px;border-radius:10px;cursor:pointer;font-size:13.5px;transition:.2s;font-family:inherit}
#gate .e-tabs button.on{background:linear-gradient(135deg,#f3d46b,#b8902a);color:#1a1405}
#gate input{width:100%;background:#101016;border:1px solid #ffffff18;border-radius:12px;padding:12px 14px;color:#f1ece0;font-family:inherit;outline:none;text-align:right;font-size:15px}
#gate input:focus{border-color:#d4af37;box-shadow:0 0 0 3px #d4af3722}
#gate input::placeholder{color:#6f6a5f}
#gate .e-btn{border:0;border-radius:13px;padding:12px 16px;font-weight:800;color:#1a1405;background:linear-gradient(135deg,#f6dc7a,#b8902a);cursor:pointer;font-size:15.5px;font-family:inherit;transition:.2s;box-shadow:0 8px 24px #d4af3733}
#gate .e-btn:hover{filter:brightness(1.07)}
#gate .e-btn:disabled{opacity:.55;cursor:default}
#gate .e-err{color:#ff6b6b;font-size:13px;min-height:18px}
#gate .e-ban{background:#3d2a1022;border:1px solid #ffb54a55;color:#ffb54a;border-radius:12px;padding:9px 12px;font-size:13px;text-align:center}
#gate .e-ban.e-off{border-color:#4cc38a55;color:#4cc38a;background:#10352d22}
#gate .e-field{display:flex;flex-direction:column;gap:6px;text-align:right}
#gate .e-field label{font-size:12.5px;color:#9a9486}
#gate .e-note{font-size:12px;color:#7d7768;line-height:1.8}
#gate .e-foot{font-size:12.5px;color:#8b8578;line-height:2}
#gate .e-foot b{color:#d4af37;font-weight:800}
#gate .e-free{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;background:none;border:1px dashed #ffffff24;border-radius:13px;padding:11px 14px;color:#d8d2c2;font-weight:700;font-size:13.5px;cursor:pointer;font-family:inherit;transition:.2s}
#gate .e-free:hover{border-color:#d4af37;color:#f6dc7a;background:#d4af3712}
#gate .e-help{font-size:12.5px;color:#9a9486;line-height:1.9}
</style>
<div id="gate">
  <div class="e-card">
    <div class="e-logo">${LOGO}</div>
    <div><h1>${esc(st.brand)}</h1><p class="e-sub">ورود، ثبت‌نام و فعال‌سازی اشتراک</p></div>
    ${notice}
    <div class="e-tabs">
      <button data-e="login" class="${tabActive('login')}">ورود</button>
      <button data-e="register" class="${tabActive('register')}">ثبت‌نام</button>
      <button data-e="redeem" class="${tabActive('redeem')}">کد فعال‌سازی</button>
    </div>
    <form class="e-form" id="eForm">
      <div class="e-field" ${st.tab === 'redeem' ? 'hidden' : ''}><label>نام کاربری</label><input id="eUser" autocomplete="off" autocapitalize="none" dir="ltr" placeholder="مثلاً ali"></div>
      <div class="e-field" ${st.tab === 'redeem' ? 'hidden' : ''}><label>رمز (حداقل ۶ کاراکتر)</label><input id="ePass" type="password" autocomplete="off" dir="ltr" placeholder="••••••••"></div>
      <div class="e-field" ${st.tab === 'redeem' ? '' : 'hidden'}><label>کد فعال‌سازی (ESM-XXXX-XXXX-XXXX)</label><input id="eCode" autocomplete="off" dir="ltr" placeholder="ESM-XXXX-XXXX-XXXX"></div>
      <button type="submit" class="e-btn" id="eBtn">${(st.tab || 'login') === 'register' ? 'ثبت‌نام و ورود' : (st.tab || 'login') === 'redeem' ? 'وارد کردن کد' : 'ورود'}</button>
      <div class="e-err" id="eErr"></div>
      <div class="e-help" id="eHelp"></div>
    </form>
    <button class="e-free" id="eFree" type="button">🆓 ادامه با نسخه رایگان · محدودیت‌ها فعال است</button>
    <div class="e-note">نسخه رایگان: فقط افزودن تا ۵ برنامه و ۱ پوشه؛ سایر بخش‌ها قفل می‌مانند. با وارد کردن کد فعال‌سازی می‌توانید به نسخه کامل ارتقا دهید.</div>
  </div>
  <div class="e-foot"><b>${esc(st.power)}</b>${st.contact ? '<br><span>تماس: ' + esc(st.contact) + '</span>' : ''}${st.site ? '<br><a href="${esc(st.site)}" style="color:#d4af37">${esc(st.site)}</a>' : ''}</div>
</div>`;
  }

  const label = () => ({ login: 'ورود', register: 'ثبت‌نام و ورود', redeem: 'وارد کردن کد' }[st.tab || 'login']);

  function errMsg(code, mode) {
    const by = {
      bad_username: 'نام کاربری باید ۳ تا ۲۰ حرف باشد',
      short_pass: 'رمز باید حداقل ۶ کاراکتر باشد',
      taken: 'این نام کاربری قبلاً ثبت شده — وارد شوید',
      bad_login: 'نام کاربری یا رمز اشتباه است',
      bad_code: 'کد اشتباه است',
      used_code: 'این کد قبلاً استفاده شده است',
      rate: 'خیلی زیاد تلاش شد — لطفاً چند دقیقه بعد امتحان کنید',
      relogin: 'لطفاً دوباره وارد شوید',
      not_configured: 'سرویس لایسنس پیکربندی نشده',
      missing_code: 'لطفاً کد فعال‌سازی را وارد کنید',
      offline: 'اتصال برقرار نیست — اینترنت خود را بررسی کنید',
      server: 'خطای سرور — دوباره امتحان کنید',
      other: 'احتمالاً شما قبل از این وارد شده‌اید؛ دوباره وارد شوید',
      bad_op: 'خطای پیکربندی',
      banned: 'این نام کاربری ممنوع است',
    };
    return by[code] || by[String(code || '').toLowerCase()] || (code ? 'خطا (' + esc(code) + ')' : 'خطا — دوباره امتحان کنید');
  }

  // Convert any raw/server response into a humanized Persian message — never surfaces JSON.
  function describeResult(r) {
    const d = (r && r.data) || {};
    const status = r && r.status;
    if (!status || status === 0) return 'اتصال برقرار نیست — اینترنت خود را بررسی کنید.';
    if (status === 404) return 'سرویس لایسنس در دسترس نیست — لطفاً اتصال شبکه را بررسی کنید و دوباره تلاش کنید.';
    if (status === 429) return 'خیلی زیاد تلاش شد — لطفاً چند دقیقه بعد امتحان کنید.';
    if (status === 401 && d && d.err) return errMsg(d.err);
    const code = d && (d.err || d.why);
    return errMsg(code);
  }

  function toast(txt) {
    let t = document.querySelector('#eToast');
    if (!t) { t = document.createElement('div'); t.id = 'eToast'; t.style.cssText = 'position:fixed;bottom:22px;inset-inline:0;text-align:center;z-index:200;pointer-events:none'; document.body.append(t); }
    t.innerHTML = '<span style="background:#000d;border:1px solid #b8902a;color:#f1ece0;border-radius:12px;padding:10px 20px;font-weight:700;box-shadow:0 10px 30px #000">' + esc(txt) + '</span>';
    t.firstElementChild.style.opacity = '1';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { t.firstElementChild.style.opacity = '0'; }, 2500);
  }

  function renderGate() {
    const app = document.querySelector('#app');
    if (!app) return;
    app.outerHTML = page();
    st.locked = true;
    // wire
    document.querySelectorAll('#gate .e-tabs button').forEach((b) => b.addEventListener('click', () => { st.tab = b.dataset.e; renderGate(); }));
    const root = document.querySelector('#gate');

    const freeBtn = document.querySelector('#eFree');
    if (freeBtn) freeBtn.addEventListener('click', async () => {
      try {
        const cur = await readFile();
        await writeFile({ freeMode: true, token: cur.token || null, name: cur.name || null, exp: cur.exp || 0, hadSub: !!cur.hadSub });
      } catch {}
      location.reload();
    });

    document.querySelector('#eForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = document.querySelector('#eErr'), btn = document.querySelector('#eBtn');
      const mode = st.tab || 'login';
      const name = (document.querySelector('#eUser').value || '').trim();
      const pass = (document.querySelector('#ePass').value || '');
      const code = (document.querySelector('#eCode').value || '').trim().toUpperCase();
      err.textContent = ''; btn.disabled = true; btn.textContent = 'در حال …';
      if (mode === 'redeem' && !code) { err.textContent = 'کد فعال‌سازی وارد کنید'; btn.disabled = false; btn.textContent = label(); return; }
      if (mode !== 'redeem' && (!name || !pass)) { err.textContent = 'نام کاربری و رمز را کامل وارد کنید'; btn.disabled = false; btn.textContent = label(); return; }
      try {
        if (mode === 'login') {
          const r = await call('login', { username: name, password: pass });
          const d = r && r.data;
          if (r && r.status === 200 && d && d.token) { await writeFile({ token: d.token, name: d.user.name, exp: d.user.exp, hadSub: false, freeMode: false, updated: Date.now() }); location.reload(); return; }
          err.textContent = describeResult(r);
        } else if (mode === 'register') {
          const r = await call('register', { username: name, password: pass });
          const d = r && r.data;
          if (r && r.status === 200 && d && d.token) { await writeFile({ token: d.token, name: d.user.name, exp: d.user.exp || 0, hadSub: false, freeMode: false, updated: Date.now() }); location.reload(); return; }
          err.textContent = describeResult(r);
        } else {
          const r = await call('redeem', { code }, st.token);
          const d = r && r.data;
          if (r && r.status === 200 && d && d.ok) { await writeFile({ exp: d.user.exp, hadSub: true, freeMode: false, updated: Date.now() }); location.reload(); return; }
          if (r && r.status === 401) err.textContent = 'لطفاً ابتدا وارد شوید یا ثبت‌نام کنید';
          else err.textContent = describeResult(r);
        }
      } catch (e2) { err.textContent = 'اتصال برقرار نیست — اینترنت خود را بررسی کنید'; }
      btn.disabled = false; btn.textContent = label();
    });
  }

  const showGate = (notice) => {
    st.notice = notice || null;
    st.locked = true;
    renderGate();
  };

  // ---------------- init / check ----------------
  async function boot() {
    await loadConfig();
    const mode = await resolve();
    if (mode === 'guest' || mode === 'expired' || mode === 'suspended') { showGate(); return 'gate'; }
    return mode === 'premium' ? 'premium' : 'free';
  }

  async function check() {
    if (st.locked) return 'gate';
    const mode = await resolve();
    if (mode === 'guest' || mode === 'expired' || mode === 'suspended') { showGate(); return 'gate'; }
    return mode === 'premium' ? 'premium' : 'free';
  }

  function setMode(mode) {
    st.mode = mode === 'premium' ? 'premium' : 'free';
    st.locked = false;
  }
  function refreshBrand() { return st.brand; }
  function refreshPower() { return st.power; }
  function contact() { return st.contact; }
  function site() { return st.site; }

  return {
    boot, check, setMode, showGate, renderGate, isGated, isPremium, isFree, isGuest, isFreeTier, limits, itemTypeOk,
    refreshBrand, refreshPower, contact, site, FREE_APPS, FREE_FOLDERS,
    renderGate, esc,
    get token() { return st.token; },
    get name() { return st.name; },
    get exp() { return st.exp; },
    get offline() { return st.offline; },
    get freeMode() { return st.freeMode; },
    get hadSub() { return st.hadSub; },
  };
})();

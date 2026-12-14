const APP_ID = 'com.esmairo.hub';
const encoder = new TextEncoder();
const PLANS = Object.freeze({
  month: { months: 1, usdt: 3, toman: 300000 },
  quarter: { months: 3, usdt: 8, toman: 800000 },
  year: { months: 12, usdt: 28, toman: 2800000 }
});
const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
  'access-control-allow-headers': 'content-type,authorization,x-nowpayments-sig',
  'access-control-max-age': '86400',
  'cache-control': 'no-store'
};

function json(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: { ...corsHeaders, 'content-type': 'application/json; charset=utf-8' } });
}
function b64url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function hex(bytes) { return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join(''); }
async function sha256(value) { return hex(await crypto.subtle.digest('SHA-256', encoder.encode(value))); }
async function hmac(secret, value, algorithm = 'SHA-256') {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: algorithm }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
}
function secureEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  let diff = a.length ^ b.length;
  const size = Math.max(a.length, b.length);
  for (let i = 0; i < size; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
async function bodyOf(request) {
  const size = Number(request.headers.get('content-length') || 0);
  if (size > 8192) throw new Error('Request body too large.');
  return await request.json();
}
function requireAdmin(request, env) {
  const configured = env.ADMIN_TOKEN;
  const supplied = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  return Boolean(configured && supplied && secureEqual(configured, supplied));
}
function iso(ms) { return ms == null ? null : new Date(ms).toISOString(); }
function normalizeEmail(value) { return String(value || '').trim().toLowerCase(); }
function validEmail(value) { return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value); }
function addMonths(timestamp, months) {
  const date = new Date(timestamp), day = date.getUTCDate();
  date.setUTCDate(1); date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.getTime();
}
function safeText(value, max = 3000) { return String(value || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max); }
async function bodyHash(request) { return sha256(request.headers.get('cf-connecting-ip') || 'unknown'); }

async function sendOwnerEmail(env, type, payload) {
  if (!env.MAIL_SCRIPT_URL || !env.MAIL_SHARED_SECRET) throw new Error('Email delivery is not configured.');
  const response = await fetch(env.MAIL_SCRIPT_URL, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secret: env.MAIL_SHARED_SECRET, type, ...payload })
  });
  if (!response.ok) throw new Error('Email sender rejected the request.');
  const result = await response.json().catch(() => ({}));
  if (!result.ok) throw new Error('Email sender did not confirm delivery.');
}

async function activate(request, env) {
  if (!env.DB) return json({ ok: false, error: 'License database is not configured.' }, 503);
  let body;
  try { body = await bodyOf(request); } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400); }
  const license = String(body.license || '').trim();
  const deviceId = String(body.deviceId || '').trim();
  if (body.appId !== APP_ID) return json({ ok: false, error: 'License is for a different app.' }, 403);
  if (!/^ESM-[A-Za-z0-9_-]{40,60}$/.test(license)) return json({ ok: false, error: 'License code is invalid.' }, 401);
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(deviceId)) return json({ ok: false, error: 'Device identifier is invalid.' }, 400);

  try {
    const keyHash = await sha256(license);
    const item = await env.DB.prepare('SELECT id, plan, expires_at, max_devices, revoked_at, status FROM licenses WHERE key_hash = ? LIMIT 1').bind(keyHash).first();
    if (!item || item.revoked_at || item.status === 'pending') return json({ ok: false, error: 'License code is invalid or not paid.' }, 401);
    const now = Date.now();
    if (item.expires_at != null && now >= Number(item.expires_at)) return json({ ok: false, error: 'License has expired.' }, 403);

    const activation = await env.DB.prepare(`
      INSERT INTO activations (license_id, device_id, first_seen, last_seen)
      SELECT ?, ?, ?, ?
      WHERE EXISTS (SELECT 1 FROM licenses WHERE id = ? AND revoked_at IS NULL AND (status IS NULL OR status = 'active'))
        AND (EXISTS (SELECT 1 FROM activations WHERE license_id = ? AND device_id = ?)
          OR (SELECT COUNT(*) FROM activations WHERE license_id = ?) < ?)
      ON CONFLICT (license_id, device_id) DO UPDATE SET last_seen = excluded.last_seen
    `).bind(item.id, deviceId, now, now, item.id, item.id, deviceId, item.id, Number(item.max_devices) || 1).run();
    if (!activation.meta || Number(activation.meta.changes) === 0) {
      const stillValid = await env.DB.prepare('SELECT revoked_at, status FROM licenses WHERE id = ?').bind(item.id).first();
      if (!stillValid || stillValid.revoked_at || stillValid.status === 'pending') return json({ ok: false, error: 'License code is invalid or revoked.' }, 401);
      return json({ ok: false, error: 'Device activation limit reached.' }, 403);
    }
    return json({ ok: true, plan: item.plan, expiresAt: iso(item.expires_at), appId: APP_ID });
  } catch {
    return json({ ok: false, error: 'License service is temporarily unavailable.' }, 503);
  }
}

async function admin(request, env, url) {
  if (!env.ADMIN_TOKEN) return json({ ok: false, error: 'Admin API is not configured.' }, 503);
  if (!requireAdmin(request, env)) return json({ ok: false, error: 'Unauthorized.' }, 401);
  if (!env.DB) return json({ ok: false, error: 'License database is not configured.' }, 503);

  if (url.pathname === '/admin/licenses' && request.method === 'POST') {
    let body;
    try { body = await bodyOf(request); } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400); }
    const customer = safeText(body.customer, 160);
    const maxDevices = Math.max(1, Math.min(20, Math.floor(Number(body.maxDevices) || 1)));
    let expiresAt = null;
    if (body.durationMonths != null) {
      const months = Math.floor(Number(body.durationMonths));
      if (![1, 3, 6, 12, 24].includes(months)) return json({ ok: false, error: 'Duration must be 1, 3, 6, 12 or 24 months.' }, 400);
      expiresAt = addMonths(Date.now(), months);
    } else if (body.expiresAt != null && String(body.expiresAt).trim()) {
      expiresAt = typeof body.expiresAt === 'number' ? body.expiresAt : Date.parse(body.expiresAt);
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return json({ ok: false, error: 'expiresAt must be a future date.' }, 400);
    } else {
      expiresAt = addMonths(Date.now(), 1);
    }
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const code = `ESM-${b64url(bytes)}`;
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare('INSERT INTO licenses (id, key_hash, customer, plan, created_at, expires_at, max_devices, revoked_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, \'active\')')
        .bind(id, await sha256(code), customer, 'premium', Date.now(), expiresAt, maxDevices).run();
      return json({ ok: true, license: code, id, plan: 'premium', customer, expiresAt: iso(expiresAt), maxDevices, warning: 'Copy this code now. It is shown only once.' }, 201);
    } catch { return json({ ok: false, error: 'Could not create license.' }, 503); }
  }

  if (url.pathname === '/admin/licenses' && request.method === 'GET') {
    try {
      const result = await env.DB.prepare(`SELECT l.id, l.customer, l.plan, l.created_at AS createdAt, l.expires_at AS expiresAt,
        l.max_devices AS maxDevices, l.revoked_at AS revokedAt, l.status,
        (SELECT COUNT(*) FROM activations a WHERE a.license_id = l.id) AS activatedDevices
        FROM licenses l ORDER BY l.created_at DESC LIMIT 500`).all();
      return json({ ok: true, licenses: result.results || [] });
    } catch { return json({ ok: false, error: 'Could not list licenses.' }, 503); }
  }

  const listDevices = url.pathname.match(/^\/admin\/licenses\/([\w-]+)\/devices$/);
  if (listDevices && request.method === 'GET') {
    try {
      const result = await env.DB.prepare('SELECT device_id AS deviceId, first_seen AS firstSeen, last_seen AS lastSeen FROM activations WHERE license_id = ? ORDER BY last_seen DESC').bind(listDevices[1]).all();
      return json({ ok: true, devices: result.results || [] });
    } catch { return json({ ok: false, error: 'Could not list device activations.' }, 503); }
  }

  const revoke = url.pathname.match(/^\/admin\/licenses\/([\w-]+)\/revoke$/);
  if (revoke && request.method === 'POST') {
    try {
      const result = await env.DB.prepare('UPDATE licenses SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').bind(Date.now(), revoke[1]).run();
      return Number(result.meta?.changes) ? json({ ok: true }) : json({ ok: false, error: 'License not found or already revoked.' }, 404);
    } catch { return json({ ok: false, error: 'Could not revoke license.' }, 503); }
  }

  const removeDevice = url.pathname.match(/^\/admin\/licenses\/([\w-]+)\/devices\/([A-Za-z0-9._:%-]+)$/);
  if (removeDevice && request.method === 'DELETE') {
    try {
      const deviceId = decodeURIComponent(removeDevice[2]);
      await env.DB.prepare('DELETE FROM activations WHERE license_id = ? AND device_id = ?').bind(removeDevice[1], deviceId).run();
      return json({ ok: true });
    } catch { return json({ ok: false, error: 'Could not remove device.' }, 503); }
  }

  return json({ ok: false, error: 'Not found.' }, 404);
}

async function purchaseRequest(request, env) {
  if (!env.DB) return json({ ok: false, error: 'Database is not configured.' }, 503);
  if (!env.MAIL_SCRIPT_URL || !env.MAIL_SHARED_SECRET) return json({ ok: false, error: 'Email delivery is not configured yet.' }, 503);
  let body;
  try { body = await bodyOf(request); } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400); }
  const email = normalizeEmail(body.email);
  if (!validEmail(email)) return json({ ok: false, error: 'Enter a valid email address.' }, 400);
  if (body.language !== 'fa') return json({ ok: false, error: 'This request form is only for Persian-language purchases.' }, 400);
  const selected = PLANS[String(body.plan || '')];
  if (!selected) return json({ ok: false, error: 'Unknown subscription plan.' }, 400);
  const digest = await sha256(email), now = Date.now(), cutoff = now - 86400000;
  try {
    const claimed = await env.DB.prepare(`INSERT INTO purchase_requests (email_hash, last_sent_at) VALUES (?, ?)
      ON CONFLICT(email_hash) DO UPDATE SET last_sent_at = excluded.last_sent_at WHERE purchase_requests.last_sent_at <= ?`)
      .bind(digest, now, cutoff).run();
    if (Number(claimed.meta?.changes) === 0) return json({ ok: false, error: 'A purchase request was already sent from this email in the last 24 hours.' }, 429);
    try {
      await sendOwnerEmail(env, 'purchase', { email, plan: `${selected.months} month(s)`, language: 'fa' });
    } catch {
      await env.DB.prepare('DELETE FROM purchase_requests WHERE email_hash = ? AND last_sent_at = ?').bind(digest, now).run();
      return json({ ok: false, error: 'Could not send the request. Please try again later.' }, 503);
    }
    return json({ ok: true });
  } catch { return json({ ok: false, error: 'Could not submit the request.' }, 503); }
}

async function feedback(request, env) {
  if (!env.DB) return json({ ok: false, error: 'Database is not configured.' }, 503);
  if (!env.MAIL_SCRIPT_URL || !env.MAIL_SHARED_SECRET) return json({ ok: false, error: 'Email delivery is not configured yet.' }, 503);
  let body;
  try { body = await bodyOf(request); } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400); }
  const email = normalizeEmail(body.email), message = safeText(body.message, 4000);
  if (!validEmail(email)) return json({ ok: false, error: 'Enter a valid email address.' }, 400);
  if (message.length < 5) return json({ ok: false, error: 'Feedback must be at least 5 characters.' }, 400);
  const now = Date.now(), digest = await sha256(email), cutoff = now - 3600000;
  try {
    const claimed = await env.DB.prepare(`INSERT INTO feedback_limits (email_hash, last_sent_at) VALUES (?, ?)
      ON CONFLICT(email_hash) DO UPDATE SET last_sent_at = excluded.last_sent_at WHERE feedback_limits.last_sent_at <= ?`)
      .bind(digest, now, cutoff).run();
    if (Number(claimed.meta?.changes) === 0) return json({ ok: false, error: 'Please wait before sending more feedback from this email.' }, 429);
    try { await sendOwnerEmail(env, 'feedback', { email, message, language: ['fa', 'en', 'ar'].includes(body.language) ? body.language : 'en' }); }
    catch {
      await env.DB.prepare('DELETE FROM feedback_limits WHERE email_hash = ? AND last_sent_at = ?').bind(digest, now).run();
      return json({ ok: false, error: 'Could not send feedback. Please try again later.' }, 503);
    }
    return json({ ok: true });
  } catch { return json({ ok: false, error: 'Could not submit feedback.' }, 503); }
}

async function checkout(request, env) {
  if (!env.DB) return json({ ok: false, error: 'Database is not configured.' }, 503);
  if (!env.NOWPAYMENTS_API_KEY || !env.NOWPAYMENTS_IPN_SECRET || !env.LICENSE_SIGNING_SECRET) return json({ ok: false, error: 'USDT checkout is not configured yet.' }, 503);
  let body;
  try { body = await bodyOf(request); } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400); }
  const selected = PLANS[String(body.plan || '')];
  const deviceId = String(body.deviceId || '').trim();
  if (!selected) return json({ ok: false, error: 'Unknown subscription plan.' }, 400);
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(deviceId) || body.appId !== APP_ID) return json({ ok: false, error: 'Invalid app or device.' }, 400);
  if (!['en', 'ar'].includes(body.language)) return json({ ok: false, error: 'USDT checkout is only available in English and Arabic.' }, 400);
  const now = Date.now(), ipDigest = await bodyHash(request);
  try {
    const slot = await env.DB.prepare(`INSERT INTO checkout_limits (ip_hash, last_created_at) VALUES (?, ?)
      ON CONFLICT(ip_hash) DO UPDATE SET last_created_at = excluded.last_created_at WHERE checkout_limits.last_created_at <= ?`)
      .bind(ipDigest, now, now - 60000).run();
    if (Number(slot.meta?.changes) === 0) return json({ ok: false, error: 'Please wait before starting another checkout.' }, 429);
  } catch { return json({ ok: false, error: 'Could not start checkout.' }, 503); }
  const id = crypto.randomUUID(), accessToken = b64url(crypto.getRandomValues(new Uint8Array(32)));
  try {
    const code = `ESM-${b64url(await hmac(env.LICENSE_SIGNING_SECRET, `${id}|${deviceId}`))}`;
    const keyHash = await sha256(code);
    await env.DB.prepare("INSERT INTO licenses (id, key_hash, customer, plan, created_at, expires_at, max_devices, revoked_at, status) VALUES (?, ?, '', 'premium', ?, NULL, 1, NULL, 'pending')")
      .bind(id, keyHash, now).run();
    await env.DB.prepare('INSERT INTO payment_orders (id, license_id, device_id, months, price_usdt, access_token_hash, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, id, deviceId, selected.months, selected.usdt, await sha256(accessToken), 'creating', now).run();
    const callback = new URL('/v1/payments/nowpayments/ipn', request.url).toString();
    const provider = await fetch('https://api.nowpayments.io/v1/invoice', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.NOWPAYMENTS_API_KEY },
      body: JSON.stringify({
        price_amount: selected.usdt, price_currency: 'usd', pay_currency: 'usdttrc20',
        ipn_callback_url: callback, order_id: id,
        order_description: `ESMAIRO Hub Premium ${selected.months} month${selected.months === 1 ? '' : 's'}`,
        success_url: `${new URL('/', request.url).origin}/health`, cancel_url: `${new URL('/', request.url).origin}/health`
      })
    });
    const invoice = await provider.json().catch(() => ({}));
    if (!provider.ok || !invoice.invoice_url) {
      await env.DB.prepare("UPDATE payment_orders SET status = 'failed' WHERE id = ?").bind(id).run();
      await env.DB.prepare("UPDATE licenses SET status = 'pending', revoked_at = ? WHERE id = ?").bind(Date.now(), id).run();
      return json({ ok: false, error: 'Could not create a USDT checkout. Check payment-provider configuration.' }, 502);
    }
    await env.DB.prepare("UPDATE payment_orders SET status = 'waiting', payment_url = ?, provider_invoice_id = ? WHERE id = ?")
      .bind(String(invoice.invoice_url), String(invoice.id || ''), id).run();
    return json({ ok: true, orderId: id, accessToken, checkoutUrl: invoice.invoice_url, months: selected.months, amountUsdt: selected.usdt });
  } catch { return json({ ok: false, error: 'Could not create checkout.' }, 503); }
}

function sortedJson(value) {
  if (Array.isArray(value)) return value.map(sortedJson);
  if (value && typeof value === 'object') return Object.keys(value).sort().reduce((out, key) => { out[key] = sortedJson(value[key]); return out; }, {});
  return value;
}
async function nowpaymentsWebhook(request, env) {
  if (!env.NOWPAYMENTS_IPN_SECRET || !env.DB || !env.LICENSE_SIGNING_SECRET) return json({ ok: false }, 503);
  const raw = await request.text();
  if (raw.length > 16384) return json({ ok: false }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ ok: false }, 400); }
  const supplied = String(request.headers.get('x-nowpayments-sig') || '').toLowerCase();
  const expected = hex(await hmac(env.NOWPAYMENTS_IPN_SECRET, JSON.stringify(sortedJson(body)), 'SHA-512'));
  if (!supplied || !secureEqual(supplied, expected)) return json({ ok: false }, 401);
  if (body.payment_status !== 'finished') return json({ ok: true, ignored: true });
  const id = String(body.order_id || '');
  if (!/^[\w-]{20,80}$/.test(id)) return json({ ok: false }, 400);
  try {
    const order = await env.DB.prepare('SELECT id, months, status FROM payment_orders WHERE id = ? LIMIT 1').bind(id).first();
    if (!order) return json({ ok: false }, 404);
    if (order.status === 'paid') return json({ ok: true, duplicate: true });
    const now = Date.now(), expiresAt = addMonths(now, Number(order.months));
    await env.DB.prepare("UPDATE licenses SET status = 'active', created_at = ?, expires_at = ? WHERE id = ? AND status = 'pending'").bind(now, expiresAt, id).run();
    await env.DB.prepare("UPDATE payment_orders SET status = 'paid', paid_at = ?, provider_payment_id = ? WHERE id = ? AND status != 'paid'")
      .bind(now, String(body.payment_id || ''), id).run();
    return json({ ok: true });
  } catch { return json({ ok: false }, 503); }
}

async function checkoutStatus(request, env) {
  if (!env.DB || !env.LICENSE_SIGNING_SECRET) return json({ ok: false, error: 'Checkout is not configured.' }, 503);
  let body;
  try { body = await bodyOf(request); } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400); }
  const id = String(body.orderId || ''), token = String(body.accessToken || '');
  if (!id || !token) return json({ ok: false, error: 'Missing checkout reference.' }, 400);
  try {
    const order = await env.DB.prepare('SELECT id, device_id, months, access_token_hash, status, paid_at FROM payment_orders WHERE id = ? LIMIT 1').bind(id).first();
    if (!order || !secureEqual(order.access_token_hash, await sha256(token))) return json({ ok: false, error: 'Checkout reference is invalid.' }, 404);
    if (order.status !== 'paid') return json({ ok: true, status: order.status, paid: false });
    const code = `ESM-${b64url(await hmac(env.LICENSE_SIGNING_SECRET, `${id}|${order.device_id}`))}`;
    const license = await env.DB.prepare('SELECT expires_at FROM licenses WHERE id = ? AND status = \'active\'').bind(id).first();
    return json({ ok: true, status: 'paid', paid: true, license: code, expiresAt: iso(license?.expires_at), months: order.months });
  } catch { return json({ ok: false, error: 'Could not read checkout status.' }, 503); }
}

const ADMIN_HTML = `<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ESMAIRO Hub Admin</title><style>
:root{color-scheme:dark;font-family:system-ui,Tahoma,sans-serif;background:#10131b;color:#eef}body{max-width:850px;margin:20px auto;padding:0 14px}main{background:#191e2a;padding:20px;border-radius:16px;border:1px solid #30384a}h1{font-size:22px}label{display:block;margin:12px 0 6px}input,select,button{box-sizing:border-box;width:100%;padding:11px;border-radius:9px;border:1px solid #3b455a;background:#101520;color:#eef;font:inherit}button{margin-top:10px;background:#6965e8;border:0;font-weight:700;cursor:pointer}button:disabled{opacity:.6}.muted{color:#aab2c5}.row{display:grid;grid-template-columns:1fr 1fr;gap:8px}.license{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid #30384a}.license small{display:block;color:#aab2c5;word-break:break-all}.license button{width:auto;margin:0;background:#713b4b}.code{display:none;white-space:pre-wrap;word-break:break-all;padding:12px;background:#101520;border-radius:9px}.error{color:#ff9797}@media(max-width:560px){.row{grid-template-columns:1fr}.license{align-items:flex-start;flex-direction:column}.license button{width:100%}}</style><main><h1>پنل مدیریت ESMAIRO Hub</h1><p class="muted">صدور و مدیریت لایسنس‌های همین برنامه. توکن فقط در حافظهٔ همین نشست می‌ماند و ذخیره نمی‌شود.</p><section id="login"><label>توکن ادمین Cloudflare</label><input id="token" type="password" autocomplete="off"><button id="connect">ورود امن</button></section><section id="panel" hidden><h2>صدور لایسنس دستی</h2><label>ایمیل یا نام خریدار (اختیاری)</label><input id="customer" maxlength="160"><label>مدت اشتراک</label><select id="months"><option value="1">۱ ماه</option><option value="3">۳ ماه</option><option value="6">۶ ماه</option><option value="12">۱۲ ماه</option><option value="24">۲۴ ماه</option></select><label>حداکثر دستگاه</label><select id="devices"><option value="1">۱ دستگاه</option><option value="2">۲ دستگاه</option><option value="3">۳ دستگاه</option></select><div class="row"><button id="issue">صدور کد</button><button id="refresh">به‌روزرسانی فهرست</button></div><p id="message" class="muted"></p><pre id="code" class="code"></pre><button id="copy" hidden>کپی کد</button><h2>لایسنس‌های صادرشده</h2><div id="list" class="muted"></div></section></main><script>
const $=id=>document.getElementById(id);let adminToken='';
async function call(path,method,body){const headers={authorization:'Bearer '+adminToken};if(body)headers['content-type']='application/json';const r=await fetch(location.origin+path,{method:method||'GET',headers,body:body?JSON.stringify(body):undefined});const d=await r.json().catch(()=>({}));if(!r.ok||d.ok===false)throw Error(d.error||'درخواست ناموفق بود');return d}
function say(text,error){$('message').textContent=text;$('message').className=error?'error':'muted'}
async function loadLicenses(){try{const d=await call('/admin/licenses');const list=$('list');list.replaceChildren();if(!d.licenses||!d.licenses.length){list.textContent='هنوز لایسنسی صادر نشده.';return}for(const x of d.licenses){const row=document.createElement('div');row.className='license';const info=document.createElement('div');const title=document.createElement('b');title.textContent=x.customer||x.id.slice(0,8);const meta=document.createElement('small');meta.textContent=(x.revokedAt?'لغو شده':(x.status||'فعال'))+' · '+(x.expiresAt?new Date(Number(x.expiresAt)).toLocaleDateString('fa-IR'):'نامشخص')+' · '+(x.activatedDevices||0)+'/'+(x.maxDevices||1)+' دستگاه';info.append(title,meta);row.append(info);if(!x.revokedAt){const revoke=document.createElement('button');revoke.textContent='لغو لایسنس';revoke.onclick=async()=>{if(!confirm('این لایسنس فوراً لغو شود؟'))return;try{await call('/admin/licenses/'+encodeURIComponent(x.id)+'/revoke','POST');say('لایسنس لغو شد.');await loadLicenses()}catch(e){say(e.message,true)}};row.append(revoke)}list.append(row)}}catch(e){say(e.message,true)}}
$('connect').onclick=async()=>{const candidate=$('token').value.trim();if(!candidate){say('توکن ادمین را وارد کن.',true);return}adminToken=candidate;try{await call('/admin/licenses');$('token').value='';$('login').hidden=true;$('panel').hidden=false;say('اتصال برقرار شد.');await loadLicenses()}catch(e){adminToken='';say(e.message,true)}};
$('issue').onclick=async()=>{if(!adminToken)return;say('در حال صدور…');$('code').style.display='none';$('copy').hidden=true;try{const d=await call('/admin/licenses','POST',{customer:$('customer').value.trim(),durationMonths:Number($('months').value),maxDevices:Number($('devices').value)});$('code').textContent=d.license;$('code').style.display='block';$('copy').hidden=false;say('کد فقط یک‌بار نمایش داده می‌شود؛ همین حالا کپی و برای خریدار ارسال کن.');await loadLicenses()}catch(e){say(e.message,true)}};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').textContent);say('کد کپی شد.')}catch(e){say('کد را از کادر انتخاب و کپی کن.')}};$('refresh').onclick=loadLicenses;
</script></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    if (url.pathname === '/health' && request.method === 'GET') return json({ ok: true, service: 'ESMAIRO Hub License API' });
    if (url.pathname === '/admin' && request.method === 'GET') return new Response(ADMIN_HTML, { headers: { ...corsHeaders, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
    if (url.pathname === '/v1/plans' && request.method === 'GET') {
      const language = url.searchParams.get('language');
      return json({ ok: true, currency: language === 'fa' ? 'TOMAN' : 'USDT', plans: Object.entries(PLANS).map(([id, plan]) => ({ id, months: plan.months, price: language === 'fa' ? plan.toman : plan.usdt })) });
    }
    if (url.pathname === '/v1/activate' && request.method === 'POST') return activate(request, env);
    if (url.pathname === '/v1/purchase-request' && request.method === 'POST') return purchaseRequest(request, env);
    if (url.pathname === '/v1/feedback' && request.method === 'POST') return feedback(request, env);
    if (url.pathname === '/v1/checkout' && request.method === 'POST') return checkout(request, env);
    if (url.pathname === '/v1/checkout/status' && request.method === 'POST') return checkoutStatus(request, env);
    if (url.pathname === '/v1/payments/nowpayments/ipn' && request.method === 'POST') return nowpaymentsWebhook(request, env);
    if (url.pathname.startsWith('/admin/')) return admin(request, env, url);
    return json({ ok: false, error: 'Not found.' }, 404);
  }
};

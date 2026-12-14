const APP_ID = 'com.esmairo.hub';
const encoder = new TextEncoder();
const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
  'access-control-allow-headers': 'content-type,authorization',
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
async function sha256(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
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
    const item = await env.DB.prepare('SELECT id, plan, expires_at, max_devices, revoked_at FROM licenses WHERE key_hash = ? LIMIT 1').bind(keyHash).first();
    if (!item || item.revoked_at) return json({ ok: false, error: 'License code is invalid or revoked.' }, 401);
    const now = Date.now();
    if (item.expires_at != null && now >= Number(item.expires_at)) return json({ ok: false, error: 'License has expired.' }, 403);

    // A single conditional INSERT makes the device cap safe against parallel activation requests.
    const activation = await env.DB.prepare(`
      INSERT INTO activations (license_id, device_id, first_seen, last_seen)
      SELECT ?, ?, ?, ?
      WHERE EXISTS (SELECT 1 FROM licenses WHERE id = ? AND revoked_at IS NULL)
        AND (EXISTS (SELECT 1 FROM activations WHERE license_id = ? AND device_id = ?)
          OR (SELECT COUNT(*) FROM activations WHERE license_id = ?) < ?)
      ON CONFLICT (license_id, device_id) DO UPDATE SET last_seen = excluded.last_seen
    `).bind(item.id, deviceId, now, now, item.id, item.id, deviceId, item.id, Number(item.max_devices) || 1).run();
    if (!activation.meta || Number(activation.meta.changes) === 0) {
      const stillValid = await env.DB.prepare('SELECT revoked_at FROM licenses WHERE id = ?').bind(item.id).first();
      if (!stillValid || stillValid.revoked_at) return json({ ok: false, error: 'License code is invalid or revoked.' }, 401);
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
    const customer = String(body.customer || '').trim().slice(0, 160);
    const maxDevices = Math.max(1, Math.min(20, Math.floor(Number(body.maxDevices) || 1)));
    let expiresAt = null;
    if (body.expiresAt != null && String(body.expiresAt).trim()) {
      expiresAt = typeof body.expiresAt === 'number' ? body.expiresAt : Date.parse(body.expiresAt);
      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return json({ ok: false, error: 'expiresAt must be a future date or null.' }, 400);
    }
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const code = `ESM-${b64url(bytes)}`;
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare('INSERT INTO licenses (id, key_hash, customer, plan, created_at, expires_at, max_devices, revoked_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL)')
        .bind(id, await sha256(code), customer, 'premium', Date.now(), expiresAt, maxDevices).run();
      return json({ ok: true, license: code, id, plan: 'premium', customer, expiresAt: iso(expiresAt), maxDevices, warning: 'Copy this code now. It is shown only once.' }, 201);
    } catch { return json({ ok: false, error: 'Could not create license.' }, 503); }
  }

  if (url.pathname === '/admin/licenses' && request.method === 'GET') {
    try {
      const result = await env.DB.prepare(`SELECT l.id, l.customer, l.plan, l.created_at AS createdAt, l.expires_at AS expiresAt,
        l.max_devices AS maxDevices, l.revoked_at AS revokedAt,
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    if (url.pathname === '/health' && request.method === 'GET') return json({ ok: true, service: 'ESMAIRO Hub License API' });
    if (url.pathname === '/v1/activate' && request.method === 'POST') return activate(request, env);
    if (url.pathname.startsWith('/admin/')) return admin(request, env, url);
    return json({ ok: false, error: 'Not found.' }, 404);
  }
};

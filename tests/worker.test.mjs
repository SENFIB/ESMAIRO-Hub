import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { __resetRateLimitCacheForTests } from '../license-worker/worker.js';

function createMemoryKV() {
  const store = new Map();
  return {
    store,
    async get(key, type = 'text') {
      const entry = store.get(key);
      if (!entry) return null;
      if (entry.expiresAt && entry.expiresAt <= Date.now()) {
        store.delete(key);
        return null;
      }
      if (type === 'json') return JSON.parse(entry.value);
      return entry.value;
    },
    async put(key, value, opts = {}) {
      const expiresAt = opts.expirationTtl ? Date.now() + opts.expirationTtl * 1000 : null;
      store.set(key, { value: String(value), expiresAt });
    },
    async delete(key) {
      store.delete(key);
    },
    async list({ prefix = '', limit = 1000, cursor } = {}) {
      const matched = [];
      for (const [k, entry] of store.entries()) {
        if (entry.expiresAt && entry.expiresAt <= Date.now()) {
          store.delete(k);
          continue;
        }
        if (!prefix || k.startsWith(prefix)) matched.push(k);
      }
      matched.sort();
      const start = cursor ? Number(cursor) : 0;
      const slice = matched.slice(start, start + limit);
      const next = start + slice.length;
      const done = next >= matched.length;
      return {
        keys: slice.map(name => ({ name })),
        list_complete: done,
        cursor: done ? undefined : String(next),
      };
    },
  };
}

const TEST_ADMIN_KEY = 'TestAdminKey-9876543210-SuperSecret';
const ORIGIN_ALLOWED = 'https://senfib.github.io';
const ORIGIN_EVIL = 'https://evil.example.com';

async function call(env, path, { method = 'GET', body, token, csrf, origin, ip = '203.0.113.10' } = {}) {
  const headers = { 'cf-connecting-ip': ip };
  if (origin) headers.origin = origin;
  if (token) headers.authorization = `Bearer ${token}`;
  if (csrf) headers['x-csrf-token'] = csrf;
  let payload;
  if (body !== undefined) {
    headers['content-type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const req = new Request(`https://worker.test${path}`, { method, headers, body: payload });
  const res = await worker.fetch(req, env);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* csv or raw text */ }
  return { status: res.status, headers: res.headers, text, json };
}

async function loginAsAdmin(env, ip = '203.0.113.10') {
  const r = await call(env, '/admin/auth/login', {
    method: 'POST',
    body: { adminKey: TEST_ADMIN_KEY },
    origin: ORIGIN_ALLOWED,
    ip,
  });
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.ok(r.json.token);
  assert.ok(r.json.csrfToken);
  return { token: r.json.token, csrf: r.json.csrfToken, sessionId: r.json.session.id };
}

describe('ESMAIRO Hub License Worker v2', () => {
  let env;

  beforeEach(() => {
    __resetRateLimitCacheForTests();
    env = {
      LICENSES: createMemoryKV(),
      ADMIN_KEY: TEST_ADMIN_KEY,
      ALLOWED_ORIGINS: ORIGIN_ALLOWED,
    };
  });

  it('serves health endpoint with security headers', async () => {
    const r = await call(env, '/health');
    assert.equal(r.status, 200);
    assert.equal(r.json.ok, true);
    assert.equal(r.json.service, 'ESMAIRO Hub License');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(r.headers.get('x-frame-options'), 'DENY');
    assert.equal(r.headers.get('cache-control'), 'no-store');
  });

  it('returns 503 safely when storage or ADMIN_KEY is not configured', async () => {
    const r1 = await call({ ADMIN_KEY: TEST_ADMIN_KEY }, '/admin/auth/login', {
      method: 'POST',
      body: { adminKey: TEST_ADMIN_KEY },
    });
    assert.equal(r1.status, 503);
    assert.equal(r1.json.code, 'STORAGE_NOT_CONFIGURED');

    const r2 = await call({ LICENSES: createMemoryKV() }, '/admin/auth/login', {
      method: 'POST',
      body: { adminKey: TEST_ADMIN_KEY },
    });
    assert.equal(r2.status, 503);
    assert.equal(r2.json.code, 'AUTH_NOT_CONFIGURED');
  });

  it('protects all admin endpoints against unauthenticated access and rejects disallowed origins', async () => {
    const endpoints = [
      ['GET', '/admin/overview'],
      ['GET', '/admin/keys'],
      ['POST', '/admin/keys'],
      ['GET', '/admin/keys/ESMAIRO-TEST-0001-0002-0003'],
      ['PATCH', '/admin/keys/ESMAIRO-TEST-0001-0002-0003'],
      ['DELETE', '/admin/keys/ESMAIRO-TEST-0001-0002-0003'],
      ['GET', '/admin/audit'],
      ['GET', '/admin/settings'],
      ['PATCH', '/admin/settings'],
      ['GET', '/admin/export'],
      ['GET', '/admin/auth/sessions'],
      ['POST', '/admin/auth/logout'],
    ];
    for (const [method, path] of endpoints) {
      const r = await call(env, path, { method });
      assert.equal(r.status, 401, `${method} ${path} should require auth`);
    }

    const evil = await call(env, '/admin/auth/login', {
      method: 'POST',
      body: { adminKey: TEST_ADMIN_KEY },
      origin: ORIGIN_EVIL,
    });
    assert.equal(evil.status, 403);
    assert.equal(evil.json.code, 'ORIGIN_NOT_ALLOWED');
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
  });

  it('enforces brute-force lockout on failed logins and never logs ADMIN_KEY', async () => {
    for (let i = 0; i < 4; i++) {
      const bad = await call(env, '/admin/auth/login', {
        method: 'POST',
        body: { adminKey: 'wrong-key-' + i },
        ip: '198.51.100.5',
      });
      assert.equal(bad.status, 401);
      assert.equal(bad.json.remainingAttempts, 4 - i);
    }

    const locked = await call(env, '/admin/auth/login', {
      method: 'POST',
      body: { adminKey: 'wrong-key-5' },
      ip: '198.51.100.5',
    });
    assert.equal(locked.status, 429);
    assert.ok(Number(locked.headers.get('retry-after')) > 0);

    // Even the real key is blocked while IP is locked out
    const blockedReal = await call(env, '/admin/auth/login', {
      method: 'POST',
      body: { adminKey: TEST_ADMIN_KEY },
      ip: '198.51.100.5',
    });
    assert.equal(blockedReal.status, 429);

    // Audit log from a different IP contains failed attempts and never leaks secrets
    const sess = await loginAsAdmin(env, '203.0.113.99');
    const audit = await call(env, '/admin/audit', { token: sess.token });
    assert.equal(audit.status, 200);
    const dump = JSON.stringify(audit.json);
    assert.ok(!dump.includes('wrong-key-'));
    assert.ok(!dump.includes(TEST_ADMIN_KEY));
    assert.ok(!dump.includes('198.51.100.5'));
  });

  it('enforces CSRF tokens on mutations and revokes sessions on logout', async () => {
    const sess = await loginAsAdmin(env);

    // Missing CSRF token
    const noCsrf = await call(env, '/admin/keys', {
      method: 'POST',
      token: sess.token,
      body: { plan: 'pro', months: 1 },
    });
    assert.equal(noCsrf.status, 403);
    assert.equal(noCsrf.json.code, 'CSRF_INVALID');

    // Wrong CSRF token
    const badCsrf = await call(env, '/admin/keys', {
      method: 'POST',
      token: sess.token,
      csrf: 'invalid-csrf',
      body: { plan: 'pro', months: 1 },
    });
    assert.equal(badCsrf.status, 403);

    // Logout revokes token immediately server-side
    const lo = await call(env, '/admin/auth/logout', { method: 'POST', token: sess.token, csrf: sess.csrf });
    assert.equal(lo.status, 200);

    const after = await call(env, '/admin/overview', { token: sess.token });
    assert.equal(after.status, 401);
  });

  it('revokes other active sessions cleanly', async () => {
    const s1 = await loginAsAdmin(env, '203.0.113.1');
    const s2 = await loginAsAdmin(env, '203.0.113.2');

    const listRes = await call(env, '/admin/auth/sessions', { token: s1.token });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.sessions.length, 2);
    // Raw tokens must never be returned
    assert.ok(!JSON.stringify(listRes.json).includes(s1.token));
    assert.ok(!JSON.stringify(listRes.json).includes(s2.token));

    const rev = await call(env, '/admin/auth/revoke-all', {
      method: 'POST',
      token: s1.token,
      csrf: s1.csrf,
      body: { includeCurrent: false },
    });
    assert.equal(rev.status, 200);
    assert.equal(rev.json.revokedCount, 1);

    assert.equal((await call(env, '/admin/overview', { token: s1.token })).status, 200);
    assert.equal((await call(env, '/admin/overview', { token: s2.token })).status, 401);
  });

  it('handles full license lifecycle, masking, suspend/unsuspend, unlimited/limit, and delete', async () => {
    const sess = await loginAsAdmin(env);

    // Create license with holder & contact
    const created = await call(env, '/admin/keys', {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: {
        plan: 'pro',
        months: 3,
        holderName: 'Sara Karimi',
        contact: 'sara@example.com',
        note: 'Initial order',
      },
    });
    assert.equal(created.status, 201);
    const key = created.json.license.key;
    assert.match(key, /^ESMAIRO-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
    assert.equal(created.json.license.status, 'active');

    // Duplicate key rejected
    const dup = await call(env, '/admin/keys', {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { key, plan: 'pro', months: 1 },
    });
    assert.equal(dup.status, 409);

    // Nonexistent key returns 404 on DELETE
    assert.equal(
      (await call(env, '/admin/keys/ESMAIRO-NONE-0000-0000-0000', { method: 'DELETE', token: sess.token, csrf: sess.csrf })).status,
      404
    );

    // List masks contact PII
    const listRes = await call(env, '/admin/keys?q=Sara', { token: sess.token });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.items.length, 1);
    assert.equal(listRes.json.items[0].contact, 'sa***@example.com');

    // Detail returns full contact
    const detail = await call(env, `/admin/keys/${encodeURIComponent(key)}`, { token: sess.token });
    assert.equal(detail.status, 200);
    assert.equal(detail.json.license.contact, 'sara@example.com');

    // Public /check succeeds & increments checkCount
    const chk = await call(env, `/check?key=${encodeURIComponent(key)}`);
    assert.equal(chk.status, 200);
    assert.equal(chk.json.ok, true);
    assert.equal(chk.json.plan, 'pro');
    assert.ok(chk.json.expires);
    assert.equal(chk.json.holderName, undefined);
    assert.equal(chk.json.contact, undefined);

    const detailAfterCheck = await call(env, `/admin/keys/${encodeURIComponent(key)}`, { token: sess.token });
    assert.equal(detailAfterCheck.json.license.checkCount, 1);

    // Update metadata
    const upd = await call(env, `/admin/keys/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: { plan: 'standard', note: '=CMD|calc' },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.license.plan, 'standard');

    // Updating metadata on a license whose existing plan was later removed from allowedPlans still succeeds
    await call(env, '/admin/settings', {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: { allowedPlans: ['pro', 'enterprise'], defaultPlan: 'pro' },
    });
    const keepLegacyPlan = await call(env, `/admin/keys/${encodeURIComponent(key)}`, {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: { plan: 'standard', holderName: 'Sara K.' },
    });
    assert.equal(keepLegacyPlan.status, 200);
    assert.equal(keepLegacyPlan.json.license.holderName, 'Sara K.');
    assert.equal(keepLegacyPlan.json.license.plan, 'standard');

    // Extend
    const beforeExp = upd.json.license.expiresAt;
    const ext = await call(env, `/admin/keys/${encodeURIComponent(key)}/extend`, {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { days: 10 },
    });
    assert.equal(ext.status, 200);
    assert.ok(ext.json.license.expiresAt > beforeExp);

    // Suspend & verify public /check blocks it
    const susp = await call(env, `/admin/keys/${encodeURIComponent(key)}/suspend`, {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { days: 5, subtractDays: true, reason: 'Billing check' },
    });
    assert.equal(susp.status, 200);
    assert.equal(susp.json.license.status, 'suspended');
    const chkSusp = await call(env, `/check?key=${encodeURIComponent(key)}`);
    assert.equal(chkSusp.status, 403);
    assert.equal(chkSusp.json.ok, false);

    // Unsuspend
    const unsusp = await call(env, `/admin/keys/${encodeURIComponent(key)}/unsuspend`, {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
    });
    assert.equal(unsusp.status, 200);
    assert.equal(unsusp.json.license.status, 'active');

    // Make unlimited -> cannot extend -> set back to limited
    const unlim = await call(env, `/admin/keys/${encodeURIComponent(key)}/unlimited`, {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
    });
    assert.equal(unlim.status, 200);
    assert.equal(unlim.json.license.status, 'unlimited');
    assert.equal(
      (await call(env, `/admin/keys/${encodeURIComponent(key)}/extend`, { method: 'POST', token: sess.token, csrf: sess.csrf, body: { days: 5 } })).status,
      409
    );

    const lim = await call(env, `/admin/keys/${encodeURIComponent(key)}/limit`, {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { days: 3 },
    });
    assert.equal(lim.status, 200);
    assert.equal(lim.json.license.status, 'active');
    assert.equal(lim.json.license.expiringSoon, true);

    // Overview reflects real counts
    const ov = await call(env, '/admin/overview', { token: sess.token });
    assert.equal(ov.status, 200);
    assert.equal(ov.json.counts.total, 1);
    assert.equal(ov.json.counts.active, 1);
    assert.equal(ov.json.counts.expiringSoon, 1);
    assert.equal(ov.json.counts.totalChecks, 1);

    // CSV export neutralizes formula injection
    const csvRes = await call(env, '/admin/export?format=csv&includeContact=false', { token: sess.token });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.text.includes("'=CMD|calc"));
    assert.ok(!csvRes.text.includes('sara@example.com'));

    // Delete
    const del = await call(env, `/admin/keys/${encodeURIComponent(key)}`, {
      method: 'DELETE',
      token: sess.token,
      csrf: sess.csrf,
    });
    assert.equal(del.status, 200);
    assert.equal((await call(env, `/check?key=${encodeURIComponent(key)}`)).status, 403);
  });

  it('enforces settings changes on public /check (no demo key, maintenance mode, keyPrefix)', async () => {
    const sess = await loginAsAdmin(env);

    // Missing key now properly returns 400 (never ok: true!)
    assert.equal((await call(env, '/check')).status, 400);

    // Legacy demo key no longer exists and is always rejected with 403
    assert.equal((await call(env, '/check?key=ESMAIRO-DEMO-0000-0000-0000')).status, 403);

    // Update settings
    const upd = await call(env, '/admin/settings', {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: {
        keyPrefix: 'ESMHUB',
        allowedPlans: ['pro', 'team'],
        defaultPlan: 'team',
      },
    });
    assert.equal(upd.status, 200);

    const created = await call(env, '/admin/keys', {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { months: 2 },
    });
    assert.equal(created.status, 201);
    assert.ok(created.json.license.key.startsWith('ESMHUB-'));
    assert.equal(created.json.license.plan, 'team');

    // Maintenance mode returns 503 on public /check while admin stays online
    await call(env, '/admin/settings', {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: { maintenanceMode: true, maintenanceMessage: 'Upgrading storage.' },
    });
    const mRes = await call(env, `/check?key=${encodeURIComponent(created.json.license.key)}`);
    assert.equal(mRes.status, 503);
    assert.equal(mRes.json.error, 'Upgrading storage.');
    assert.equal((await call(env, '/admin/overview', { token: sess.token })).status, 200);
  });

  it('rejects expired suspension falsely appearing active and validates pagination', async () => {
    const sess = await loginAsAdmin(env);
    const past = Date.now() - 2 * 24 * 60 * 60 * 1000;
    await env.LICENSES.put('license:ESMAIRO-1111-2222-3333-4444', JSON.stringify({
      key: 'ESMAIRO-1111-2222-3333-4444',
      plan: 'pro',
      createdAt: past - 5 * 86400000,
      expiresAt: Date.now() + 30 * 86400000,
      unlimited: false,
      suspension: { from: past - 86400000, until: past, subtractDays: false, reason: 'old' },
      checkCount: 0,
    }));

    const detail = await call(env, '/admin/keys/ESMAIRO-1111-2222-3333-4444', { token: sess.token });
    assert.equal(detail.status, 200);
    assert.equal(detail.json.license.status, 'active');
    assert.equal(detail.json.license.suspension, null);
    assert.equal(detail.json.license.hadExpiredSuspension, true);

    // Public check rate limit
    const rlTest = await call(env, '/admin/settings', {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: { checkRateLimitPerMin: 10 },
    });
    assert.equal(rlTest.status, 200);
    for (let i = 0; i < 10; i++) {
      await call(env, '/check?key=ESMAIRO-1111-2222-3333-4444', { ip: '192.0.2.77' });
    }
    const over = await call(env, '/check?key=ESMAIRO-1111-2222-3333-4444', { ip: '192.0.2.77' });
    assert.equal(over.status, 429);
  });

  it('serves default and admin-updated multi-language poweredBy footer branding on GET /meta', async () => {
    const defMeta = await call(env, '/meta');
    assert.equal(defMeta.status, 200);
    assert.equal(defMeta.json.ok, true);
    assert.equal(defMeta.json.poweredBy.fa, 'قدرت گرفته از اسماعیل');
    assert.equal(defMeta.json.poweredBy.en, 'Powered by Esmaeil');
    assert.equal(defMeta.json.poweredBy.ar, 'مدعوم من إسماعيل');

    const sess = await loginAsAdmin(env);
    const bad = await call(env, '/admin/settings', {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: { poweredByEn: '   ' },
    });
    assert.equal(bad.status, 400);

    const upd = await call(env, '/admin/settings', {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: {
        poweredByFa: 'قدرت گرفته از اسمایرو',
        poweredByEn: 'Powered by SEN',
        poweredByAr: 'مدعوم من إسميرو',
      },
    });
    assert.equal(upd.status, 200);

    const after = await call(env, '/meta');
    assert.equal(after.status, 200);
    assert.equal(after.json.poweredBy.fa, 'قدرت گرفته از اسمایرو');
    assert.equal(after.json.poweredBy.en, 'Powered by SEN');
    assert.equal(after.json.poweredBy.ar, 'مدعوم من إسميرو');
  });

  it('supports admin-editable Toman/USDT pricing, FA email requests with 24h limit & hidden admin email, and TRC20 USDT auto-license with replay protection', async () => {
    const testEnv = {
      ...env,
      RESEND_API_KEY: 're_test_secret_123',
      ADMIN_NOTIFY_EMAIL: 'private-admin@example.com',
    };
    const sess = await loginAsAdmin(testEnv);
    const wallet = 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE';

    // Update prices & TRC20 wallet
    const upd = await call(testEnv, '/admin/settings', {
      method: 'PATCH',
      token: sess.token,
      csrf: sess.csrf,
      body: {
        pricesToman: { '1': 190000, '3': 490000, '6': 890000, '9': 1190000, '12': 1490000 },
        pricesUsdt: { '1': 6, '3': 15, '6': 27, '9': 36, '12': 45 },
        usdtTrc20Wallet: wallet,
      },
    });
    assert.equal(upd.status, 200);

    const meta = await call(testEnv, '/meta');
    assert.equal(meta.status, 200);
    assert.equal(meta.json.pricing.toman['3'], 490000);
    assert.equal(meta.json.pricing.usdt['3'], 15);
    assert.equal(meta.json.pricing.usdtTrc20Wallet, wallet);
    assert.equal(meta.json.pricing.usdtAutoEnabled, true);

    const origFetch = globalThis.fetch;
    const sentPayloads = [];
    const validTx = 'a'.repeat(64);
    const lowTx = 'b'.repeat(64);
    globalThis.fetch = async (url, init) => {
      if (String(url).startsWith('https://api.resend.com/emails')) {
        sentPayloads.push(JSON.parse(init.body));
        return new Response(JSON.stringify({ id: 'email_1' }), { status: 200 });
      }
      if (String(url).includes('api.trongrid.io')) {
        return new Response(JSON.stringify({
          data: [
            {
              transaction_id: validTx,
              to: wallet,
              value: String(15 * 1e6),
              block_timestamp: Date.now() - 60000,
              token_info: { address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', decimals: 6 },
            },
            {
              transaction_id: lowTx,
              to: wallet,
              value: String(5 * 1e6),
              block_timestamp: Date.now() - 60000,
              token_info: { address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', decimals: 6 },
            },
          ],
        }), { status: 200 });
      }
      throw new Error('Unexpected fetch: ' + url);
    };
    try {
      // 1) FA email order sends to hidden ADMIN_NOTIFY_EMAIL and never leaks it
      const fa1 = await call(testEnv, '/order/fa', {
        method: 'POST',
        body: { email: 'buyer@example.com', months: 3 },
        ip: '198.51.100.77',
      });
      assert.equal(fa1.status, 200);
      assert.equal(fa1.json.ok, true);
      assert.equal(fa1.json.amountToman, 490000);
      assert.ok(!JSON.stringify(fa1.json).includes('private-admin@example.com'));
      assert.equal(sentPayloads.length, 1);
      assert.deepEqual(sentPayloads[0].to, ['private-admin@example.com']);
      assert.equal(sentPayloads[0].subject, 'خرید برنامه اسمایرو هاب');
      assert.equal(fa1.json.subject, sentPayloads[0].subject);

      // 2) Second FA email within 24h is blocked (429)
      const fa2 = await call(testEnv, '/order/fa', {
        method: 'POST',
        body: { email: 'buyer@example.com', months: 6 },
        ip: '198.51.100.77',
      });
      assert.equal(fa2.status, 429);

      // 3) Underpaid TRC20 tx rejected
      const under = await call(testEnv, '/order/usdt/verify', {
        method: 'POST',
        body: { txid: lowTx, months: 3 },
      });
      assert.equal(under.status, 400);

      // 4) Valid TRC20 tx auto-issues real Pro key immediately
      const okUsdt = await call(testEnv, '/order/usdt/verify', {
        method: 'POST',
        body: { txid: validTx, months: 3, email: 'global@example.com' },
      });
      assert.equal(okUsdt.status, 200);
      assert.equal(okUsdt.json.ok, true);
      assert.equal(okUsdt.json.plan, 'pro');
      assert.ok(okUsdt.json.key.startsWith('ESMAIRO-'));

      // Issued key verifies as valid on /check
      const chk = await call(testEnv, `/check?key=${encodeURIComponent(okUsdt.json.key)}`);
      assert.equal(chk.status, 200);
      assert.equal(chk.json.ok, true);

      // 5) Reusing same txid is blocked (409 replay protection)
      const replay = await call(testEnv, '/order/usdt/verify', {
        method: 'POST',
        body: { txid: validTx, months: 3 },
      });
      assert.equal(replay.status, 409);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('enforces simultaneous 1 Windows PC + 1 Android phone seat per license key and allows admin reset', async () => {
    const sess = await loginAsAdmin(env);
    const created = await call(env, '/admin/keys', {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { plan: 'pro', months: 1, holderName: 'Dual User' },
    });
    assert.equal(created.status, 201);
    const key = created.json.license.key;

    // 1st Windows PC activates
    const pc1 = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=win-pc-alpha-001&platform=windows`);
    assert.equal(pc1.status, 200);
    assert.equal(pc1.json.ok, true);
    assert.equal(pc1.json.slots.desktopUsed, 1);
    assert.equal(pc1.json.slots.mobileUsed, 0);

    // 1st Android phone activates the SAME license simultaneously!
    const ph1 = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=and-phone-beta-001&platform=android`);
    assert.equal(ph1.status, 200);
    assert.equal(ph1.json.ok, true);
    assert.equal(ph1.json.slots.desktopUsed, 1);
    assert.equal(ph1.json.slots.mobileUsed, 1);

    // Same Windows PC & same Android phone re-verify cleanly
    const pc1Again = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=win-pc-alpha-001&platform=windows`);
    const ph1Again = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=and-phone-beta-001&platform=android`);
    assert.equal(pc1Again.status, 200);
    assert.equal(ph1Again.status, 200);

    // 2nd Windows PC rejected
    const pc2 = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=win-pc-gamma-002&platform=windows`);
    assert.equal(pc2.status, 403);
    assert.equal(pc2.json.code, 'DEVICE_SLOT_TAKEN');
    assert.equal(pc2.json.slot, 'desktop');

    // 2nd Android phone rejected
    const ph2 = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=and-phone-delta-002&platform=android`);
    assert.equal(ph2.status, 403);
    assert.equal(ph2.json.code, 'DEVICE_SLOT_TAKEN');
    assert.equal(ph2.json.slot, 'mobile');

    // Admin resets device slots -> 2nd PC can now activate
    const rst = await call(env, `/admin/keys/${encodeURIComponent(key)}/reset-devices`, {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { slot: 'desktop' },
    });
    assert.equal(rst.status, 200);
    assert.equal(rst.json.license.devices.desktop, null);
    assert.ok(rst.json.license.devices.mobile);

    const pc2After = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=win-pc-gamma-002&platform=windows`);
    assert.equal(pc2After.status, 200);
    assert.equal(pc2After.json.ok, true);
  });

  it('supports independent unlimited duration, unlimited devices and online interval; can restore limits', async () => {
    const sess = await loginAsAdmin(env), auth = { token: sess.token, csrf: sess.csrf };
    const created = await call(env, '/admin/keys', { ...auth, method:'POST', body:{plan:'pro', unlimited:true, unlimitedDevices:true, offlineDays:10} });
    assert.equal(created.status, 201);
    const lic = created.json.license, key = encodeURIComponent(lic.key);
    assert.equal(lic.unlimited, true); assert.equal(lic.unlimitedDevices, true); assert.equal(lic.offlineDays, 10);
    for (const id of ['and-phone-one-123', 'and-phone-two-456', 'win-computer-123']) {
      const result = await call(env, `/check?key=${key}&deviceId=${id}&platform=${id.startsWith('and')?'android':'windows'}`);
      assert.equal(result.status,200); assert.equal(result.json.offlineDays,10);
    }
    const updated = await call(env, `/admin/keys/${key}`, {...auth,method:'PATCH',body:{unlimitedDevices:false,offlineDays:5}});
    assert.equal(updated.status,200); assert.equal(updated.json.license.unlimitedDevices,false);
    const limit = await call(env, `/admin/keys/${key}/limit`, {...auth,method:'POST',body:{days:10}});
    assert.equal(limit.status,200); assert.equal(limit.json.license.unlimited,false);
    const first = await call(env, `/check?key=${key}&deviceId=and-phone-one-123&platform=android`);
    assert.equal(first.status,200); assert.equal(first.json.offlineDays,5);
    const second = await call(env, `/check?key=${key}&deviceId=and-phone-two-456&platform=android`);
    assert.equal(second.status,403); assert.equal(second.json.code,'DEVICE_SLOT_TAKEN');
    const invalid = await call(env, `/admin/keys/${key}`, {...auth,method:'PATCH',body:{offlineDays:0}});
    assert.equal(invalid.status,400);
  });

  it('supports self-service /deactivate and seamless prevDeviceId migration without locking out the same machine', async () => {
    const sess = await loginAsAdmin(env);
    const created = await call(env, '/admin/keys', {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { plan: 'pro', months: 3, holderName: 'Reconnect User' },
    });
    assert.equal(created.status, 201);
    const key = created.json.license.key;

    // 1) Initial activation with legacy random UUID
    const a1 = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=win-legacy-uuid-1111&platform=windows`);
    assert.equal(a1.status, 200);

    // 2) Seamless upgrade migration to deterministic hardware MachineGuid hash via prevDeviceId
    const mig = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=win-hwguid-sha256-9999&prevDeviceId=win-legacy-uuid-1111&platform=windows`);
    assert.equal(mig.status, 200);
    assert.equal(mig.json.ok, true);

    // 3) Another device cannot deactivate someone else's seat
    const badDeact = await call(env, '/deactivate', {
      method: 'POST',
      body: { key, deviceId: 'win-attacker-0000', platform: 'windows' },
    });
    assert.equal(badDeact.status, 403);
    assert.equal(badDeact.json.code, 'DEVICE_MISMATCH');

    // 4) Repeated connect / disconnect cycles on same machine work every time
    for (let i = 0; i < 5; i++) {
      const off = await call(env, '/deactivate', {
        method: 'POST',
        body: { key, deviceId: 'win-hwguid-sha256-9999', platform: 'windows' },
      });
      assert.equal(off.status, 200);
      assert.equal(off.json.released, true);

      const on = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=win-hwguid-sha256-9999&platform=windows`);
      assert.equal(on.status, 200);
      assert.equal(on.json.ok, true);
    }

    // 5) After disconnecting, a different PC can immediately claim the released desktop seat
    const offFinal = await call(env, '/deactivate', {
      method: 'POST',
      body: { key, deviceId: 'win-hwguid-sha256-9999', platform: 'windows' },
    });
    assert.equal(offFinal.status, 200);
    const otherPc = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=win-new-laptop-2222&platform=windows`);
    assert.equal(otherPc.status, 200);
  });

  it('auto-migrates legacy UUIDv4 seats to deterministic hardware IDs and supports rate-limited reclaim=1', async () => {
    const sess = await loginAsAdmin(env);
    const created = await call(env, '/admin/keys', {
      method: 'POST',
      token: sess.token,
      csrf: sess.csrf,
      body: { plan: 'pro', months: 3, holderName: 'Upgrade User' },
    });
    assert.equal(created.status, 201);
    const key = created.json.license.key;

    // 1) Old app saved random UUIDv4 (Portable / pre-v2.7)
    const oldUuid = 'win-550e8400-e29b-41d4-a716-446655440000';
    const r1 = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=${oldUuid}&platform=windows`);
    assert.equal(r1.status, 200);

    // 2) New app sends deterministic SHA-256 MachineGuid hash WITHOUT prevDeviceId -> auto-migrated!
    const hwId = 'win-0123456789abcdef0123456789abcdef';
    const rMig = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=${hwId}&platform=windows`);
    assert.equal(rMig.status, 200);
    assert.equal(rMig.json.migrated, true);

    // 3) Re-installed/different hardware ID without reclaim gets DEVICE_SLOT_TAKEN + canReclaim: true
    const hw2 = 'win-fedcba9876543210fedcba9876543210';
    const rBlocked = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=${hw2}&platform=windows`);
    assert.equal(rBlocked.status, 403);
    assert.equal(rBlocked.json.code, 'DEVICE_SLOT_TAKEN');
    assert.equal(rBlocked.json.canReclaim, true);

    // 4) With reclaim=1, user transfers seat immediately (up to 5x per 24h)
    const rRec = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=${hw2}&platform=windows&reclaim=1`);
    assert.equal(rRec.status, 200);
    assert.equal(rRec.json.reclaimed, true);

    // Exhaust remaining 4 transfers then verify 6th returns 429 RECLAIM_LIMIT
    for (let i = 0; i < 4; i++) {
      const target = i % 2 === 0 ? hwId : hw2;
      const ok = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=${target}&platform=windows&reclaim=1`);
      assert.equal(ok.status, 200);
    }
    const over = await call(env, `/check?key=${encodeURIComponent(key)}&deviceId=${hwId}&platform=windows&reclaim=1`);
    assert.equal(over.status, 429);
    assert.equal(over.json.code, 'RECLAIM_LIMIT');
  });
});
